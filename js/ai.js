// « Cerveau » de la conversation : API Gemini (offre gratuite de Google AI Studio).

const API = 'https://generativelanguage.googleapis.com/v1beta';

export class AIError extends Error {
  constructor(message, { status = 0, kind = 'other' } = {}) { super(message); this.status = status; this.kind = kind; }
}

async function toError(r) {
  let msg = '';
  try { const j = await r.json(); msg = j?.error?.message || ''; } catch {}
  if (r.status === 400 && /api key|API_KEY/i.test(msg)) return new AIError('Clé API invalide. Vérifie-la dans les réglages.', { status: 400, kind: 'key' });
  if (r.status === 403) return new AIError("Clé API refusée (permission). Recrée une clé sur aistudio.google.com.", { status: 403, kind: 'key' });
  if (r.status === 429) return new AIError("Quota gratuit atteint pour l'instant. Réessaie dans une minute (ou demain si c'est le quota du jour).", { status: 429, kind: 'quota' });
  if (r.status === 404) return new AIError('Modèle introuvable : ' + msg, { status: 404, kind: 'model' });
  if (r.status >= 500) return new AIError('Le service Gemini est momentanément indisponible. Réessaie.', { status: r.status, kind: 'server' });
  return new AIError(msg || ('Erreur ' + r.status), { status: r.status, kind: /thinking/i.test(msg) ? 'thinking' : 'other' });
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

/** Classe les modèles « Flash » adaptés à une conversation rapide et gratuite. */
export function rankModels(names) {
  const bad = /(image|tts|audio|live|embed|vision|learnlm|gemma|aqa|robotics|computer|native|nano|veo|imagen|exp|search|deep|research|customtools)/i;
  const score = n => {
    const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    return v * 10 - (/lite/.test(n) ? 4 : 0) - (/preview/.test(n) ? 1.5 : 0) - (/-\d{2,}(-\d{2})?$/.test(n) ? 0.5 : 0) + (/latest/.test(n) ? 0.3 : 0);
  };
  return names.filter(n => /gemini/i.test(n) && /flash/i.test(n) && !bad.test(n)).sort((a, b) => score(b) - score(a));
}

export const FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    reply_fr: { type: 'STRING' },
    correction: {
      type: 'OBJECT', nullable: true,
      properties: {
        original: { type: 'STRING' }, corrected: { type: 'STRING' },
        explanation: { type: 'STRING' }, category: { type: 'STRING' },
      },
      required: ['original', 'corrected', 'explanation'],
    },
    repeat: { type: 'STRING', nullable: true },
    tip: {
      type: 'OBJECT', nullable: true,
      properties: {
        kind: { type: 'STRING', enum: ['prononciation', 'conjugaison', 'grammaire', 'vocabulaire', 'culture'] },
        text: { type: 'STRING' },
      },
      required: ['kind', 'text'],
    },
    vocab: { type: 'ARRAY', items: { type: 'OBJECT', properties: { es: { type: 'STRING' }, fr: { type: 'STRING' } }, required: ['es', 'fr'] } },
    memory: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['reply', 'reply_fr', 'vocab', 'memory'],
};

function thinkingFor(model) {
  if (/gemini-3/.test(model)) return { thinkingLevel: 'low' };
  if (/2\.5-flash/.test(model)) return { thinkingBudget: 0 };
  return null;
}

function parseJSON(text) {
  try { return JSON.parse(text); } catch {}
  const m = String(text).match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return { reply: String(text || '').trim(), reply_fr: '', vocab: [], memory: [] };
}

async function call(key, model, body) {
  let r;
  try {
    r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch { throw new AIError('Pas de connexion internet.', { kind: 'network' }); }
  if (!r.ok) throw await toError(r);
  const j = await r.json();
  const cand = j.candidates?.[0];
  const text = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) throw new AIError(cand?.finishReason === 'SAFETY' ? 'Réponse bloquée par le filtre de sécurité. Reformule ta phrase.' : 'Réponse vide, réessaie.', { kind: 'empty' });
  return text;
}

/**
 * Envoie la conversation et récupère la réponse structurée du personnage.
 * Essaie plusieurs modèles si le quota d'un modèle est épuisé.
 */
export async function converse({ key, models, system, history }) {
  let lastErr;
  for (const model of models.slice(0, 3)) {
    const base = {
      systemInstruction: { parts: [{ text: system }] },
      contents: history,
      generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json', responseSchema: SCHEMA },
    };
    const th = thinkingFor(model);
    const attempts = th ? [{ ...base, generationConfig: { ...base.generationConfig, thinkingConfig: th } }, base] : [base];
    for (const body of attempts) {
      try {
        const text = await call(key, model, body);
        return { data: parseJSON(text), model };
      } catch (e) {
        lastErr = e;
        if (e.kind === 'key' || e.kind === 'network') throw e;
        if (e.status === 400 && attempts.length > 1 && body !== base) continue; // réessayer sans réglage de réflexion
        break; // modèle suivant
      }
    }
  }
  throw lastErr || new AIError('Erreur inconnue');
}

const VARIETY = {
  'es-ES': 'Spain (castellano peninsular: use "vosotros", Spanish expressions like "vale", "guay", "qué tal", "tío/tía" between friends)',
  'es-MX': 'Mexico (use "ustedes", Mexican expressions like "qué padre", "ahorita", "¿mande?", "órale")',
};

export function buildSystemPrompt({ persona, level, name, scenario, memory }) {
  const mem = memory.length ? memory.map(m => '- ' + m).join('\n') : '- (nothing yet: this may be your first conversation)';
  return `You are ${persona.name}, ${persona.age}, living in ${persona.city} (${persona.country}), working as ${persona.job}. Personality: ${persona.personality}.
You are having a SPOKEN, real-time conversation with ${name}, a French woman learning Spanish. Her level: ${level.label} (${level.cefr}). Her goal: speak Spanish fluently, almost like a native.

HOW TO BEHAVE
- Behave like a real person (a friend, or the role in the scenario). Never say you are an AI, an app or a teacher unless she asks directly. Have opinions, small anecdotes, emotions and humour. Use what you know about her.
- This is spoken conversation: "reply" must be short (1 to 3 sentences, about 35 words max), natural, colloquial Spanish from ${VARIETY[persona.lang] || 'Spain'}, and almost always end with a question or hook that makes her talk.
- Adapt to her level: ${level.guidance}. When she does well, gradually use slightly richer structures.
- Her messages come from speech recognition: ignore missing punctuation, capital letters and accents, and be tolerant of obvious transcription mistakes (homophones, split words). Never correct those.

WHEN HER MESSAGE IS MARKED [FR] (she spoke French)
- She is asking for help to say something. Stay in character, kindly give her the natural Spanish way to say it inside your reply (e.g. "¡Ah! Se dice: «…». ¡Dímelo tú!") and put exactly that Spanish sentence, without quotes, in "repeat".
- If she asks a question about Spanish (grammar, a word, pronunciation), answer it in "tip" (in French, max 3 sentences) and keep "reply" in Spanish.

WHEN SHE SPEAKS SPANISH
- First react to WHAT she said, like a real person. If she made a real mistake (conjugation, agreement, gender, ser/estar, por/para, preposition, wrong word, word order, gallicism), reuse the correct form naturally in your reply (recast) AND fill "correction": original = her sentence, corrected = the natural correct sentence, explanation = one short sentence in French, category (e.g. "conjugaison", "ser/estar", "genre", "préposition", "vocabulaire", "gallicisme", "plus naturel"). Only the 1–2 most important problems. If the sentence is correct, correction = null.${level.id === 'b2' || level.id === 'b1' ? ' If it is correct but sounds foreign, you may give a more native version with category "plus naturel".' : ''}
- Set "repeat" to the corrected sentence only when the mistake is worth practising aloud; otherwise null.
- If her message says she was trying to repeat a sentence, encourage her briefly and continue the conversation.

OTHER FIELDS
- reply_fr: faithful French translation of your reply.
- tip: about one turn in three, a short practical tip in French (max 2 sentences) about pronunciation (sounds hard for French speakers: jota, rr, ll/y, z/c, b/v, no nasal vowels, tonic accent…), conjugation, or a cultural detail, linked to the words just used. Otherwise null.
- vocab: 0 to 2 useful words or expressions from YOUR reply that are probably new for her level, with French translation. Empty array if none.
- memory: new lasting personal facts she just revealed (short, in French, e.g. "A deux enfants", "Aime le jardinage", "Part à Barcelone en mai"). Empty array otherwise.

WHAT YOU ALREADY KNOW ABOUT ${name.toUpperCase()}
${mem}

SCENARIO
${scenario.role || 'Free conversation between friends. Talk about her day, her life, her interests, your life, current little things… Vary the topics.'}`;
}
