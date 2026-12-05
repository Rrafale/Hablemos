// Moteur de conjugaison espagnole (verbes réguliers, à diphtongue, à changement
// orthographique et principaux irréguliers). Fonctionne hors ligne.

export const PERSONS = ['yo', 'tú', 'él/ella/usted', 'nosotros', 'vosotros', 'ellos/ellas/ustedes'];
export const PERSONS_SHORT = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];

export const TENSES = [
  { id: 'presente', label: 'Présent', es: 'Presente', hint: "Ce que tu fais maintenant ou d'habitude." },
  { id: 'perfecto', label: 'Passé composé', es: 'Pretérito perfecto', hint: "Passé lié au présent : hoy, esta semana, ya, nunca… Très utilisé en Espagne." },
  { id: 'indefinido', label: 'Passé simple', es: 'Pretérito indefinido', hint: "Action terminée à un moment précis : ayer, el año pasado, en 2019… C'est le passé du récit à l'oral." },
  { id: 'imperfecto', label: 'Imparfait', es: 'Pretérito imperfecto', hint: "Description, habitude dans le passé : cuando era pequeña…" },
  { id: 'futuro', label: 'Futur', es: 'Futuro simple', hint: "À l'oral, on dit souvent « ir a + infinitif » : voy a comer." },
  { id: 'condicional', label: 'Conditionnel', es: 'Condicional', hint: "Politesse et hypothèses : me gustaría, podrías…" },
  { id: 'subjuntivo', label: 'Subjonctif présent', es: 'Presente de subjuntivo', hint: "Après quiero que, espero que, cuando (futur), ojalá… Indispensable pour parler comme un natif." },
];

const END = {
  presente: { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] },
  indefinido: { ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], ir: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'] },
  imperfecto: { ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], ir: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'] },
  subjuntivo: { ar: ['e', 'es', 'e', 'emos', 'éis', 'en'], er: ['a', 'as', 'a', 'amos', 'áis', 'an'], ir: ['a', 'as', 'a', 'amos', 'áis', 'an'] },
};
const FUT = ['é', 'ás', 'á', 'emos', 'éis', 'án'];
const COND = ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'];
const HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];
const STRONG = ['e', 'iste', 'o', 'imos', 'isteis', 'ieron'];
const REFL = ['me', 'te', 'se', 'nos', 'os', 'se'];
const STRESSED = [0, 1, 2, 5];

const IRR = {
  ser: {
    presente: ['soy', 'eres', 'es', 'somos', 'sois', 'son'],
    indefinido: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
    imperfecto: ['era', 'eras', 'era', 'éramos', 'erais', 'eran'],
    subjuntivo: ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean'],
  },
  estar: {
    presente: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'],
    strong: 'estuv',
    subjuntivo: ['esté', 'estés', 'esté', 'estemos', 'estéis', 'estén'],
  },
  ir: {
    presente: ['voy', 'vas', 'va', 'vamos', 'vais', 'van'],
    indefinido: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
    imperfecto: ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban'],
    subjuntivo: ['vaya', 'vayas', 'vaya', 'vayamos', 'vayáis', 'vayan'],
  },
  haber: {
    presente: HABER, strong: 'hub', fut: 'habr',
    subjuntivo: ['haya', 'hayas', 'haya', 'hayamos', 'hayáis', 'hayan'],
  },
  tener: { yo: 'tengo', stem: 'ie', strong: 'tuv', fut: 'tendr' },
  venir: { yo: 'vengo', stem: 'ie', strong: 'vin', fut: 'vendr' },
  hacer: { yo: 'hago', strong: 'hic', strong3: 'hizo', fut: 'har', part: 'hecho' },
  deshacer: { yo: 'deshago', strong: 'deshic', strong3: 'deshizo', fut: 'deshar', part: 'deshecho' },
  poder: { stem: 'ue', strong: 'pud', fut: 'podr' },
  poner: { yo: 'pongo', strong: 'pus', fut: 'pondr', part: 'puesto' },
  salir: { yo: 'salgo', fut: 'saldr' },
  saber: { yo: 'sé', strong: 'sup', fut: 'sabr', subjuntivo: ['sepa', 'sepas', 'sepa', 'sepamos', 'sepáis', 'sepan'] },
  querer: { stem: 'ie', strong: 'quis', fut: 'querr' },
  decir: { presente: ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'], strong: 'dij', fut: 'dir', part: 'dicho' },
  ver: {
    presente: ['veo', 'ves', 've', 'vemos', 'veis', 'ven'],
    indefinido: ['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron'],
    imperfecto: ['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían'],
    part: 'visto',
  },
  dar: {
    presente: ['doy', 'das', 'da', 'damos', 'dais', 'dan'],
    indefinido: ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'],
    subjuntivo: ['dé', 'des', 'dé', 'demos', 'deis', 'den'],
  },
  traer: { yo: 'traigo', strong: 'traj' },
  caer: { yo: 'caigo' },
  oír: {
    presente: ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'],
    indefinido: ['oí', 'oíste', 'oyó', 'oímos', 'oísteis', 'oyeron'],
    fut: 'oir', part: 'oído',
  },
  conducir: { strong: 'conduj' },
  traducir: { strong: 'traduj' },
  producir: { strong: 'produj' },
  andar: { strong: 'anduv' },
  morir: { stem: 'ue', part: 'muerto' },
  volver: { stem: 'ue', part: 'vuelto' },
  devolver: { stem: 'ue', part: 'devuelto' },
  resolver: { stem: 'ue', part: 'resuelto' },
  escribir: { part: 'escrito' },
  describir: { part: 'descrito' },
  abrir: { part: 'abierto' },
  romper: { part: 'roto' },
  descubrir: { part: 'descubierto' },
  cubrir: { part: 'cubierto' },
};

const STEM = {};
'pensar empezar comenzar entender preferir sentir cerrar perder despertar mentir divertir sugerir recomendar nevar encender defender convertir calentar sentar atravesar regar fregar negar'
  .split(' ').forEach(v => (STEM[v] = 'ie'));
'encontrar contar costar recordar mover llover soler probar mostrar volar almorzar acostar soñar doler dormir colgar rogar'
  .split(' ').forEach(v => (STEM[v] = 'ue'));
'pedir servir repetir seguir vestir elegir medir corregir conseguir competir despedir perseguir'
  .split(' ').forEach(v => (STEM[v] = 'i'));
STEM.jugar = 'ue_u';

function replaceLast(s, from, to) {
  const i = s.lastIndexOf(from);
  return i < 0 ? s : s.slice(0, i) + to + s.slice(i + from.length);
}
function applyStem(stem, sc) {
  if (!sc) return stem;
  if (sc === 'ue_u') return replaceLast(stem, 'u', 'ue');
  return replaceLast(stem, sc === 'ue' ? 'o' : 'e', sc);
}
function weakStem(stem, sc, type) {
  if (type !== 'ir' || !sc || sc === 'ue_u') return stem;
  return sc === 'ue' ? replaceLast(stem, 'o', 'u') : replaceLast(stem, 'e', 'i');
}
const isUir = (stem, type) => type === 'ir' && /[^gq]u$/.test(stem);

function parse(verbInput) {
  let verb = String(verbInput || '').trim().toLowerCase();
  let refl = false;
  if (/(ar|er|ir|ír)se$/.test(verb)) { refl = true; verb = verb.slice(0, -2); }
  const m = verb.match(/^([a-záéíóúñü]*?)(ar|er|ir|ír)$/);
  if (!m) return null;
  return { verb, refl, stem: m[1], type: m[2] === 'ír' ? 'ir' : m[2] };
}

function presente(p, irr, sc) {
  if (irr.presente) return irr.presente.slice();
  const { stem, type } = p;
  const e = END.presente[type];
  const changed = applyStem(stem, sc);
  const f = e.map((end, i) => (STRESSED.includes(i) ? changed : stem) + end);
  if (isUir(stem, type)) STRESSED.forEach(i => (f[i] = stem + 'y' + e[i]));
  if (irr.yo) f[0] = irr.yo;
  else if (type !== 'ar' && /[aeiou]c$/.test(stem)) f[0] = stem.slice(0, -1) + 'zco';
  else if (type !== 'ar' && /g$/.test(stem)) f[0] = changed.slice(0, -1) + 'jo';
  else if (type === 'ir' && /gu$/.test(stem)) f[0] = changed.slice(0, -1) + 'o';
  return f;
}

function indefinido(p, irr, sc) {
  if (irr.indefinido) return irr.indefinido.slice();
  const { stem, type } = p;
  if (irr.strong) {
    const s = irr.strong;
    const f = STRONG.map(e => s + e);
    if (/j$/.test(s)) f[5] = s + 'eron';
    if (irr.strong3) f[2] = irr.strong3;
    return f;
  }
  if (type !== 'ar' && /[aeo]$/.test(stem)) {
    return [stem + 'í', stem + 'íste', stem + 'yó', stem + 'ímos', stem + 'ísteis', stem + 'yeron'];
  }
  const ws = weakStem(stem, sc, type);
  const f = END.indefinido[type].map((end, i) => ([2, 5].includes(i) ? ws : stem) + end);
  if (isUir(stem, type)) { f[2] = stem + 'yó'; f[5] = stem + 'yeron'; }
  if (type === 'ar') {
    if (/c$/.test(stem)) f[0] = stem.slice(0, -1) + 'qué';
    else if (/g$/.test(stem)) f[0] = stem + 'ué';
    else if (/z$/.test(stem)) f[0] = stem.slice(0, -1) + 'cé';
  }
  return f;
}

function participio(p, irr) {
  if (irr.part) return irr.part;
  const { stem, type } = p;
  if (type === 'ar') return stem + 'ado';
  return /[aeo]$/.test(stem) ? stem + 'ído' : stem + 'ido';
}

function subjuntivo(p, irr, sc) {
  if (irr.subjuntivo) return irr.subjuntivo.slice();
  const { stem, type } = p;
  const yo = presente(p, irr, sc)[0];
  const yoStem = yo.replace(/o$/, '');
  const changed = applyStem(stem, sc);
  let b1, b2;
  if (yoStem === changed || yoStem === stem) { b1 = changed; b2 = weakStem(stem, sc, type); }
  else { b1 = yoStem; b2 = yoStem; }
  if (type === 'ar') {
    const fix = b => b.replace(/c$/, 'qu').replace(/g$/, 'gu').replace(/z$/, 'c');
    b1 = fix(b1); b2 = fix(b2);
  }
  return END.subjuntivo[type].map((end, i) => ([3, 4].includes(i) ? b2 : b1) + end);
}

function compute(p, tense, irr, sc) {
  const inf = p.stem + p.type;
  switch (tense) {
    case 'presente': return presente(p, irr, sc);
    case 'indefinido': return indefinido(p, irr, sc);
    case 'imperfecto': return irr.imperfecto ? irr.imperfecto.slice() : END.imperfecto[p.type].map(e => p.stem + e);
    case 'futuro': return FUT.map(e => (irr.fut || inf) + e);
    case 'condicional': return COND.map(e => (irr.fut || inf) + e);
    case 'perfecto': { const pp = participio(p, irr); return HABER.map(h => h + ' ' + pp); }
    case 'subjuntivo': return subjuntivo(p, irr, sc);
    default: return null;
  }
}

/** Conjugue un verbe. Retourne un tableau de 6 formes, ou null si ce n'est pas un infinitif. */
export function conjugate(verbInput, tense, { regularOnly = false } = {}) {
  const p = parse(verbInput);
  if (!p) return null;
  const irr = regularOnly ? {} : (IRR[p.verb] || {});
  const sc = regularOnly ? null : (irr.stem || STEM[p.verb] || null);
  let forms = compute(p, tense, irr, sc);
  if (!forms) return null;
  if (p.refl) forms = forms.map((f, i) => REFL[i] + ' ' + f);
  return forms;
}

/** Le verbe est-il connu du moteur comme irrégulier / à diphtongue ? */
export function verbInfo(verbInput) {
  const p = parse(verbInput);
  if (!p) return null;
  const irr = IRR[p.verb];
  const sc = (irr && irr.stem) || STEM[p.verb];
  let kind = 'régulier';
  if (irr) kind = 'irrégulier';
  else if (sc) kind = sc === 'ue_u' ? 'diphtongue u → ue' : sc === 'ie' ? 'diphtongue e → ie' : sc === 'ue' ? 'diphtongue o → ue' : 'changement e → i';
  return { ...p, kind, reflexive: p.refl };
}
