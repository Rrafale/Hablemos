// Personnages, scénarios, niveaux, verbes et aides à la prononciation.

export const PERSONAS = {
  lucia: {
    id: 'lucia', name: 'Lucía', age: 29, city: 'Madrid', country: 'Espagne', lang: 'es-ES', gender: 'f',
    emoji: '👩🏻‍🎨', color: '#E2583E', job: 'graphiste dans une petite agence',
    bio: 'Graphiste à Madrid. Fan de cuisine, de cinéma et de balades au Retiro. Toujours un brin taquine.',
    personality: 'warm, curious, a bit teasing, loves cooking, films, and walking in El Retiro park; has a cat called Churro',
  },
  mateo: {
    id: 'mateo', name: 'Mateo', age: 34, city: 'Séville', country: 'Espagne', lang: 'es-ES', gender: 'm',
    emoji: '🧔🏻', color: '#2F7D6B', job: 'guide touristique',
    bio: "Guide touristique à Séville. Blagueur, fou de foot et de flamenco, il connaît toutes les tapas de la ville.",
    personality: 'funny, talkative, passionate about football (Real Betis), flamenco and tapas; loves telling stories about Seville',
  },
  valentina: {
    id: 'valentina', name: 'Valentina', age: 27, city: 'Mexico', country: 'Mexique', lang: 'es-MX', gender: 'f',
    emoji: '👩🏽', color: '#7B4FB8', job: "étudiante en architecture",
    bio: "Étudiante en architecture à Mexico. Adore la musique, les marchés colorés et la cuisine de sa grand-mère.",
    personality: 'enthusiastic, sweet, loves music, colourful markets, her grandmother\'s cooking and Mexican traditions',
  },
};

export const LEVELS = [
  { id: 'a1', label: 'Débutante', cefr: 'A1', rate: 0.82,
    guidance: 'use very short, simple sentences in the present tense with very common words; repeat key words; if she seems lost, gently offer two simple options she can answer with' },
  { id: 'a2', label: 'Quelques bases', cefr: 'A2', rate: 0.9,
    guidance: 'simple sentences; present, pretérito perfecto, "ir a + infinitivo"; common everyday vocabulary; from time to time introduce the indefinido and imperfecto in context' },
  { id: 'b1', label: 'Intermédiaire', cefr: 'B1', rate: 0.97,
    guidance: 'natural everyday Spanish with all past tenses, some subjunctive (quiero que, espero que, cuando + subj.), common idioms' },
  { id: 'b2', label: 'Avancée', cefr: 'B2–C1', rate: 1.02,
    guidance: 'talk like with a native friend: idioms, colloquial expressions, subjunctive, natural rhythm; also point out sentences that are correct but not natural' },
];

export const SCENARIOS = [
  { id: 'libre', emoji: '💬', title: 'Discussion libre', desc: 'Parle de tout et de rien, comme avec une amie', role: null },
  { id: 'rencontre', emoji: '👋', title: 'Faire connaissance', desc: 'Se présenter, parler de soi', role: 'You meet her for the first time at a friends\' party. Get to know each other.' },
  { id: 'cafe', emoji: '☕', title: 'Au café', desc: 'Commander, demander l\'addition', role: 'You are the waiter/waitress in a busy café. She is a customer. Take her order, suggest things, then bring the bill.' },
  { id: 'resto', emoji: '🥘', title: 'Au restaurant', desc: 'Réserver, commander, réagir', role: 'You are a waiter/waitress in a traditional restaurant. Welcome her, present the menu of the day, take the order, ask if everything is fine.' },
  { id: 'chemin', emoji: '🗺️', title: 'Demander son chemin', desc: 'S\'orienter dans la ville', role: 'You are a local passer-by in your city. She is a lost tourist asking for directions. Give realistic directions and recommendations.' },
  { id: 'hotel', emoji: '🏨', title: 'À l\'hôtel', desc: 'Arrivée, problème dans la chambre', role: 'You are the hotel receptionist. She is checking in; later something is wrong with her room (no hot water, noise…).' },
  { id: 'marche', emoji: '🍅', title: 'Au marché', desc: 'Acheter, demander les prix', role: 'You run a fruit and vegetable stall at the market. She is buying things. Talk about quantities, prices and recipes.' },
  { id: 'medecin', emoji: '🩺', title: 'Chez le médecin', desc: 'Expliquer ce qui ne va pas', role: 'You are a friendly family doctor. She comes in for a minor problem (cold, back pain, insomnia…). Ask questions and give advice.' },
  { id: 'vacances', emoji: '✈️', title: 'Raconter ses vacances', desc: 'Idéal pour les temps du passé', role: 'You are friends. Ask her to tell you about her last holidays or a memorable trip, and share your own (uses past tenses).' },
  { id: 'projets', emoji: '🌟', title: 'Projets et rêves', desc: 'Futur, conditionnel, subjonctif', role: 'You are friends talking about plans and dreams: what she will do next year, what she would do if she won the lottery, what she hopes for (futuro, condicional, subjuntivo).' },
  { id: 'travail', emoji: '💼', title: 'Entretien d\'embauche', desc: 'Parler de son parcours', role: 'You are a recruiter interviewing her for a job in a Spanish company. Ask about her experience, strengths and motivation.' },
  { id: 'debat', emoji: '🗣️', title: 'Petit débat', desc: 'Donner son avis, nuancer', role: 'You are friends. Bring up a light debate topic (social media, city vs countryside, remote work, tourism…) and exchange opinions; sometimes disagree politely so she has to argue.' },
];

// Verbes fréquents (ordre = fréquence approximative) avec traduction.
export const VERBS = [
  ['ser', 'être (identité)'], ['estar', 'être (état, lieu)'], ['tener', 'avoir'], ['hacer', 'faire'], ['ir', 'aller'],
  ['poder', 'pouvoir'], ['decir', 'dire'], ['querer', 'vouloir / aimer'], ['saber', 'savoir'], ['ver', 'voir'],
  ['dar', 'donner'], ['venir', 'venir'], ['hablar', 'parler'], ['comer', 'manger'], ['vivir', 'vivre'],
  ['poner', 'mettre'], ['salir', 'sortir'], ['conocer', 'connaître'], ['pensar', 'penser'], ['volver', 'revenir'],
  ['trabajar', 'travailler'], ['llamar', 'appeler'], ['llegar', 'arriver'], ['buscar', 'chercher'], ['tomar', 'prendre'],
  ['beber', 'boire'], ['escribir', 'écrire'], ['abrir', 'ouvrir'], ['aprender', 'apprendre'], ['comprar', 'acheter'],
  ['dormir', 'dormir'], ['pedir', 'demander, commander'], ['sentir', 'ressentir'], ['seguir', 'suivre, continuer'],
  ['empezar', 'commencer'], ['jugar', 'jouer'], ['encontrar', 'trouver'], ['preferir', 'préférer'], ['entender', 'comprendre'],
  ['recordar', 'se souvenir'], ['traer', 'apporter'], ['oír', 'entendre'], ['leer', 'lire'], ['creer', 'croire'],
  ['conducir', 'conduire'], ['elegir', 'choisir'], ['viajar', 'voyager'], ['cocinar', 'cuisiner'], ['escuchar', 'écouter'],
  ['mirar', 'regarder'], ['esperar', 'attendre, espérer'], ['necesitar', 'avoir besoin'], ['pagar', 'payer'], ['cerrar', 'fermer'],
  ['perder', 'perdre'], ['costar', 'coûter'], ['repetir', 'répéter'], ['servir', 'servir'], ['caer', 'tomber'],
  ['andar', 'marcher'], ['haber', 'avoir (auxiliaire)'], ['construir', 'construire'], ['morir', 'mourir'], ['bailar', 'danser'],
  ['cantar', 'chanter'], ['correr', 'courir'], ['decidir', 'décider'], ['vender', 'vendre'], ['ayudar', 'aider'],
  ['levantarse', 'se lever'], ['llamarse', "s'appeler"], ['acostarse', 'se coucher'], ['ducharse', 'se doucher'],
  ['vestirse', "s'habiller"], ['irse', "s'en aller"], ['quedarse', 'rester'], ['sentirse', 'se sentir'], ['divertirse', "s'amuser"],
];
export const VERB_FR = Object.fromEntries(VERBS);

// ---------- Comparaison de phrases (prononciation) ----------
const NUM = { 0: 'cero', 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez' };

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\b(\d+)\b/g, (m, d) => NUM[d] || d)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Compare la phrase attendue avec ce qui a été entendu. */
export function compareSentences(target, said) {
  const tw = String(target).split(/\s+/).filter(Boolean);
  const tn = tw.map(normalize);
  const sn = normalize(said).split(' ').filter(Boolean);
  const n = tn.length, m = sn.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = tn[i] && tn[i] === sn[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (tn[i] && tn[i] === sn[j]) { ok[i] = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  tn.forEach((w, k) => { if (!w) ok[k] = true; }); // ponctuation seule
  const counted = tn.filter(Boolean).length || 1;
  const good = ok.filter((v, k) => v && tn[k]).length;
  const words = tw.map((w, k) => ({ w, ok: ok[k] }));
  const missed = words.filter(x => !x.ok).map(x => x.w);
  return { pct: Math.round((good / counted) * 100), words, hints: pronHints(missed) };
}

const HINTS = [
  { test: w => /rr|^r/.test(w), key: 'rr', text: "« rr » (et le r en début de mot) est roulé : fais vibrer plusieurs fois le bout de la langue derrière les dents du haut. Astuce : répète vite « tredda-tredda »." },
  { test: w => /[aeiou]r[aeiou]/.test(w), key: 'r', text: "Le r simple entre deux voyelles = une seule petite frappe de la langue, comme le « tt » rapide de l'anglais « butter »." },
  { test: w => /j|g[ei]/.test(w), key: 'j', text: "La jota (j, ge, gi) se prononce au fond de la gorge, comme un « r » français très soufflé : « ja » ≈ « hhra »." },
  { test: w => /ll|y/.test(w), key: 'll', text: "« ll » et « y » se disent comme le « y » de « yeux » (parfois proche de « dj ») : llamo = « yamo »." },
  { test: w => /ñ/.test(w), key: 'ñ', text: "« ñ » = « gn » de « montagne » : España = « Esspagna »." },
  { test: w => /z|c[ei]/.test(w), key: 'z', text: "En Espagne, « z » et « c » devant e/i = « th » anglais de « think » (langue entre les dents). En Amérique latine, c'est un simple « s »." },
  { test: w => /v/.test(w), key: 'v', text: "Le « v » se prononce comme un « b » doux, lèvres qui se touchent à peine : vino ≈ « bino »." },
  { test: w => /u/.test(w) && !/[gq]u[ei]/.test(w), key: 'u', text: "« u » se prononce toujours « ou » : mucho = « moutcho »." },
  { test: w => /[gq]u[ei]/.test(w), key: 'gue', text: "Dans « que, qui, gue, gui », le u est muet : guitarra = « guitarra », queso = « késso »." },
  { test: w => /ch/.test(w), key: 'ch', text: "« ch » = « tch » : chico = « tchiko »." },
  { test: w => /[aeiou]n(?![aeiou])|[aeiou]m(?![aeiou])/.test(w), key: 'nasal', text: "Pas de voyelles nasales en espagnol : « con » = « konn », « tiempo » = « tiémmpo »." },
  { test: w => /e/.test(w), key: 'e', text: "Le « e » se prononce toujours « é », jamais muet : grande = « grandé »." },
  { test: w => /h/.test(w) && !/ch/.test(w), key: 'h', text: "Le « h » est toujours muet : hola = « ola »." },
  { test: w => /[aeiou]s[aeiou]/.test(w), key: 's', text: "Le « s » reste toujours « ss », jamais « z » : casa = « cassa »." },
  { test: w => /d$/.test(w), key: 'd', text: "Le « d » final est très doux, presque avalé : Madrid ≈ « Madri(d) »." },
];

export function pronHints(words, max = 2) {
  const out = [], seen = new Set();
  for (const raw of words) {
    const w = String(raw).toLowerCase().replace(/[^a-záéíóúñü]/g, '').replace(/[áéíóú]/g, c => 'aeiou'['áéíóú'.indexOf(c)]);
    if (!w) continue;
    for (const h of HINTS) {
      if (!seen.has(h.key) && h.test(w)) { seen.add(h.key); out.push({ word: raw.replace(/[¿?¡!.,;:«»"]/g, ''), text: h.text }); break; }
    }
    if (out.length >= max) break;
  }
  return out;
}

// ---------- Correction de l'écrit ----------
export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Vérifie une réponse écrite : tolère les accents, l'article oublié et une petite faute de frappe. */
export function checkWritten(target, answer) {
  const strip = s => String(s).toLowerCase().replace(/…/g, '').replace(/[¿?¡!.,;:«»"]/g, '').replace(/\s+/g, ' ').trim();
  const t = strip(target), a = strip(answer);
  if (!a) return { ok: false };
  if (t === a) return { ok: true, exact: true };
  const nt = normalize(t), na = normalize(a);
  if (nt === na) return { ok: true, note: 'Attention aux accents : ' + target.replace(/…/g, '') };
  const art = /^(el|la|los|las|un|una) /;
  if (art.test(nt) && nt.replace(art, '') === na) return { ok: true, note: "N'oublie pas l'article : " + target };
  const d = levenshtein(nt, na);
  if ((nt.length >= 5 && d <= 1) || (nt.length >= 14 && d <= 2)) return { ok: true, note: 'Presque parfait, petite faute : ' + target };
  return { ok: false };
}
