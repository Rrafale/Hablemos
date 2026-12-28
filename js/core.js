// Socle commun : stockage, profils, progression, navigation, sons et voix.
import { PERSONAS, LEVELS, normalize } from './data.js';
import * as sp from './speech.js';
import * as tts from './tts.js';
import { listModels } from './ai.js';

export const app = document.getElementById('app');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 10);
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.floor(Math.random() * a.length)];

export const store = {
  get(k, d) { try { const v = localStorage.getItem('hablemos:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hablemos:' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('hablemos:' + k); } catch {} },
};
export function todayStr(d = new Date()) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
export function addDays(str, n) { const d = new Date(str + 'T12:00:00'); d.setDate(d.getDate() + n); return todayStr(d); }

// ---------------------------------------------------------------- état global
export const S = {
  settings: store.get('settings', { apiKey: '', model: '', models: [], speed: 'rapide' }),
  profiles: store.get('profiles', []),
  pid: store.get('current', null),
  // données du profil courant
  carnet: [], memory: {}, stats: null, progress: {}, stickers: [],
  screen: 'profiles',
};

// Migration depuis la première version (un seul profil).
(function migrate() {
  const old = store.get('profile', null);
  if (!old || S.profiles.length) return;
  const id = 'p' + uid();
  S.profiles = [{ id, name: old.name || 'Moi', kind: 'adulte', age: 30, avatar: '🌻', level: old.level || 'a2', persona: old.persona || 'lucia', subtitles: !!old.subtitles, voiceURI: old.voiceURI || '', rate: old.rate || 0 }];
  S.settings = { apiKey: old.apiKey || '', model: '', models: [], speed: 'rapide' };
  store.set('p:' + id + ':carnet', store.get('carnet', []));
  store.set('p:' + id + ':memory', store.get('memory', {}));
  store.set('p:' + id + ':stats', store.get('stats', null));
  ['profile', 'carnet', 'memory', 'stats'].forEach(store.del);
  S.pid = id;
  store.set('profiles', S.profiles); store.set('settings', S.settings); store.set('current', id);
})();

const emptyStats = () => ({ xp: 0, sentences: 0, minutes: 0, lessons: 0, days: {}, xpDays: {}, active: {} });

export function loadProfile(id) {
  S.pid = id;
  store.set('current', id);
  const k = 'p:' + id + ':';
  S.carnet = store.get(k + 'carnet', []);
  S.memory = store.get(k + 'memory', {});
  S.stats = { ...emptyStats(), ...(store.get(k + 'stats', null) || {}) };
  S.progress = store.get(k + 'progress', {});
  S.stickers = store.get(k + 'stickers', []);
}
export function save() {
  store.set('settings', S.settings);
  store.set('profiles', S.profiles);
  if (!S.pid) return;
  const k = 'p:' + S.pid + ':';
  store.set(k + 'carnet', S.carnet); store.set(k + 'memory', S.memory); store.set(k + 'stats', S.stats);
  store.set(k + 'progress', S.progress); store.set(k + 'stickers', S.stickers);
}
export function deleteProfile(id) {
  ['carnet', 'memory', 'stats', 'progress', 'stickers'].forEach(x => store.del('p:' + id + ':' + x));
  S.profiles = S.profiles.filter(p => p.id !== id);
  if (S.pid === id) S.pid = null;
  save();
}

export const prof = () => S.profiles.find(p => p.id === S.pid) || null;
export const isKid = () => prof()?.kind === 'enfant';
export const persona = () => PERSONAS[prof()?.persona] || PERSONAS.lucia;
export const level = () => isKid() ? { id: 'a1', label: 'Enfant', cefr: 'A1', rate: 0.8 } : (LEVELS.find(l => l.id === prof()?.level) || LEVELS[1]);
export const memOf = () => (S.memory[persona().id] ||= []);
export const rate = () => (prof()?.rate || level().rate);

// ---------------------------------------------------------------- progression
export const DAILY_XP = 30;
export function bump({ sentences = 0, xp = 0, lessons = 0 } = {}) {
  const t = todayStr(), st = S.stats;
  st.days[t] = (st.days[t] || 0) + sentences;
  st.xpDays[t] = (st.xpDays[t] || 0) + xp;
  st.sentences += sentences; st.xp += xp; st.lessons += lessons;
  st.active[t] = true;
  save();
}
export const xpToday = () => S.stats?.xpDays?.[todayStr()] || 0;
export function streak() {
  const act = S.stats?.active || {};
  let d = todayStr(), n = 0;
  if (!act[d]) d = addDays(d, -1);
  while (act[d]) { n++; d = addDays(d, -1); }
  return n;
}
export function lvlInfo() {
  const xp = S.stats?.xp || 0;
  const lvl = Math.floor(Math.sqrt(xp / 25)) + 1;
  const from = 25 * (lvl - 1) ** 2, to = 25 * lvl ** 2;
  return { lvl, pct: Math.round(((xp - from) / (to - from)) * 100) };
}

export const INTERVALS = [0, 1, 3, 7, 16, 35];
export function addCarnet(item) {
  const key = normalize(item.es);
  if (!key || S.carnet.some(c => normalize(c.es) === key)) return false;
  S.carnet.unshift({ id: uid(), box: 0, due: todayStr(), added: todayStr(), note: '', ...item });
  save();
  return true;
}
export function addMemory(fact) {
  const m = memOf(), k = normalize(fact);
  if (!k || m.some(x => normalize(x) === k)) return;
  m.push(fact);
  if (m.length > 40) m.shift();
  save();
}
export const dueItems = () => S.carnet.filter(c => c.due <= todayStr());

// ---------------------------------------------------------------- voix & sons
let aiOffUntil = 0, aiWarned = false;
export const aiVoiceOn = () => !isKid() && S.settings.aiVoice !== false && !!S.settings.apiKey && Date.now() > aiOffUntil;
async function ttsModels() {
  if (S.settings.ttsModels?.length) return S.settings.ttsModels;
  if (S.settings.ttsChecked && Date.now() - S.settings.ttsChecked < 86400000) return [];
  try { S.settings.ttsModels = tts.rankTTS(await listModels(S.settings.apiKey)); } catch { S.settings.ttsModels = []; }
  S.settings.ttsChecked = Date.now(); save();
  return S.settings.ttsModels;
}
export const aiVoiceName = () => prof()?.aiVoice || tts.DEFAULT_VOICE[persona().id] || 'Kore';

/** Lit de l'espagnol : voix IA si elle est activée (sauf pendant les appels), sinon voix du téléphone. */
export async function say(text, opts = {}) {
  sp.unlock();
  const o = { lang: persona().lang, rate: rate(), voiceURI: prof()?.voiceURI, ...opts };
  if (aiVoiceOn() && !opts.queue && !opts.phone) {
    try {
      const models = await ttsModels();
      if (models.length) return await tts.aiSpeak(text, { key: S.settings.apiKey, models, voice: aiVoiceName(), lang: o.lang, rate: o.rate });
    } catch (e) {
      if ([403, 404, 429].includes(e.status)) {
        aiOffUntil = Date.now() + 10 * 60000;
        if (!aiWarned) { aiWarned = true; toast(e.status === 429 ? 'Quota de la voix IA atteint : la voix du téléphone prend le relais.' : "Voix IA indisponible avec cette clé : la voix du téléphone prend le relais.", 4500); }
      }
    }
  }
  return sp.speak(text, o);
}

/** Transforme un texte espagnol en mots qu'on peut toucher pour les entendre seuls. */
export function tapWords(text) {
  return String(text ?? '').split(/(\s+)/).map(tok => {
    if (!tok.trim()) return tok;
    const core = tok.replace(/^[¿¡"«(]+|[.,!?;:»")…]+$/g, '');
    return core ? `<span class="w" data-act="word" data-w="${esc(core)}">${esc(tok)}</span>` : esc(tok);
  }).join('');
}
export function sayFr(text) { sp.unlock(); return sp.speak(text, { lang: 'fr-FR', rate: 1 }); }

let actx;
export function sound(kind) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === 'good' ? [[660, 0], [880, 0.09]] : kind === 'win' ? [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.32]] : [[220, 0], [180, 0.12]];
    notes.forEach(([f, t]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'triangle' : 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, actx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.22);
      o.connect(g).connect(actx.destination);
      o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.25);
    });
  } catch {}
  if (navigator.vibrate && kind === 'bad') navigator.vibrate(60);
}

export function toast(msg, ms = 3200) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

export function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const em = ['🎉', '⭐', '✨', '🎊', '💫', '🌟'];
  box.innerHTML = Array.from({ length: 28 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.6}s;font-size:${16 + Math.random() * 18}px">${pick(em)}</i>`).join('');
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

// ---------------------------------------------------------------- navigation
export const SCREENS = {};   // nom -> { render(): html, after?(), leave?() }
export const ACT = {};       // data-act
export const FORMS = {};     // data-form
export const CHANGE = {};    // data-change
export const INPUT = {};     // data-input (à chaque frappe)

export function go(name) {
  const cur = SCREENS[S.screen];
  if (cur?.leave && S.screen !== name) cur.leave();
  S.screen = name;
  render();
  window.scrollTo(0, 0);
}
export function render() {
  const sc = SCREENS[S.screen];
  document.body.dataset.screen = S.screen;
  document.body.classList.toggle('kid', isKid());
  document.documentElement.style.setProperty('--persona', persona().color);
  app.innerHTML = sc ? sc.render() : '';
  sc?.after?.();
}

export function avatar(p, size = '') { return `<div class="avatar ${size}" style="--c:${p.color}"><span>${p.emoji}</span></div>`; }

export function nav() {
  if (isKid()) return '';
  const due = dueItems().length;
  const items = [['home', '🏠', 'Accueil'], ['parcours', '📚', 'Leçons'], ['write', '💬', 'Écrire'], ['translate', '🔁', 'Traduire'], ['carnet', '📒', 'Carnet'], ['settings', '⚙️', 'Réglages']];
  const on = { review: 'carnet', lesson: 'parcours', conj: 'parcours' }[S.screen] || S.screen;
  return `<nav class="nav">${items.map(([id, ic, label]) => `
    <button ${id === 'write' ? 'data-act="open-write"' : `data-act="go" data-to="${id}"`} class="${on === id ? 'on' : ''}">
      <span class="ic">${ic}${id === 'carnet' && due ? `<i class="badge">${due > 99 ? '99+' : due}</i>` : ''}</span><span>${label}</span>
    </button>`).join('')}</nav>`;
}

ACT.go = b => go(b.dataset.to);
ACT.say = b => say(b.dataset.text, b.dataset.slow ? { rate: rate() * 0.7 } : {});
ACT.word = b => { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 900); say(b.dataset.w, { rate: rate() * 0.85 }); };

export function bindEvents() {
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    e.preventDefault();
    ACT[b.dataset.act]?.(b, e);
  });
  app.addEventListener('submit', e => {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    FORMS[f.dataset.form]?.(f);
  });
  // Garde le clavier ouvert quand on touche un bouton d'accent.
  app.addEventListener('pointerdown', e => { if (e.target.closest('.accents button')) e.preventDefault(); });
  app.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el) CHANGE[el.dataset.change]?.(el); });
  app.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el) INPUT[el.dataset.input]?.(el); });
}

// Petit clavier d'accents pour écrire en espagnol.
export function accentBar(target) {
  return `<div class="accents">${['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'].map(c => `<button type="button" data-act="accent" data-c="${c}" data-target="${target}">${c}</button>`).join('')}</div>`;
}
ACT.accent = b => {
  const el = document.getElementById(b.dataset.target);
  if (!el) return;
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, s) + b.dataset.c + el.value.slice(e);
  el.focus();
  el.setSelectionRange(s + 1, s + 1);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
