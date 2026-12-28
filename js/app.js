import { S, SCREENS, ACT, FORMS, CHANGE, INPUT, go, render, esc, uid, shuffle, save, bump, prof, isKid, persona, level, memOf, rate, say, toast, tapWords, aiVoiceName, avatar, nav, streak, lvlInfo, xpToday, DAILY_XP, dueItems, todayStr, addDays, INTERVALS, loadProfile, deleteProfile, bindEvents, sound, accentBar, store } from './core.js';
import { PERSONAS, LEVELS, SCENARIOS, VERBS, VERB_FR, normalize, compareSentences, checkWritten } from './data.js';
import { conjugate, verbInfo, TENSES, PERSONS } from './conjugation.js';
import { STEPS, STICKERS } from './curriculum.js';
import { nextLesson, parcoursHTML } from './lesson.js';
import './convo.js';
import './translate.js';
import * as sp from './speech.js';
import * as ai from './ai.js';
import { AI_VOICES, rankTTS } from './tts.js';

const AVATARS = ['🌻', '🦊', '🐼', '🦄', '🐯', '🐸', '🐵', '🐧', '🦁', '🐨', '🐙', '🦖', '🚀', '⚽', '🎸', '🌈'];

// ---------------------------------------------------------------- profils
let NP = null; // création de profil

SCREENS.profiles = {
  render: () => `<main class="profiles">
    <div class="logo center">¡Hablemos!</div>
    <h2 class="center">Qui apprend aujourd'hui ?</h2>
    <div class="pgrid">${S.profiles.map(p => `
      <button class="pcard" data-act="pick-profile" data-id="${p.id}"><span class="pav">${p.avatar}</span><b>${esc(p.name)}</b><small>${p.kind === 'enfant' ? p.age + ' ans' : (LEVELS.find(l => l.id === p.level)?.label || '')}</small></button>`).join('')}
      <button class="pcard add" data-act="new-profile"><span class="pav">＋</span><b>Ajouter</b><small>adulte ou enfant</small></button>
    </div>
  </main>`,
};
ACT['pick-profile'] = b => { loadProfile(b.dataset.id); go('home'); };
ACT['new-profile'] = () => { NP = { step: 0, kind: '', name: '', age: 8, avatar: '🦊', level: 'a2', persona: 'lucia' }; go('newprofile'); };
ACT['switch-profile'] = () => go('profiles');

SCREENS.newprofile = {
  render: () => {
    const first = !S.profiles.length;
    const s = NP.step;
    let body = '';
    if (s === 0) body = `
      ${first ? `<div class="hero"><div class="logo">¡Hablemos!</div><p>L'espagnol en jouant et en parlant, pour toute la famille.</p></div>` : '<h2>Nouveau profil</h2>'}
      <p class="label center">Qui va apprendre ?</p>
      <div class="kind-grid">
        <button class="kind" data-act="np-kind" data-k="adulte"><span>🧑</span><b>Un adulte</b><small>Leçons, appels et écrit avec un personnage</small></button>
        <button class="kind" data-act="np-kind" data-k="enfant"><span>🧒</span><b>Un enfant</b><small>Jeux en images, écoute et prononciation</small></button>
      </div>
      ${!sp.sttSupported ? `<div class="warn">⚠️ Ce navigateur ne gère pas le micro. Utilise <b>Chrome</b> (Android) ou <b>Safari</b> (iPhone).</div>` : ''}`;
    if (s === 1) body = `
      <h2>${NP.kind === 'enfant' ? 'Comment s\'appelle ton enfant ?' : 'Comment t\'appelles-tu ?'}</h2>
      <label class="field"><input id="np-name" value="${esc(NP.name)}" placeholder="Prénom" autocomplete="off"></label>
      <p class="label">Choisis une image</p>
      <div class="av-grid">${AVATARS.map(a => `<button class="${NP.avatar === a ? 'on' : ''}" data-act="np-av" data-a="${a}">${a}</button>`).join('')}</div>
      ${NP.kind === 'enfant' ? `<p class="label">Âge</p><div class="age-row">${[4, 5, 6, 7, 8, 9, 10, 11, 12].map(a => `<button class="${NP.age === a ? 'on' : ''}" data-act="np-age" data-a="${a}">${a}</button>`).join('')}</div>` : ''}
      <button class="btn primary big" data-act="np-next">Continuer</button>`;
    if (s === 2) body = `
      <h2>Quel est ton niveau ?</h2>
      <div class="choices">${LEVELS.map(l => `<button class="choice ${NP.level === l.id ? 'on' : ''}" data-act="np-level" data-id="${l.id}"><b>${l.label}</b><small>${l.cefr}</small></button>`).join('')}</div>
      <button class="btn primary big" data-act="np-next">Continuer</button>`;
    if (s === 3) body = `
      <h2>Avec qui veux-tu discuter ?</h2>
      <div class="personas">${Object.values(PERSONAS).map(p => `
        <button class="persona ${NP.persona === p.id ? 'on' : ''}" data-act="np-persona" data-id="${p.id}" style="--c:${p.color}">${avatar(p)}<div><b>${p.name}, ${p.age} ans</b><small>${p.city} · ${p.country}</small><p>${esc(p.bio)}</p></div></button>`).join('')}</div>
      <button class="btn primary big" data-act="np-next">Continuer</button>`;
    if (s === 4) body = `
      <h2>La clé pour discuter avec ${PERSONAS[NP.persona].name}</h2>
      <p>Les leçons fonctionnent sans rien. Pour les <b>appels et l'écrit</b> avec ${PERSONAS[NP.persona].name}, l'application utilise l'IA Gemini de Google. Il faut une clé, à créer une seule fois :</p>
      ${keyGuide()}
      <label class="field"><span>Colle ta clé ici</span><input id="np-key" placeholder="AIza…" autocomplete="off" spellcheck="false"></label>
      <button class="btn primary big" data-act="np-finish" data-key="1">C'est parti ! 🎉</button>
      <button class="btn ghost" data-act="np-finish">Plus tard (leçons seulement)</button>`;
    const dots = `<div class="dots">${[0, 1, 2, 3, 4].slice(0, NP.kind === 'enfant' ? 2 : (S.settings.apiKey ? 4 : 5)).map(i => `<i class="${i === s ? 'on' : ''}"></i>`).join('')}</div>`;
    return `<main class="onboarding">${NP.kind ? dots : ''}${body}
      ${s > 0 ? `<button class="back-link" data-act="np-back">← Retour</button>` : (!first ? `<button class="back-link" data-act="go" data-to="profiles">← Annuler</button>` : '')}</main>`;
  },
};
ACT['np-kind'] = b => { NP.kind = b.dataset.k; NP.avatar = NP.kind === 'enfant' ? '🦊' : '🌻'; NP.step = 1; render(); };
ACT['np-av'] = b => { NP.name = document.getElementById('np-name')?.value || NP.name; NP.avatar = b.dataset.a; render(); };
ACT['np-age'] = b => { NP.name = document.getElementById('np-name')?.value || NP.name; NP.age = +b.dataset.a; render(); };
ACT['np-level'] = b => { NP.level = b.dataset.id; render(); };
ACT['np-persona'] = b => { NP.persona = b.dataset.id; render(); };
ACT['np-back'] = () => { NP.step--; render(); };
ACT['np-next'] = () => {
  if (NP.step === 1) {
    NP.name = (document.getElementById('np-name')?.value || '').trim();
    if (!NP.name) { toast('Il manque le prénom 🙂'); return; }
    if (NP.kind === 'enfant') return createProfile();
  }
  if (NP.step === 3 && S.settings.apiKey) return createProfile();
  NP.step++; render();
};
ACT['np-finish'] = async b => {
  if (b.dataset.key) {
    const k = (document.getElementById('np-key')?.value || '').trim();
    if (!k) { toast('Colle ta clé, ou choisis « Plus tard ».'); return; }
    S.settings.apiKey = k; save();
    await testKey(k);
  }
  createProfile();
};
function createProfile() {
  const p = { id: 'p' + uid(), name: NP.name, kind: NP.kind, age: NP.age, avatar: NP.avatar, level: NP.kind === 'enfant' ? 'a1' : NP.level, persona: NP.persona, subtitles: NP.level === 'a1', voiceURI: '', rate: 0 };
  S.profiles.push(p);
  save();
  loadProfile(p.id);
  NP = null;
  go('home');
}

function keyGuide() {
  return `<ol class="guide">
    <li>Ouvre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> et connecte-toi avec un compte Google.</li>
    <li>Appuie sur <b>« Create API key »</b>.</li>
    <li>Copie la clé (elle commence par <code>AIza</code>) et colle-la ci-dessous.</li>
  </ol>
  <p class="muted small">La clé reste uniquement sur ce téléphone. En Europe, Google n'utilise pas les échanges pour entraîner ses modèles. Ses conditions réservent l'API aux adultes : les profils enfants n'y ont pas accès.</p>`;
}

async function testKey(key) {
  try {
    toast('Vérification de la clé…');
    const names = await ai.listModels(key);
    S.settings.models = ai.rankModels(names, S.settings.speed);
    S.settings.model = S.settings.models[0] || ai.FALLBACK_MODELS[0];
    S.settings.ttsModels = rankTTS(names); S.settings.ttsChecked = Date.now();
    save();
    toast('✅ Clé valide ! Tout est prêt.');
    return true;
  } catch (e) { toast('❌ ' + e.message, 5000); return false; }
}

// ---------------------------------------------------------------- accueil
let scPick = null;

function homeAdult() {
  const p = persona(), me = prof();
  const n = nextLesson();
  const xp = xpToday(), pct = Math.min(100, Math.round((xp / DAILY_XP) * 100));
  const { lvl } = lvlInfo();
  const due = dueItems().length;
  const done = S.progress[n.unit.id] || 0;
  return `<main class="home">
    <header class="home-head">
      <button class="me" data-act="switch-profile" title="Changer de profil">${me.avatar}</button>
      <div class="hi"><h1>¡Hola, ${esc(me.name)}!</h1><p class="muted">${greeting()}</p></div>
      <div class="chips"><span class="chip">🔥 ${streak()}</span><span class="chip">⭐ ${lvl}</span></div>
    </header>

    <button class="lesson-card" data-act="lesson-start" data-u="${n.unit.id}" data-s="${n.step}">
      <span class="lc-emoji">${n.unit.emoji}</span>
      <div class="lc-txt"><small>📚 Ta leçon du jour · 5 min</small><b>${esc(n.unit.title)}</b><span>${STEPS[n.step].emoji} ${STEPS[n.step].title} · étape ${n.step + 1}/4</span></div>
      <span class="lc-go">${done ? 'Continuer' : 'Commencer'}</span>
    </button>

    <div class="duo">
      <button class="act-card ac-call" data-act="convo" data-sc="libre" data-mode="call" style="--c:${p.color}">
        ${avatar(p, 'sm')}<b>Appeler ${p.name}</b><small>Parler à voix haute</small></button>
      <button class="act-card ac-write" data-act="open-write">
        <span class="ac-ic">💬</span><b>Écrire à ${p.name}</b><small>S'entraîner à l'écrit</small></button>
    </div>

    <section class="goal">
      <div class="goal-top"><b>Objectif du jour</b><span>${xp} / ${DAILY_XP} XP</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${pct >= 100 ? '<p class="small goal-ok">✅ Objectif atteint, ¡enhorabuena!</p>' : ''}
    </section>

    ${backupCard()}
    ${due ? `<button class="review-cta" data-act="start-review"><span>🧠</span><div><b>${due} expression${due > 1 ? 's' : ''} à revoir</b><small>Tirées de tes conversations</small></div><span>›</span></button>` : ''}

    <h2 class="section">Mises en situation</h2>
    <div class="scenarios">${SCENARIOS.filter(s => s.id !== 'libre').map(s => `
      <button class="scenario" data-act="sc-pick" data-sc="${s.id}"><span class="em">${s.emoji}</span><b>${s.title}</b><small>${s.desc}</small></button>`).join('')}</div>
    ${scPick ? scSheet() : ''}
  </main>${nav()}`;
}
function scSheet() {
  const s = SCENARIOS.find(x => x.id === scPick);
  return `<div class="sheet-bg" data-act="sc-close"></div><div class="sheet">
    <div class="sheet-h"><span class="em">${s.emoji}</span><div><b>${s.title}</b><small>${s.desc}</small></div></div>
    <button class="btn primary big" data-act="convo" data-sc="${s.id}" data-mode="call">📞 En appel</button>
    <button class="btn big" data-act="convo" data-sc="${s.id}" data-mode="write">💬 À l'écrit</button>
    <button class="btn ghost" data-act="sc-close">Annuler</button></div>`;
}
ACT['sc-pick'] = b => { scPick = b.dataset.sc; render(); };
ACT['sc-close'] = () => { scPick = null; render(); };
const _convo = ACT.convo;
ACT.convo = b => { scPick = null; _convo(b); };

function homeKid() {
  const me = prof();
  const n = nextLesson();
  const owned = S.stickers;
  return `<main class="home kidhome">
    <header class="home-head">
      <button class="me" data-act="switch-profile" title="Changer de joueur">${me.avatar}</button>
      <div class="hi"><h1>¡Hola, ${esc(me.name)}!</h1></div>
      <div class="chips"><span class="chip">⭐ ${S.stats.xp}</span></div>
    </header>
    <button class="kid-play" data-act="lesson-start" data-u="${n.unit.id}" data-s="${n.step}">
      <span class="kp-emoji">${n.unit.emoji}</span>
      <b>${esc(n.unit.title)}</b>
      <span class="kp-btn">▶ Jouer !</span>
    </button>
    <section class="album">
      <h2>Mes autocollants <small>${owned.length}/${STICKERS.length}</small></h2>
      <div class="stickers">${STICKERS.slice(0, Math.max(12, Math.ceil((owned.length + 4) / 4) * 4)).map((s, i) => `<span class="${owned.includes(s) ? 'got' : ''}">${owned.includes(s) ? s : '?'}</span>`).join('')}</div>
    </section>
    <h2 class="section">Le parcours</h2>
    ${parcoursHTML()}
    <div class="kid-foot"><button class="btn ghost small" data-act="switch-profile">👨‍👩‍👧 Changer de joueur</button><button class="btn ghost small" data-act="gate" data-to="settings">⚙️ Parents</button></div>
  </main>`;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días ☀️';
  if (h < 20) return 'Buenas tardes 🌤️';
  return 'Buenas noches 🌙';
}
SCREENS.home = { render: () => (isKid() ? homeKid() : homeAdult()) };

// ---------------------------------------------------------------- accès parents
let gate = null;
ACT.gate = b => { const a = 3 + Math.floor(Math.random() * 7), c = 3 + Math.floor(Math.random() * 7); gate = { a, c, to: b.dataset.to }; go('gate'); };
SCREENS.gate = {
  render: () => `<main class="gate"><div class="big-emoji">🔒</div><h2>Espace parents</h2><p>Combien font <b>${gate.a} × ${gate.c}</b> ?</p>
    <form data-form="gate" class="gate-form"><input id="gate-in" inputmode="numeric" autocomplete="off"><button class="btn primary">OK</button></form>
    <button class="btn ghost" data-act="go" data-to="home">Retour</button></main>`,
  after: () => document.getElementById('gate-in')?.focus(),
};
FORMS.gate = () => { if (+document.getElementById('gate-in').value === gate.a * gate.c) go(gate.to); else { toast('Ce n\'est pas ça 🙂'); go('home'); } };

// ---------------------------------------------------------------- carnet & révision
let carnetTab = 'tout', carnetSearch = '', review = null;
const TYPE_LABEL = { mot: 'Mot', phrase: 'Phrase', correction: 'Correction' };

SCREENS.carnet = {
  render: () => {
    const q = normalize(carnetSearch);
    const list = S.carnet.filter(c => (carnetTab === 'tout' || c.type === carnetTab) && (!q || normalize(c.es + ' ' + c.fr).includes(q)));
    const due = dueItems().length;
    return `<main class="carnet">
      <h1>Mon carnet</h1>
      <p class="muted">Ce que tu apprends en discutant avec ${persona().name} arrive ici tout seul : ${S.carnet.length} élément${S.carnet.length > 1 ? 's' : ''}.</p>
      <button class="btn primary big" data-act="start-review" ${due ? '' : 'disabled'}>${due ? `🧠 Réviser (${Math.min(due, 15)})` : '✅ Rien à revoir aujourd\'hui'}</button>
      <div class="tabs">${[['tout', 'Tout'], ['mot', 'Mots'], ['phrase', 'Phrases'], ['correction', 'Corrections']].map(([id, l]) => `<button class="${carnetTab === id ? 'on' : ''}" data-act="carnet-tab" data-id="${id}">${l}</button>`).join('')}</div>
      <input class="search" data-input="carnet-search" value="${esc(carnetSearch)}" placeholder="🔎 Rechercher…">
      ${list.length ? `<ul class="items">${list.slice(0, 300).map(c => `
        <li class="item"><div class="item-main">
            <div class="item-es"><b>${tapWords(c.es)}</b><button class="mini" data-act="say" data-text="${esc(c.es)}">🔊</button></div>
            <div class="item-fr">${c.type === 'correction' ? `<s>${esc(c.fr)}</s>` : esc(c.fr)}</div>
            ${c.note ? `<div class="item-note">${esc(c.note)}</div>` : ''}</div>
          <div class="item-side"><span class="tag">${TYPE_LABEL[c.type] || ''}</span><span class="boxes">${[1, 2, 3, 4, 5].map(i => `<i class="${c.box >= i ? 'on' : ''}"></i>`).join('')}</span>
          <button class="mini del" data-act="carnet-del" data-id="${c.id}">✕</button></div></li>`).join('')}</ul>`
        : `<div class="empty">📭<p>${S.carnet.length ? 'Rien ne correspond.' : `Ton carnet est vide. Discute avec ${persona().name} : nouveaux mots, corrections et phrases demandées s'ajouteront tout seuls.`}</p></div>`}
    </main>${nav()}`;
  },
};
ACT['carnet-tab'] = b => { carnetTab = b.dataset.id; render(); };
ACT['carnet-del'] = b => { S.carnet = S.carnet.filter(c => c.id !== b.dataset.id); save(); render(); };
INPUT['carnet-search'] = el => {
  carnetSearch = el.value; const pos = el.selectionStart; render();
  const n = document.querySelector('[data-input="carnet-search"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
};

ACT['start-review'] = () => {
  const q = shuffle(dueItems()).slice(0, 15);
  if (!q.length) { toast('Rien à revoir 🎉'); return; }
  review = { queue: q, i: 0, state: 'ask', good: 0, total: q.length, retried: new Set() };
  go('review');
};
SCREENS.review = {
  render: () => {
    const r = review;
    if (!r) return '';
    if (r.i >= r.queue.length) return `<main class="review"><div class="done"><div class="big-emoji">${r.good / r.total >= 0.7 ? '🎉' : '💪'}</div>
      <h1>Révision terminée !</h1><p>${r.good} bonne${r.good > 1 ? 's' : ''} réponse${r.good > 1 ? 's' : ''} sur ${r.total}.</p>
      <button class="btn primary big" data-act="go" data-to="home">Retour à l'accueil</button></div></main>`;
    const c = r.queue[r.i];
    const head = `<div class="l-top"><button class="icon" data-act="go" data-to="carnet">✕</button><div class="bar"><i style="width:${Math.round((r.i / r.queue.length) * 100)}%"></i></div><span class="muted small">${r.i + 1}/${r.queue.length}</span></div>`;
    const prompt = c.type === 'correction'
      ? `<p class="l-instr">Dis ou écris cette phrase correctement :</p><div class="prompt-card"><div class="prompt-fr"><s>${esc(c.fr)}</s></div></div>`
      : `<p class="l-instr">Comment dit-on en espagnol ?</p><div class="prompt-card"><div class="prompt-fr">${esc(c.fr)}</div></div>`;
    if (r.state === 'ask') return `<main class="lesson">${head}<div class="l-body">${prompt}
      <form class="type-zone" data-form="rev-type"><textarea id="rev-in" rows="2" placeholder="Écris ta réponse…" spellcheck="false"></textarea>${accentBar('rev-in')}</form>
      ${sp.sttSupported ? `<div class="speak-zone"><button class="mic ${r.listening ? 'listening' : ''}" data-act="rev-mic">${r.listening ? '■' : '🎙️'}</button><div class="interim" id="interim"></div></div>` : ''}</div>
      <div class="l-foot"><button class="btn primary big" data-act="rev-check">Vérifier</button><button class="btn ghost" data-act="rev-skip">Je ne sais pas</button></div></main>`;
    const res = r.result;
    return `<main class="lesson">${head}<div class="l-body">${prompt}</div>
      <div class="l-foot ${res.good ? 'fb-ok' : 'fb-ko'}"><div class="fb">
        <div class="fb-title">${res.good ? '¡Perfecto! ✅' : res.said ? 'Presque…' : 'La réponse'}</div>
        <p class="fb-answer">${res.words ? res.words.map(x => `<span class="${x.ok ? 'ok' : 'ko'}">${esc(x.w)}</span>`).join(' ') : esc(c.es)} <button class="mini" data-act="say" data-text="${esc(c.es)}">🔊</button></p>
        ${res.said ? `<p class="fb-sub">Ta réponse : « ${esc(res.said)} »</p>` : ''}${res.note ? `<p class="fb-note">${esc(res.note)}</p>` : ''}
        ${c.note ? `<p class="fb-sub">${esc(c.note)}</p>` : ''}
        <div class="fb-actions">${!res.good && res.said ? `<button class="btn" data-act="rev-override">J'avais bon</button>` : ''}<button class="btn ${res.good ? 'good' : 'primary'} big" data-act="rev-next">Continuer</button></div>
      </div></div></main>`;
  },
};
function reviewAnswer(said, spoken) {
  const r = review, c = r.queue[r.i];
  let good = false, words = null, note = '';
  if (said) {
    if (spoken) { const cmp = compareSentences(c.es, said); good = cmp.pct >= 80; words = cmp.words; }
    else { const w = checkWritten(c.es, said); good = w.ok; note = w.note || ''; }
  }
  r.result = { good, said, words, note };
  r.state = 'result';
  sound(good ? 'good' : 'bad');
  render();
}
ACT['rev-check'] = () => { const v = document.getElementById('rev-in')?.value.trim(); if (!v) { toast('Écris ou dis ta réponse 🙂'); return; } reviewAnswer(v, false); };
FORMS['rev-type'] = () => ACT['rev-check']();
ACT['rev-skip'] = () => reviewAnswer('', false);
ACT['rev-mic'] = async () => {
  if (review.listening) { sp.stopListening(); return; }
  sp.unlock(); sp.cancelSpeech();
  review.listening = true; render();
  let text = '';
  try { text = await sp.listen(persona().lang, { autoStopMs: 1500, onInterim: t => { const el = document.getElementById('interim'); if (el) el.textContent = t; } }); } catch (e) { toast('Micro : ' + (e.code || e.message)); }
  review.listening = false;
  if (text) reviewAnswer(text, true); else render();
};
function reviewNext(forceGood) {
  const r = review, c = r.queue[r.i];
  const good = forceGood ?? r.result.good;
  const item = S.carnet.find(x => x.id === c.id);
  if (item) {
    if (good) { item.box = Math.min(5, (item.box || 0) + 1); item.due = addDays(todayStr(), INTERVALS[item.box]); }
    else { item.box = 0; item.due = todayStr(); }
  }
  if (good) { r.good++; bump({ xp: 3 }); }
  else if (!r.retried.has(c.id)) { r.retried.add(c.id); r.queue.push(c); r.total++; }
  save();
  r.i++; r.state = 'ask'; r.result = null;
  render();
}
ACT['rev-next'] = () => reviewNext();
ACT['rev-override'] = () => reviewNext(true);

// ---------------------------------------------------------------- conjugaison
const conj = { verb: 'hablar', tense: 'presente', tab: 'explorer', tenses: ['presente', 'indefinido', 'perfecto'], ch: null };

SCREENS.conj = {
  render: () => `<main class="conj"><h1>Conjugaison</h1>
    <div class="tabs"><button class="${conj.tab === 'explorer' ? 'on' : ''}" data-act="conj-tab" data-id="explorer">📖 Explorer</button><button class="${conj.tab === 'defi' ? 'on' : ''}" data-act="conj-tab" data-id="defi">🎯 Défi</button></div>
    ${conj.tab === 'explorer' ? explorer() : defi()}</main>${nav()}`,
  after: () => { if (conj.tab === 'defi' && conj.ch && !conj.ch.res) document.getElementById('defi-in')?.focus(); },
};
function explorer() {
  const info = verbInfo(conj.verb);
  const t = TENSES.find(x => x.id === conj.tense);
  let table = '';
  if (info) {
    const forms = conjugate(conj.verb, conj.tense), reg = conjugate(conj.verb, conj.tense, { regularOnly: true });
    table = `<table class="ctable">${forms.map((f, i) => `<tr><td class="pr">${PERSONS[i]}</td><td class="fm ${f !== reg[i] ? 'irr' : ''}">${esc(f)}</td><td><button class="mini" data-act="say" data-text="${esc(PERSONS[i].split('/')[0] + ' ' + f)}">🔊</button></td></tr>`).join('')}</table>
      <p class="legend"><span class="irr-dot"></span> forme irrégulière ou changement d'orthographe</p>`;
  }
  return `<form class="verb-form" data-form="verb"><input id="verb-in" list="verbs" value="${esc(conj.verb)}" placeholder="Un verbe (ex. tener)" autocomplete="off" autocapitalize="none">
      <datalist id="verbs">${VERBS.map(([v, f]) => `<option value="${v}">${esc(f)}</option>`).join('')}</datalist><button class="btn primary small" type="submit">Voir</button></form>
    ${info ? `<p class="verb-info"><b>${esc(conj.verb)}</b>${VERB_FR[conj.verb] ? ' · ' + esc(VERB_FR[conj.verb]) : ''} <span class="tag">${info.kind}</span></p>` : `<p class="warn">Écris un verbe à l'infinitif (-ar, -er, -ir).</p>`}
    <div class="tense-chips">${TENSES.map(x => `<button class="${conj.tense === x.id ? 'on' : ''}" data-act="conj-tense" data-id="${x.id}">${x.label}</button>`).join('')}</div>
    <p class="tense-hint"><b>${t.es}</b> · ${esc(t.hint)}</p>${table}`;
}
function newQ() {
  const [verb] = VERBS[Math.floor(Math.random() * Math.min(VERBS.length, 20 + Math.floor(Math.random() * 50)))];
  const tense = conj.tenses[Math.floor(Math.random() * conj.tenses.length)];
  let person = Math.floor(Math.random() * 6);
  if (person === 4 && Math.random() < 0.6) person = Math.floor(Math.random() * 4);
  return { verb, tense, person, answer: conjugate(verb, tense)[person] };
}
function defi() {
  const ch = conj.ch;
  if (!ch) return `<p class="muted">10 questions rapides, à l'écrit.</p><p class="label">Temps à travailler :</p>
    <div class="tense-chips wrap">${TENSES.map(x => `<button class="${conj.tenses.includes(x.id) ? 'on' : ''}" data-act="defi-tense" data-id="${x.id}">${x.label}</button>`).join('')}</div>
    <button class="btn primary big" data-act="defi-start" ${conj.tenses.length ? '' : 'disabled'}>Commencer</button>`;
  if (ch.i >= 10) return `<div class="done"><div class="big-emoji">${ch.good >= 8 ? '🏆' : ch.good >= 5 ? '👏' : '💪'}</div><h2>${ch.good} / 10</h2>
    <button class="btn primary big" data-act="defi-start">Rejouer</button><button class="btn ghost" data-act="defi-reset">Changer de temps</button></div>`;
  const q = ch.q, t = TENSES.find(x => x.id === q.tense);
  return `<div class="l-top"><div class="bar"><i style="width:${ch.i * 10}%"></i></div><span class="muted small">${ch.i + 1}/10 · ✅ ${ch.good}</span></div>
    <div class="prompt-card"><div class="muted small">${t.label} · <i>${t.es}</i></div><div class="prompt-es"><span class="pr">${PERSONS[q.person]}</span> + ${q.verb}</div><div class="prompt-sub">${esc(VERB_FR[q.verb] || '')}</div></div>
    ${ch.res ? `<div class="fbox ${ch.res.good ? 'fb-ok' : 'fb-ko'}"><b>${ch.res.good ? '✅ ¡Correcto!' : '❌ La bonne réponse'}</b><p class="fb-answer">${esc(q.answer)} <button class="mini" data-act="say" data-text="${esc(PERSONS[q.person].split('/')[0] + ' ' + q.answer)}">🔊</button></p>${ch.res.note ? `<p class="fb-note">${esc(ch.res.note)}</p>` : ''}${!ch.res.good && ch.res.said ? `<p class="fb-sub">Ta réponse : « ${esc(ch.res.said)} »</p>` : ''}</div>
      <button class="btn primary big" data-act="defi-next">Suivant</button>`
    : `<form class="type-zone" data-form="defi"><input id="defi-in" placeholder="La forme conjuguée…" autocomplete="off" autocapitalize="none" spellcheck="false">${accentBar('defi-in')}</form>
      <button class="btn primary big" data-act="defi-check">Vérifier</button><button class="btn ghost" data-act="defi-skip">Je ne sais pas</button>`}`;
}
ACT['conj-tab'] = b => { conj.tab = b.dataset.id; render(); };
ACT['conj-tense'] = b => { conj.tense = b.dataset.id; render(); };
FORMS.verb = () => { const v = document.getElementById('verb-in').value.trim().toLowerCase(); if (v) { conj.verb = v; render(); } };
ACT['defi-tense'] = b => { const id = b.dataset.id; conj.tenses = conj.tenses.includes(id) ? conj.tenses.filter(t => t !== id) : [...conj.tenses, id]; render(); };
ACT['defi-start'] = () => { conj.ch = { i: 0, good: 0, q: newQ(), res: null }; render(); };
ACT['defi-reset'] = () => { conj.ch = null; render(); };
ACT['defi-next'] = () => { const ch = conj.ch; ch.i++; ch.res = null; ch.q = newQ(); render(); };
function defiAnswer(said) {
  const ch = conj.ch, q = ch.q;
  const v = said.replace(/^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i, '');
  const w = said ? checkWritten(q.answer, v) : { ok: false };
  ch.res = { good: w.ok, note: w.note, said };
  if (w.ok) { ch.good++; bump({ xp: 2 }); }
  sound(w.ok ? 'good' : 'bad');
  render();
}
ACT['defi-check'] = () => defiAnswer((document.getElementById('defi-in')?.value || '').trim());
FORMS.defi = () => ACT['defi-check']();
ACT['defi-skip'] = () => defiAnswer('');

// ---------------------------------------------------------------- réglages
SCREENS.settings = {
  render: () => {
    const me = prof(), kid = isKid();
    const mem = memOf();
    const models = [...new Set([S.settings.model, ...(S.settings.models || [])].filter(Boolean))];
    return `<main class="settings">
      ${kid ? `<button class="back-link" data-act="go" data-to="home">← Retour</button>` : ''}
      <h1>Réglages</h1>
      <section class="panel">
        <h3>${me.avatar} Profil de ${esc(me.name)}</h3>
        <label class="field"><span>Prénom</span><input data-change="p-name" value="${esc(me.name)}"></label>
        <p class="label">Image</p><div class="av-grid small">${AVATARS.map(a => `<button class="${me.avatar === a ? 'on' : ''}" data-act="p-av" data-a="${a}">${a}</button>`).join('')}</div>
        ${kid ? `<label class="field"><span>Âge</span><select data-change="p-age">${[4, 5, 6, 7, 8, 9, 10, 11, 12].map(a => `<option ${a === me.age ? 'selected' : ''}>${a}</option>`).join('')}</select></label>`
          : `<label class="field"><span>Niveau</span><select data-change="p-level">${LEVELS.map(l => `<option value="${l.id}" ${l.id === me.level ? 'selected' : ''}>${l.label} (${l.cefr})</option>`).join('')}</select></label>
        <p class="label">Interlocuteur</p>
        <div class="personas compact">${Object.values(PERSONAS).map(p => `<button class="persona ${me.persona === p.id ? 'on' : ''}" data-act="p-persona" data-id="${p.id}" style="--c:${p.color}">${avatar(p, 'sm')}<div><b>${p.name}</b><small>${p.city}</small></div></button>`).join('')}</div>`}
      </section>

      <section class="panel">
        <h3>Voix</h3>
        ${kid ? '' : `<label class="switch"><input type="checkbox" data-change="ai-voice" ${S.settings.aiVoice !== false ? 'checked' : ''} ${S.settings.apiKey ? '' : 'disabled'}><span>✨ <b>Voix IA naturelle</b> (Gemini) pour écouter les phrases, les mots et l'écrit</span></label>
        ${S.settings.apiKey ? '' : '<p class="muted small">Ajoute la clé Gemini plus bas pour l\'activer.</p>'}
        ${S.settings.aiVoice !== false && S.settings.apiKey ? `<label class="field"><span>Voix IA de ${persona().name}</span><select data-change="p-aivoice">${AI_VOICES.map(v => `<option value="${v.id}" ${v.id === aiVoiceName() ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
        <p class="muted small">Pendant les appels, la voix du téléphone est gardée car elle répond plus vite. Les sons déjà écoutés sont gardés sur le téléphone : ils se rejouent instantanément, même hors connexion. Sans connexion ou si le quota est atteint, la voix du téléphone prend le relais.</p>` : ''}`}
        <label class="field"><span>${kid ? 'Voix espagnole' : 'Voix du téléphone (appels et secours)'}</span><select id="voice-sel" data-change="p-voice"></select></label>
        <label class="field"><span>Vitesse : <b id="rate-v">${rate().toFixed(2)}</b></span><input type="range" min="0.6" max="1.2" step="0.02" value="${rate()}" data-input="p-rate"></label>
        <button class="btn small" data-act="test-voice">🔊 Tester</button>
        ${kid ? '' : `<label class="switch"><input type="checkbox" data-change="p-subs" ${me.subtitles ? 'checked' : ''}><span>Traduction française affichée par défaut</span></label>`}
        <p class="muted small">Pour une voix plus naturelle : Android › Paramètres › Synthèse vocale › télécharger la voix espagnole de Google. iPhone › Réglages › Accessibilité › Contenu énoncé › Voix › Espagnol (voix « Améliorée »).</p>
      </section>

      <section class="panel">
        <h3>Conversation avec l'IA ${S.settings.apiKey ? '✅' : '⚠️'}</h3>
        ${S.settings.apiKey ? '' : keyGuide()}
        <label class="field"><span>Clé Gemini (partagée par les profils adultes)</span><input id="key-in" type="password" value="${esc(S.settings.apiKey)}" placeholder="AIza…" autocomplete="off" spellcheck="false"></label>
        <div class="row"><button class="btn primary small" data-act="save-key">Enregistrer et tester</button><a class="btn ghost small" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Mes clés</a></div>
        <p class="label">Priorité</p>
        <div class="seg"><button class="${S.settings.speed === 'rapide' ? 'on' : ''}" data-act="speed" data-v="rapide">⚡ Réponses rapides</button><button class="${S.settings.speed !== 'rapide' ? 'on' : ''}" data-act="speed" data-v="precis">🎯 Plus précis</button></div>
        ${models.length ? `<label class="field"><span>Modèle</span><select data-change="model">${models.map(m => `<option ${m === S.settings.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>` : ''}
        <p class="muted small">Les conditions de Google réservent l'API aux adultes et demandent, en Europe, d'activer la facturation quand une application est mise à disposition d'autres personnes. Pour un usage familial, l'activer (dans AI Studio › Billing) coûte en général quelques centimes à quelques euros par mois.</p>
      </section>

      ${kid ? '' : `<section class="panel"><h3>Ce que ${persona().name} sait de toi</h3>
        ${mem.length ? `<ul class="memory">${mem.map((m, i) => `<li>${esc(m)}<button class="mini del" data-act="mem-del" data-i="${i}">✕</button></li>`).join('')}</ul>` : `<p class="muted">Rien pour l'instant.</p>`}</section>`}

      <section class="panel">
        <h3>Données</h3>
        <p class="muted small">Tout est enregistré sur ce téléphone, dans Chrome. ${S.stats.lessons} leçons · ${S.stats.sentences} phrases dites · ${S.stats.minutes} min de conversation.</p>
        <p class="small">${persisted ? '🔒 Données protégées : Chrome ne les effacera pas de lui-même.' : persisted === false ? 'ℹ️ Chrome n\'a pas encore accordé la protection des données (il l\'accorde en général une fois l\'app installée et utilisée régulièrement). Pense aux sauvegardes.' : ''}</p>
        <p class="small">💾 ${S.settings.lastBackup ? 'Dernière sauvegarde : ' + new Date(S.settings.lastBackup).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aucune sauvegarde pour l\'instant.'}</p>
        <div class="row"><button class="btn primary small" data-act="export-share">📤 Sauvegarder et envoyer</button><button class="btn small" data-act="export">⬇️ Télécharger</button><label class="btn small">⬆️ Restaurer<input type="file" accept="application/json,.json" data-change="import" hidden></label></div>
        <p class="muted small">La sauvegarde contient tous les profils (progression, carnet, autocollants, traductions, conversation écrite). Envoie-la-toi par mail ou mets-la sur Google Drive. La clé Gemini n'y est pas, par sécurité : il faudra la recoller après une restauration. Attention : effacer les « cookies et données des sites » de Chrome efface aussi l'app.</p>
        <div class="row"><button class="btn small" data-act="switch-profile">👨‍👩‍👧 Changer de profil</button><button class="btn danger small" data-act="del-profile">Supprimer ce profil</button></div>
      </section>
    </main>${nav()}`;
  },
  after: () => fillVoices(),
};
function fillVoices() {
  const sel = document.getElementById('voice-sel');
  if (!sel) return;
  const list = sp.getVoices(persona().lang);
  const cur = sp.pickVoice(persona().lang, prof().voiceURI);
  sel.innerHTML = list.length ? list.map(v => `<option value="${esc(v.voiceURI)}" ${cur && v.voiceURI === cur.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option>Voix par défaut du téléphone</option>';
}
window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if (S.screen === 'settings') fillVoices(); });

CHANGE['p-name'] = el => { prof().name = el.value.trim() || prof().name; save(); };
CHANGE['p-age'] = el => { prof().age = +el.value; save(); };
CHANGE['p-level'] = el => { prof().level = el.value; prof().rate = 0; save(); render(); };
CHANGE['p-voice'] = el => { prof().voiceURI = el.value; save(); };
CHANGE['ai-voice'] = el => { S.settings.aiVoice = el.checked; save(); render(); };
CHANGE['p-aivoice'] = el => { prof().aiVoice = el.value; save(); toast('Voix choisie. Touche « 🔊 Tester » pour l\'écouter.'); };
CHANGE['p-subs'] = el => { prof().subtitles = el.checked; save(); };
CHANGE.model = el => { S.settings.model = el.value; save(); };
INPUT['p-rate'] = el => { prof().rate = +el.value; save(); const v = document.getElementById('rate-v'); if (v) v.textContent = (+el.value).toFixed(2); };
ACT['p-av'] = b => { prof().avatar = b.dataset.a; save(); render(); };
ACT['p-persona'] = b => { prof().persona = b.dataset.id; prof().voiceURI = ''; save(); render(); };
ACT['test-voice'] = () => say(isKid() ? `¡Hola ${prof().name}! ¿Jugamos?` : `¡Hola ${prof().name}! Soy ${persona().name}. ¿Qué tal estás hoy?`);
ACT.speed = b => { S.settings.speed = b.dataset.v; if (S.settings.models?.length) { S.settings.models = ai.rankModels(S.settings.models, S.settings.speed); S.settings.model = S.settings.models[0]; } save(); render(); };
ACT['save-key'] = async () => {
  const k = document.getElementById('key-in').value.trim();
  if (!k) { toast('Colle ta clé dans le champ.'); return; }
  S.settings.apiKey = k; save();
  await testKey(k);
  render();
};
ACT['mem-del'] = b => { memOf().splice(+b.dataset.i, 1); save(); render(); };
ACT['del-profile'] = () => {
  if (!confirm(`Supprimer le profil de ${prof().name} et toute sa progression ? C'est définitif.`)) return;
  deleteProfile(prof().id);
  go(S.profiles.length ? 'profiles' : 'newprofile');
  if (!S.profiles.length) ACT['new-profile']();
};
// ---------------------------------------------------------------- sauvegarde
const PER_KEYS = ['carnet', 'memory', 'stats', 'progress', 'stickers', 'translations', 'write'];
function backupData() {
  const data = { app: 'hablemos', version: 3, date: new Date().toISOString(), profiles: S.profiles, per: {},
    settings: { speed: S.settings.speed, aiVoice: S.settings.aiVoice } };
  save(); // écrit d'abord les dernières données du profil ouvert
  S.profiles.forEach(p => { data.per[p.id] = {}; PER_KEYS.forEach(k => (data.per[p.id][k] = store.get('p:' + p.id + ':' + k, null))); });
  return data;
}
function backupFile() {
  const blob = new Blob([JSON.stringify(backupData())], { type: 'application/json' });
  return new File([blob], `hablemos-sauvegarde-${todayStr()}.json`, { type: 'application/json' });
}
function markBackup() { S.settings.lastBackup = Date.now(); S.settings.backupSnooze = 0; save(); }
ACT.export = () => {
  const f = backupFile();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  markBackup();
  toast('💾 Sauvegarde enregistrée dans tes téléchargements.', 4000);
  if (S.screen === 'home' || S.screen === 'settings') render();
};
ACT['export-share'] = async () => {
  const f = backupFile();
  try {
    if (!navigator.canShare?.({ files: [f] })) throw new Error('no-share');
    await navigator.share({ files: [f], title: 'Sauvegarde ¡Hablemos!', text: 'Sauvegarde de la progression ¡Hablemos!' });
    markBackup();
    toast('💾 Sauvegarde envoyée.');
    render();
  } catch (e) {
    if (e?.name === 'AbortError') return;
    ACT.export();
  }
};
ACT['backup-later'] = () => { S.settings.backupSnooze = Date.now(); save(); render(); };
CHANGE.import = async el => {
  const f = el.files?.[0];
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'hablemos' || ![2, 3].includes(d.version) || !Array.isArray(d.profiles)) throw new Error();
    if (!confirm(`Restaurer la sauvegarde du ${new Date(d.date).toLocaleDateString('fr-FR')} ? Elle remplacera les profils et la progression actuels de ce téléphone.`)) { el.value = ''; return; }
    S.pid = null; // pour que l'ancien profil ouvert n'écrase pas les données restaurées
    S.profiles = d.profiles;
    Object.entries(d.per || {}).forEach(([id, v]) => Object.entries(v).forEach(([k, val]) => val != null && store.set('p:' + id + ':' + k, val)));
    if (d.settings) Object.assign(S.settings, d.settings);
    S.settings.lastBackup = Date.now();
    save();
    store.set('current', null);
    toast('✅ Sauvegarde restaurée' + (S.settings.apiKey ? '' : ' : pense à recoller la clé Gemini dans les réglages.'), 5000);
    go('profiles');
  } catch { toast('Fichier de sauvegarde invalide.'); }
};

// Rappel hebdomadaire : seulement s'il y a quelque chose à perdre.
export function backupDue() {
  const total = S.profiles.reduce((n, p) => n + ((store.get('p:' + p.id + ':stats', null)?.xp) || 0), 0) + (S.stats?.xp || 0);
  if (total < 30) return false;
  const last = S.settings.lastBackup || 0, snooze = S.settings.backupSnooze || 0;
  return Date.now() - last > 7 * 86400000 && Date.now() - snooze > 3 * 86400000;
}
function backupCard() {
  if (!backupDue()) return '';
  const last = S.settings.lastBackup;
  return `<section class="backup-card"><span>💾</span><div><b>Pense à sauvegarder ta progression</b>
    <small>${last ? `Dernière sauvegarde le ${new Date(last).toLocaleDateString('fr-FR')}.` : 'Aucune sauvegarde pour l\'instant.'} Si les données de Chrome sont effacées, tu pourras tout récupérer.</small>
    <div class="row"><button class="btn primary small" data-act="export-share">Sauvegarder</button><button class="btn ghost small" data-act="backup-later">Plus tard</button></div></div></section>`;
}

// Demande à Chrome de ne jamais effacer de lui-même les données de l'app (manque de place…).
let persisted = null;
async function protectStorage() {
  try {
    if (!navigator.storage?.persist) return;
    persisted = await navigator.storage.persisted();
    if (!persisted) persisted = await navigator.storage.persist();
  } catch {}
}

// ---------------------------------------------------------------- démarrage
bindEvents();
protectStorage();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

if (!S.profiles.length) ACT['new-profile']();
else if (S.profiles.length > 1 || !S.profiles.some(p => p.id === S.pid)) go('profiles');
else { loadProfile(S.pid); go('home'); }
