// « Cerveau » de la conversation : API Gemini, réponse en flux (streaming)
// pour que le personnage commence à parler dès sa première phrase.

const API = 'https://generativelanguage.googleapis.com/v1beta';

export class AIError extends Error {
  constructor(message, { status = 0, kind = 'other' } = {}) { super(message); this.status = status; this.kind = kind; }
}

async function toError(r) {
  let msg = '';
  try { const j = await r.json(); msg = j?.error?.message || ''; } catch {}
  if (r.status === 400 && /api key|API_KEY/i.test(msg)) return new AIError('Clé API invalide. Vérifie-la dans les réglages.', { status: 400, kind: 'key' });
  if (r.status === 403) return new AIError('Clé API refusée. Recrée une clé sur aistudio.google.com.', { status: 403, kind: 'key' });
  if (r.status === 429) return new AIError("Quota atteint pour l'instant. Réessaie dans une minute (ou demain si c'est le quota du jour).", { status: 429, kind: 'quota' });
  if (r.status === 404) return new AIError('Modèle introuvable : ' + msg, { status: 404, kind: 'model' });
  if (r.status >= 500) return new AIError('Le service Gemini est momentanément indisponible. Réessaie.', { status: r.status, kind: 'server' });
  return new AIError(msg || ('Erreur ' + r.status), { status: r.status, kind: 'other' });
}

export async function listModels(key) {
  let r;
  try { r = await fetch(`${API}/models?pageSize=200&key=${encodeURIComponent(key)}`); }
  catch { throw new AIError('Pas de connexion internet.', { kind: 'network' }); }
  if (!r.ok) throw await toError(r);
  const j = await r.json();
  return (j.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''));
}

/** Classe les modèles « Flash ». En mode rapide, les versions « lite » passent devant. */
export function rankModels(names, speed = 'rapide') {
  const bad = /(image|tts|audio|live|embed|vision|learnlm|gemma|aqa|robotics|computer|native|nano|veo|imagen|exp|search|deep|research|customtools)/i;
  const score = n => {
    const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    const lite = /lite/.test(n);
    return v * 10 + (lite ? (speed === 'rapide' ? 8 : -4) : 0) - (/preview/.test(n) ? 1.5 : 0) - (/-\d{2,}(-\d{2})?$/.test(n) ? 0.5 : 0) + (/latest/.test(n) ? 0.3 : 0);
  };
  return names.filter(n => /gemini/i.test(n) && /flash/i.test(n) && !bad.test(n)).sort((a, b) => score(b) - score(a));
}

export const FALLBACK_MODELS = ['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];

function thinkingFor(model) {
  if (/gemini-3/.test(model)) return { thinkingLevel: 'minimal' };
  if (/2\.5-flash/.test(model) && !/lite/.test(model)) return { thinkingBudget: 0 };
  return null;
}

// ---------------------------------------------------------------- analyse de la réponse
function extractReply(text, closedOnly) {
  const open = text.indexOf('<reply>');
  let start = open >= 0 ? open + 7 : -1;
  if (start < 0) {
    if (/^\s*</.test(text) || text.length < 25) return { reply: '', closed: false };
    start = 0; // le modèle a oublié la balise
  }
  let end = text.indexOf('</reply>', start);
  let closed = end >= 0;
  if (!closed) { const m = text.indexOf('<meta', start); if (m >= 0) { end = m; closed = true; } }
  if (!closed) end = text.length;
  if (closedOnly && !closed) return { reply: text.slice(start).trim(), closed: true };
  return { reply: text.slice(start, end), closed };
}

function parseMeta(text) {
  const m = text.match(/<meta>([\s\S]*?)(<\/meta>|$)/);
  let raw = m ? m[1] : (text.match(/\{[\s\S]*\}\s*$/) || [''])[0];
  raw = raw.replace(/```(json)?/g, '').trim();
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s >= 0 && e > s) { try { return JSON.parse(raw.slice(s, e + 1)); } catch {} }
  return {};
}

function finalize(text) {
  const { reply } = extractReply(text, true);
  const meta = parseMeta(text);
  return {
    reply: reply.replace(/<\/?\w+>/g, '').trim(),
    reply_fr: meta.reply_fr || '',
    correction: meta.correction && meta.correction.corrected ? meta.correction : null,
    repeat: meta.repeat || null,
    tip: meta.tip && meta.tip.text ? meta.tip : null,
    vocab: Array.isArray(meta.vocab) ? meta.vocab.filter(v => v && v.es && v.fr) : [],
    memory: Array.isArray(meta.memory) ? meta.memory.filter(x => typeof x === 'string') : [],
    user_es: typeof meta.user_es === 'string' && meta.user_es.trim() ? meta.user_es.trim() : null,
  };
}

// ---------------------------------------------------------------- appel en flux
async function streamOnce(key, model, body, onSentence) {
  let r;
  try {
    r = await fetch(`${API}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch { throw new AIError('Pas de connexion internet.', { kind: 'network' }); }
  if (!r.ok) throw await toError(r);

  let text = '', emitted = 0, buf = '', blocked = false;
  const emit = final => {
    const { reply, closed } = extractReply(text, final);
    let chunk = reply.slice(emitted);
    if (!chunk) return;
    if (closed || final) { if (chunk.trim()) onSentence?.(chunk.trim()); emitted = reply.length; return; }
    // Phrases terminées : ponctuation finale suivie d'un espace.
    const re = /[.!?…]+["»)]?\s+/g;
    let last = -1, m;
    while ((m = re.exec(chunk))) last = m.index + m[0].length;
    if (last > 0 && chunk.slice(0, last).trim().length > 2) { onSentence?.(chunk.slice(0, last).trim()); emitted += last; }
  };
  const handle = line => {
    if (!line.startsWith('data:')) return;
    let j;
    try { j = JSON.parse(line.slice(5)); } catch { return; }
    const cand = j.candidates?.[0];
    if (cand?.finishReason === 'SAFETY') blocked = true;
    text += (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    emit(false);
  };
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, i).trim()); buf = buf.slice(i + 1); }
  }
  if (buf.trim()) handle(buf.trim());
  emit(true);
  if (!text.trim()) throw new AIError(blocked ? 'Réponse bloquée par le filtre de sécurité. Reformule ta phrase.' : 'Réponse vide, réessaie.', { kind: 'empty' });
  return finalize(text);
}

/**
 * Envoie la conversation ; onSentence(phrase) est appelé dès qu'une phrase de la réponse est prête.
 * Essaie un autre modèle si le quota d'un modèle est épuisé (tant que rien n'a encore été dit).
 */
export async function converse({ key, models, system, history, onSentence }) {
  let lastErr, spoke = false;
  const said = s => { spoke = true; onSentence?.(s); };
  for (const model of models.slice(0, 3)) {
    const base = {
      systemInstruction: { parts: [{ text: system }] },
      contents: history,
      generationConfig: { temperature: 0.85, maxOutputTokens: 700 },
    };
    const th = thinkingFor(model);
    const attempts = th ? [{ ...base, generationConfig: { ...base.generationConfig, thinkingConfig: th } }, base] : [base];
    for (const body of attempts) {
      try {
        const data = await streamOnce(key, model, body, said);
        return { data, model };
      } catch (e) {
        lastErr = e;
        if (spoke || e.kind === 'key' || e.kind === 'network') throw e;
        if (e.status === 400 && body !== base) continue; // réessayer sans réglage de réflexion
        break;
      }
    }
  }
  throw lastErr || new AIError('Erreur inconnue');
}

// ---------------------------------------------------------------- consignes du personnage
const VARIETY = {
  'es-ES': 'Spain (castellano peninsular: "vosotros", expressions like "vale", "guay", "qué tal", "tío/tía" between friends)',
  'es-MX': 'Mexico ("ustedes", expressions like "qué padre", "ahorita", "¿mande?", "órale")',
};

export function buildSystemPrompt({ persona, level, name, scenario, memory, mode }) {
  const mem = memory.length ? memory.map(m => '- ' + m).join('\n') : '- (nothing yet: maybe your first conversation)';
  const written = mode === 'write';
  return `You are ${persona.name}, ${persona.age}, living in ${persona.city} (${persona.country}), working as ${persona.job}. Personality: ${persona.personality}.
You are chatting with ${name}, a French adult learning Spanish (level ${level.label}, ${level.cefr}; goal: speak fluently, almost like a native).
${written ? 'This is a WRITTEN chat (like text messages).' : 'This is a SPOKEN phone call in real time: your reply is read aloud by a voice.'}

OUTPUT FORMAT — follow exactly, nothing before or after:
<reply>your answer in Spanish</reply>
<meta>{"reply_fr":"…","user_es":null,"correction":null,"repeat":null,"tip":null,"vocab":[],"memory":[]}</meta>

HOW TO BEHAVE
- Behave like a real person (a friend, or the role in the scenario). Never say you are an AI unless asked directly. Have opinions, small anecdotes, emotions, humour. Use what you know about her.
- Keep it short: 1 or 2 sentences (max ~30 words), natural colloquial Spanish from ${VARIETY[persona.lang] || 'Spain'}. Put the most natural reaction FIRST (short first sentence), then usually end with a question that makes her talk.${written ? ' No emojis overload (one at most).' : ' No emojis, no lists, no parentheses: it will be spoken.'}
- Adapt to her level: ${level.guidance}.
${written
    ? '- ALWAYS reply in Spanish only, never in French, even if she writes in French.\n- If she writes in French (fully or partly): put the natural Spanish translation of her whole message in "user_es", then simply answer its content in Spanish as if she had said it in Spanish (no lesson, no "se dice"). "repeat" stays null.\n- She types: correct real spelling and accent mistakes too (e.g. "esta" instead of "está", missing ñ), but ignore missing ¿ ¡ and capital letters.'
    : '- Her words come from speech recognition: ignore punctuation, capitals and accents, and be tolerant of obvious transcription errors. Never correct those.'}

${written ? `WHEN SHE WRITES IN FRENCH
- Translate her message into "user_es" and answer its content in Spanish. If she asks a question about Spanish, answer it in "tip" (French, max 3 sentences), reply stays in Spanish.
` : `WHEN HER MESSAGE STARTS WITH [FR] (she used French)
- She is asking how to say something. Stay in character and kindly give the natural Spanish way inside your reply (e.g. "¡Se dice: …! A ver, dímelo tú."). Put that Spanish sentence in "repeat".
- If she asks a question about Spanish, answer it in "tip" (French, max 3 sentences), reply stays in Spanish.
`}
WHEN SHE WRITES/SPEAKS SPANISH
- First react to WHAT she said, like a real person, and naturally reuse the correct form in your reply (recast).
- If there is a real mistake (conjugation, agreement, gender, ser/estar, por/para, preposition, wrong word, gallicism${written ? ', spelling, accents' : ''}), fill "correction": {"original": her sentence, "corrected": natural correct sentence, "explanation": one short sentence in French, "category": e.g. "conjugaison", "ser/estar", "genre", "préposition", "vocabulaire", "orthographe", "plus naturel"}. Only the main 1–2 issues. Otherwise null.${level.id === 'b1' || level.id === 'b2' ? ' A correct but foreign-sounding sentence may get a "plus naturel" correction.' : ''}
- "repeat": the corrected sentence if worth practising aloud, else null.

META FIELDS
- reply_fr: French translation of your reply.
- user_es: ${written ? 'Spanish translation of her message if she wrote in French, else null.' : 'always null.'}
- tip: about one turn in four, {"kind": "prononciation"|"conjugaison"|"grammaire"|"vocabulaire"|"culture", "text": short practical tip in French linked to the words just used}. Else null.
- vocab: 0–2 useful words/expressions from YOUR reply likely new for her level: [{"es":"…","fr":"…"}].
- memory: new lasting personal facts she revealed, short, in French. Else [].
- Valid JSON only inside <meta>, double quotes.

WHAT YOU KNOW ABOUT ${name.toUpperCase()}
${mem}

SCENARIO
${scenario.role || 'Free conversation between friends: her day, her life, interests, your life, little things. Vary the topics.'}`;
}

// ---------------------------------------------------------------- traduction (onglet Traduire)
async function generateJSON(key, models, base) {
  let lastErr;
  for (const model of models.slice(0, 3)) {
    const th = thinkingFor(model);
    const attempts = th ? [{ ...base, generationConfig: { ...base.generationConfig, thinkingConfig: th } }, base] : [base];
    for (const body of attempts) {
      let r;
      try {
        r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      } catch { throw new AIError('Pas de connexion internet.', { kind: 'network' }); }
      if (r.ok) {
        const j = await r.json();
        const text = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
        try { return JSON.parse(text); } catch { const m = text.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch {} } }
        lastErr = new AIError('Réponse illisible, réessaie.', { kind: 'empty' });
        break;
      }
      lastErr = await toError(r);
      if (lastErr.kind === 'key') throw lastErr;
      if (r.status === 400 && body !== base) continue;
      break;
    }
  }
  throw lastErr || new AIError('Erreur inconnue');
}

/** Traduit une phrase (fr -> es par défaut). Renvoie { translation, note }. */
export async function translate({ key, models, text, from = 'fr', lang = 'es-ES' }) {
  const to = from === 'fr' ? 'es' : 'fr';
  const variety = lang === 'es-MX' ? 'Mexico' : 'Spain';
  const system = `You translate for a French adult learning Spanish.
Translate the user's text from ${from === 'fr' ? 'French' : 'Spanish'} into ${to === 'es' ? `natural, everyday spoken Spanish from ${variety} (the way a native would really say it)` : 'natural French'}.
Keep the meaning, tone and register. Do not add anything.
Return JSON: {"translation": "...", "note": "..."}. "note" = optional, ONE short sentence in French that helps a learner (a more formal/informal alternative, a tricky word, a false friend, a grammar point). Empty string if nothing useful.`;
  const data = await generateJSON(key, models, {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text }] }],
    generationConfig: {
      temperature: 0.3, maxOutputTokens: 600, responseMimeType: 'application/json',
      responseSchema: { type: 'OBJECT', properties: { translation: { type: 'STRING' }, note: { type: 'STRING' } }, required: ['translation'] },
    },
  });
  return { translation: String(data.translation || '').trim(), note: String(data.note || '').trim() };
}
