import { PERSONAS, LEVELS, SCENARIOS, VERBS, VERB_FR, normalize, compareSentences } from './data.js';
import { conjugate, verbInfo, TENSES, PERSONS } from './conjugation.js';
import * as sp from './speech.js';
import * as ai from './ai.js';

// ---------------------------------------------------------------- utilitaires
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('hablemos:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hablemos:' + k, JSON.stringify(v)); } catch {} },
};
function todayStr(d = new Date()) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function addDays(str, n) { const d = new Date(str + 'T12:00:00'); d.setDate(d.getDate() + n); return todayStr(d); }

let profile = store.get('profile', null);
let carnet = store.get('carnet', []);
let memory = store.get('memory', {});
let stats = store.get('stats', { xp: 0, sentences: 0, minutes: 0, days: {} });
const DAILY_GOAL = 15;
const INTERVALS = [0, 1, 3, 7, 16, 35];

const save = () => { store.set('profile', profile); store.set('carnet', carnet); store.set('memory', memory); store.set('stats', stats); };
const persona = () => PERSONAS[profile?.persona] || PERSONAS.lucia;
const level = () => LEVELS.find(l => l.id === profile?.level) || LEVELS[1];
const memOf = () => (memory[persona().id] ||= []);
const rate = () => (profile?.rate || level().rate);

function bump({ sentences = 0, xp = 0 } = {}) {
  const t = todayStr();
  stats.days[t] ||= 0;
  stats.days[t] += sentences;
  stats.sentences += sentences;
  stats.xp += xp;
  stats.active ||= {};
  stats.active[t] = true;
  save();
}
function streak() {
  const act = stats.active || {};
  let d = todayStr(), n = 0;
  if (!act[d]) d = addDays(d, -1);
  while (act[d]) { n++; d = addDays(d, -1); }
  return n;
}
function lvlInfo() {
  const lvl = Math.floor(Math.sqrt(stats.xp / 25)) + 1;
  const from = 25 * (lvl - 1) ** 2, to = 25 * lvl ** 2;
  return { lvl, pct: Math.round(((stats.xp - from) / (to - from)) * 100) };
}

function toast(msg, ms = 3200) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

function addCarnet(item) {
  const key = normalize(item.es);
  if (!key || carnet.some(c => normalize(c.es) === key)) return false;
  carnet.unshift({ id: uid(), box: 0, due: todayStr(), added: todayStr(), note: '', ...item });
  save();
  return true;
}
function addMemory(fact) {
  const m = memOf();
  const k = normalize(fact);
  if (!k || m.some(x => normalize(x) === k)) return;
  m.push(fact);
  if (m.length > 40) m.shift();
  save();
}
const dueItems = () => carnet.filter(c => c.due <= todayStr());

function say(text, opts = {}) { sp.unlock(); return sp.speak(text, { lang: persona().lang, rate: rate(), voiceURI: profile?.voiceURI, ...opts }); }

// ---------------------------------------------------------------- navigation
let screen = profile ? 'home' : 'onboarding';
let chat = null, review = null;
let ob = { step: 0, name: '', level: 'a2', persona: 'lucia', key: '' };
let carnetTab = 'tout', carnetSearch = '';
let conj = { verb: 'hablar', tense: 'presente', tab: 'explorer', tenses: ['presente', 'indefinido', 'perfecto'], ch: null };

function go(s) {
  if (screen === 'chat' && s !== 'chat') endChat(false);
  screen = s;
  render();
  window.scrollTo(0, 0);
}

function nav() {
  const due = dueItems().length;
  const items = [['home', '🏠', 'Accueil'], ['carnet', '📒', 'Carnet'], ['conj', '🔤', 'Conjugaison'], ['settings', '⚙️', 'Réglages']];
  return `<nav class="nav">${items.map(([id, ic, label]) => `
    <button data-act="go" data-to="${id}" class="${screen === id || (screen === 'review' && id === 'carnet') ? 'on' : ''}">
      <span class="ic">${ic}${id === 'carnet' && due ? `<i class="badge">${due > 99 ? '99+' : due}</i>` : ''}</span><span>${label}</span>
    </button>`).join('')}</nav>`;
}

function render() {
  document.body.dataset.screen = screen;
  const p = persona();
  document.documentElement.style.setProperty('--persona', p.color);
  switch (screen) {
    case 'onboarding': app.innerHTML = renderOnboarding(); break;
    case 'home': app.innerHTML = renderHome() + nav(); break;
    case 'chat': app.innerHTML = renderChat(); afterChatRender(); break;
    case 'carnet': app.innerHTML = renderCarnet() + nav(); break;
    case 'review': app.innerHTML = renderReview() + nav(); break;
    case 'conj': app.innerHTML = renderConj() + nav(); break;
    case 'settings': app.innerHTML = renderSettings() + nav(); fillVoices(); break;
  }
}

// ---------------------------------------------------------------- accueil / onboarding
function avatar(p, size = '') { return `<div class="avatar ${size}" style="--c:${p.color}"><span>${p.emoji}</span></div>`; }

function renderOnboarding() {
  const s = ob.step;
  const dots = `<div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i === s ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (s === 0) body = `
    <div class="hero"><div class="logo">¡Hablemos!</div><p>Apprends l'espagnol en parlant, tout simplement, avec quelqu'un qui a toujours le temps.</p></div>
    ${!sp.sttSupported ? `<div class="warn">⚠️ Ce navigateur ne gère pas la reconnaissance vocale. Utilise <b>Chrome</b> (Android) ou <b>Safari</b> (iPhone) pour parler à voix haute.</div>` : ''}
    <label class="field"><span>Comment t'appelles-tu ?</span><input id="ob-name" value="${esc(ob.name)}" placeholder="Ton prénom" autocomplete="given-name"></label>
    <button class="btn primary big" data-act="ob-next">Commencer</button>`;
  if (s === 1) body = `
    <h2>Quel est ton niveau ?</h2>
    <div class="choices">${LEVELS.map(l => `
      <button class="choice ${ob.level === l.id ? 'on' : ''}" data-act="ob-level" data-id="${l.id}"><b>${l.label}</b><small>${l.cefr}</small></button>`).join('')}</div>
    <p class="muted">Ton interlocuteur s'adaptera à toi et augmentera la difficulté petit à petit.</p>
    <button class="btn primary big" data-act="ob-next">Continuer</button>`;
  if (s === 2) body = `
    <h2>Avec qui veux-tu parler ?</h2>
    <div class="personas">${Object.values(PERSONAS).map(p => `
      <button class="persona ${ob.persona === p.id ? 'on' : ''}" data-act="ob-persona" data-id="${p.id}" style="--c:${p.color}">
        ${avatar(p)}<div><b>${p.name}, ${p.age} ans</b><small>${p.city} · ${p.country}</small><p>${esc(p.bio)}</p></div>
      </button>`).join('')}</div>
    <button class="btn primary big" data-act="ob-next">Continuer</button>`;
  if (s === 3) body = `
    <h2>Dernière étape : la clé gratuite</h2>
    <p>Pour que ${PERSONAS[ob.persona].name} puisse te répondre, l'application utilise l'intelligence artificielle Gemini de Google, <b>gratuitement</b>. Il faut une clé (une seule fois, 2 minutes) :</p>
    ${keyGuide()}
    <label class="field"><span>Colle ta clé ici</span><input id="ob-key" value="${esc(ob.key)}" placeholder="AIza…" autocomplete="off" spellcheck="false"></label>
    <button class="btn primary big" data-act="ob-finish">C'est parti ! 🎉</button>
    <button class="btn ghost" data-act="ob-skip">Plus tard (conjugaison et carnet seulement)</button>`;
  return `<main class="onboarding">${dots}${body}${s > 0 ? `<button class="back-link" data-act="ob-back">← Retour</button>` : ''}</main>`;
}

function keyGuide() {
  return `<ol class="guide">
    <li>Ouvre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> et connecte-toi avec un compte Google.</li>
    <li>Appuie sur <b>« Create API key »</b> (Créer une clé API).</li>
    <li>Copie la clé (elle commence par <code>AIza</code>) et colle-la ci-dessous.</li>
  </ol>
  <p class="muted small">Pas de carte bancaire nécessaire. La clé reste uniquement sur ce téléphone. Avec l'offre gratuite, Google peut utiliser les échanges pour améliorer ses services : évite d'y raconter des informations sensibles.</p>`;
}

async function finishOnboarding(withKey) {
  const key = withKey ? (document.getElementById('ob-key')?.value || '').trim() : '';
  profile = { name: ob.name || 'toi', level: ob.level, persona: ob.persona, apiKey: key, model: '', models: [], subtitles: ob.level === 'a1', voiceURI: '', rate: 0 };
  save();
  if (key) {
    const ok = await testKey(key, true);
    if (!ok) { screen = 'settings'; render(); return; }
  }
  screen = 'home';
  render();
}

async function testKey(key, silent) {
  try {
    toast('Vérification de la clé…');
    const names = await ai.listModels(key);
    const ranked = ai.rankModels(names);
    profile.models = ranked;
    if (!profile.model || !ranked.includes(profile.model)) profile.model = ranked[0] || ai.FALLBACK_MODELS[0];
    save();
    toast('✅ Clé valide ! Tout est prêt.');
    return true;
  } catch (e) {
    toast('❌ ' + e.message, 5000);
    return false;
  }
}

function renderHome() {
  const p = persona();
  const today = stats.days[todayStr()] || 0;
  const pct = Math.min(100, Math.round((today / DAILY_GOAL) * 100));
  const { lvl, pct: lp } = lvlInfo();
  const due = dueItems().length;
  const st = streak();
  return `<main class="home">
    <header class="home-head">
      <div><h1>¡Hola, ${esc(profile.name)}!</h1><p class="muted">${greetingLine()}</p></div>
      <div class="chips"><span class="chip" title="Jours d'affilée">🔥 ${st}</span><span class="chip" title="Niveau">⭐ ${lvl}</span></div>
    </header>

    <section class="call-card" style="--c:${p.color}">
      ${avatar(p, 'xl')}
      <div class="call-info"><b>${p.name}</b><small>${p.city} · en ligne</small></div>
      <button class="btn call" data-act="start" data-sc="libre" data-call="1">📞 Appeler ${p.name}</button>
      <p class="call-sub">Une vraie conversation à voix haute, mains libres. Bloquée ? Appuie sur « 🇫🇷 Aide » et dis-le en français.</p>
    </section>

    <section class="goal">
      <div class="goal-top"><b>Objectif du jour</b><span>${today} / ${DAILY_GOAL} phrases en espagnol</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="goal-top small muted"><span>Niveau ${lvl}</span><span>${stats.xp} XP</span></div>
      <div class="bar thin"><i style="width:${lp}%"></i></div>
    </section>

    ${due ? `<button class="review-cta" data-act="start-review"><span>📒</span><div><b>${due} expression${due > 1 ? 's' : ''} à revoir</b><small>2 minutes pour ancrer ce que tu as appris</small></div><span>›</span></button>` : ''}

    <h2 class="section">Mises en situation</h2>
    <div class="scenarios">${SCENARIOS.filter(s => s.id !== 'libre').map(s => `
      <button class="scenario" data-act="start" data-sc="${s.id}"><span class="em">${s.emoji}</span><b>${s.title}</b><small>${s.desc}</small></button>`).join('')}
    </div>
  </main>`;
}
function greetingLine() {
  const h = new Date().getHours();
  const p = persona().name;
  if (h < 12) return `Buenos días ☀️ ${p} a hâte de te parler.`;
  if (h < 20) return `Buenas tardes 🌤️ Un petit moment d'espagnol ?`;
  return `Buenas noches 🌙 Une petite conversation avant de dormir ?`;
}

// ---------------------------------------------------------------- conversation
function modelList() {
  return [...new Set([profile.model, ...(profile.models || []), ...ai.FALLBACK_MODELS].filter(Boolean))];
}

function startChat(scId, call) {
  if (!profile.apiKey) { toast("Ajoute d'abord ta clé gratuite dans les réglages 🙂", 4000); screen = 'settings'; render(); return; }
  sp.unlock();
  const sc = SCENARIOS.find(s => s.id === scId) || SCENARIOS[0];
  chat = {
    sc, messages: [], history: [], status: 'idle', pendingRepeat: null, handsFree: !!call,
    showFr: !!profile.subtitles, started: Date.now(), noSpeech: 0, token: 0, typing: false, typeLang: 'es',
  };
  screen = 'chat';
  render();
  aiTurn(`[START OF CONVERSATION — today is ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}. Greet ${profile.name} naturally and open the scenario with a question. If you already know things about her, you may refer to one.]`);
}

function endChat(rerender = true) {
  if (!chat) return;
  sp.abortListening();
  sp.cancelSpeech();
  stats.minutes += Math.round((Date.now() - chat.started) / 60000);
  save();
  chat = null;
  if (rerender) { screen = 'home'; render(); }
}

const STATUS = {
  idle: () => chat?.handsFree ? 'En pause · appuie sur le micro pour reprendre' : 'Appuie sur le micro et parle',
  listening: () => chat?.listenLang === 'fr' ? 'Je t\'écoute… (en français)' : 'Je t\'écoute… parle en espagnol',
  thinking: () => `${persona().name} réfléchit…`,
  speaking: () => `${persona().name} parle…`,
};

function renderChat() {
  const p = persona();
  return `<main class="chat ${chat.handsFree ? 'call' : ''}">
    <header class="chat-head">
      <button class="icon" data-act="end-chat" aria-label="Retour">←</button>
      <div class="who">${avatar(p, 'sm')}<div><b>${p.name}</b><small>${chat.sc.emoji} ${esc(chat.sc.title)}</small></div></div>
      <button class="icon toggle ${chat.showFr ? 'on' : ''}" data-act="toggle-fr" title="Sous-titres en français">FR</button>
      <button class="icon toggle ${chat.handsFree ? 'on' : ''}" data-act="toggle-call" title="Mode appel mains libres">📞</button>
    </header>
    <div class="stage" id="stage">${avatar(p, 'xl')}<div class="stage-status" id="stage-status"></div></div>
    <div class="messages" id="messages"></div>
    <div class="composer" id="composer"></div>
  </main>`;
}

function afterChatRender() { renderMessages(); renderComposer(); }

function wordsHTML(words) {
  return words.map(x => `<span class="${x.ok ? 'ok' : 'ko'}">${esc(x.w)}</span>`).join(' ');
}

function msgHTML(m) {
  if (m.role === 'sys') return `<div class="msg sys"><p>⚠️ ${esc(m.text)}</p>
    ${m.retry ? `<button class="btn small" data-act="retry" data-id="${m.id}">Réessayer</button>` : ''}
    ${m.kind === 'key' ? `<button class="btn small" data-act="go" data-to="settings">Réglages</button>` : ''}</div>`;
  if (m.role === 'user') {
    let extra = '';
    if (m.score) {
      const good = m.score.pct >= 80;
      extra += `<div class="card score ${good ? 'good' : ''}">
        <div class="card-h">🎯 Répétition : <b>${m.score.pct}%</b> ${good ? '¡Muy bien!' : ''}</div>
        <div class="target">${wordsHTML(m.score.words)} <button class="mini" data-act="say" data-text="${esc(m.score.target)}">🔊</button></div>
        ${m.score.hints.map(h => `<p class="hint-p"><b>${esc(h.word)}</b> : ${esc(h.text)}</p>`).join('')}
      </div>`;
    }
    if (m.correction) {
      extra += `<div class="card correction">
        <div class="card-h">✏️ Plus juste : <button class="mini" data-act="say" data-text="${esc(m.correction.corrected)}">🔊</button></div>
        <p class="corrected">${esc(m.correction.corrected)}</p>
        <p class="expl">${m.correction.category ? `<span class="tag">${esc(m.correction.category)}</span> ` : ''}${esc(m.correction.explanation)}</p>
      </div>`;
    }
    return `<div class="msg user"><div class="bubble">${m.lang === 'fr' ? '<span class="flag">🇫🇷</span> ' : ''}${esc(m.text)}</div>${extra}</div>`;
  }
  const showFr = m.showFr ?? chat.showFr;
  return `<div class="msg ai">
    <div class="bubble">
      <p class="es">${esc(m.text)}</p>
      ${m.fr ? `<p class="fr ${showFr ? '' : 'hidden'}">${esc(m.fr)}</p>` : ''}
      <div class="actions">
        <button data-act="say-msg" data-id="${m.id}" title="Réécouter">🔊</button>
        <button data-act="say-msg" data-id="${m.id}" data-slow="1" title="Lentement">🐢</button>
        ${m.fr ? `<button data-act="msg-fr" data-id="${m.id}" title="Traduction">FR</button>` : ''}
        <button data-act="star" data-id="${m.id}" title="Garder dans le carnet">${m.starred ? '★' : '☆'}</button>
      </div>
    </div>
    ${m.tip ? `<div class="card tip"><div class="card-h">💡 ${esc(m.tip.kind || 'Astuce')}</div><p>${esc(m.tip.text)}</p></div>` : ''}
    ${m.vocab?.length ? `<div class="vocab">${m.vocab.map(v => `<button class="vchip" data-act="say" data-text="${esc(v.es)}"><b>${esc(v.es)}</b> · ${esc(v.fr)}</button>`).join('')}<span class="muted small">+ carnet</span></div>` : ''}
  </div>`;
}

function renderMessages() {
  const el = document.getElementById('messages');
  if (!el || !chat) return;
  let html = chat.messages.map(msgHTML).join('');
  if (chat.status === 'thinking') html += `<div class="msg ai"><div class="bubble typing"><i></i><i></i><i></i></div></div>`;
  el.innerHTML = html;
  requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
}

function renderComposer() {
  const el = document.getElementById('composer');
  if (!el || !chat) return;
  const st = chat.status;
  const rep = chat.pendingRepeat;
  el.innerHTML = `
    ${rep ? `<div class="repeat"><span>🎯 À toi de le dire :</span><b>${esc(rep)}</b><button class="mini" data-act="say" data-text="${esc(rep)}">🔊</button><button class="mini" data-act="say" data-text="${esc(rep)}" data-slow="1">🐢</button></div>` : ''}
    <div class="interim" id="interim"></div>
    ${chat.typing ? `<form class="typeform" data-form="type">
        <button type="button" class="lang-tg" data-act="type-lang">${chat.typeLang === 'es' ? '🇪🇸' : '🇫🇷'}</button>
        <input id="type-in" placeholder="${chat.typeLang === 'es' ? 'Escribe en español…' : 'Écris en français…'}" autocomplete="off">
        <button class="btn primary small" type="submit">➤</button>
      </form>` : ''}
    <div class="ctrl">
      <button class="round" data-act="toggle-type" title="Clavier">${chat.typing ? '✕' : '⌨️'}</button>
      <button class="mic ${st}" data-act="mic" aria-label="Parler">${st === 'listening' && chat.listenLang !== 'fr' ? '■' : '🎙️'}</button>
      <button class="round fr ${st === 'listening' && chat.listenLang === 'fr' ? 'on' : ''}" data-act="mic-fr" title="Dire en français">🇫🇷<small>Aide</small></button>
    </div>
    <p class="status">${STATUS[st]()}</p>`;
  const ss = document.getElementById('stage-status');
  if (ss) ss.textContent = STATUS[st]();
  const stage = document.getElementById('stage');
  if (stage) stage.dataset.state = st;
  if (chat.typing) document.getElementById('type-in')?.focus();
}

function setStatus(s) {
  if (!chat) return;
  chat.status = s;
  renderComposer();
  if (s === 'thinking' || document.querySelector('.bubble.typing')) renderMessages();
}

function showInterim(t) { const el = document.getElementById('interim'); if (el) el.textContent = t ? '« ' + t + ' »' : ''; }

function trimHistory(h) {
  let out = h.slice(-30);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  if (h[0] && out[0] !== h[0]) out = [h[0], ...out.filter(x => x !== h[0])];
  return out;
}

async function aiTurn(content) {
  const my = chat;
  if (!my) return;
  my.history.push({ role: 'user', parts: [{ text: content }] });
  setStatus('thinking');
  try {
    const system = ai.buildSystemPrompt({ persona: persona(), level: level(), name: profile.name, scenario: my.sc, memory: memOf() });
    const { data, model } = await ai.converse({ key: profile.apiKey, models: modelList(), system, history: trimHistory(my.history) });
    if (chat !== my) return;
    if (model !== profile.model) { profile.model = model; save(); }
    my.history.push({ role: 'model', parts: [{ text: JSON.stringify(data) }] });
    await handleReply(data, my);
  } catch (e) {
    if (chat !== my) return;
    my.history.pop();
    my.messages.push({ id: uid(), role: 'sys', text: e.message || String(e), retry: content, kind: e.kind });
    setStatus('idle');
    renderMessages();
  }
}

async function handleReply(d, my) {
  const lastUser = [...my.messages].reverse().find(m => m.role === 'user');
  const c = d.correction;
  if (c && c.corrected && lastUser && !lastUser.correction && normalize(c.corrected) !== normalize(c.original || lastUser.text)) {
    lastUser.correction = c;
    addCarnet({ type: 'correction', es: c.corrected, fr: c.original || lastUser.text, note: c.explanation });
  }
  const vocab = (d.vocab || []).filter(v => v && v.es && v.fr).slice(0, 3);
  vocab.forEach(v => addCarnet({ type: 'mot', es: v.es, fr: v.fr }));
  (d.memory || []).forEach(addMemory);
  const repeat = (d.repeat || '').trim();
  my.pendingRepeat = repeat || null;
  if (repeat && lastUser?.lang === 'fr') addCarnet({ type: 'phrase', es: repeat, fr: lastUser.text });

  const msg = { id: uid(), role: 'ai', text: String(d.reply || '').trim(), fr: d.reply_fr || '', tip: d.tip?.text ? d.tip : null, vocab };
  my.messages.push(msg);
  my.status = 'speaking';
  renderMessages();
  renderComposer();
  const tok = ++my.token;
  await say(msg.text);
  if (chat !== my || tok !== my.token) return;
  setStatus('idle');
  if (my.handsFree && !document.hidden) listenNow('es');
}

async function listenNow(lang) {
  const my = chat;
  if (!my) return;
  if (!sp.sttSupported) {
    toast("La reconnaissance vocale n'est pas disponible ici. Utilise le clavier ⌨️, ou Chrome / Safari.", 5000);
    my.typing = true; my.typeLang = lang; renderComposer(); return;
  }
  sp.cancelSpeech();
  const tok = ++my.token;
  my.listenLang = lang;
  setStatus('listening');
  showInterim('');
  let text = '';
  try {
    text = await sp.listen(lang === 'fr' ? 'fr-FR' : persona().lang, { onInterim: showInterim });
  } catch (e) {
    if (chat !== my || tok !== my.token) return;
    setStatus('idle');
    if (/not-allowed|service-not-allowed/.test(e.code)) toast("Autorise l'accès au micro pour ce site (réglages du navigateur).", 5000);
    else if (e.code === 'network') toast('Reconnaissance vocale : pas de connexion internet.');
    else if (e.code !== 'aborted') toast('Micro : ' + (e.code || e.message));
    return;
  }
  if (chat !== my || tok !== my.token) return;
  showInterim('');
  setStatus('idle');
  if (!text) {
    my.noSpeech++;
    if (my.handsFree && my.noSpeech < 3) return listenNow('es');
    if (my.handsFree) toast('Je fais une pause. Appuie sur le micro quand tu veux 🙂');
    return;
  }
  my.noSpeech = 0;
  userSays(text, lang);
}

function userSays(text, lang) {
  const my = chat;
  if (!my || !text.trim()) return;
  text = text.trim();
  const msg = { id: uid(), role: 'user', text, lang };
  let content = lang === 'fr' ? `[FR] ${text}` : text;
  if (lang === 'es') {
    bump({ sentences: 1, xp: 2 });
    if (my.pendingRepeat) {
      const r = compareSentences(my.pendingRepeat, text);
      msg.score = { ...r, target: my.pendingRepeat };
      if (r.pct >= 80) bump({ xp: 5 });
      content = `[She was trying to repeat: "${my.pendingRepeat}" — speech recognition accuracy ${r.pct}%] ${text}`;
      my.pendingRepeat = null;
    }
  }
  my.messages.push(msg);
  renderMessages();
  aiTurn(content);
}

// ---------------------------------------------------------------- carnet & révision
const TYPE_LABEL = { mot: 'Mot', phrase: 'Phrase', correction: 'Correction' };

function renderCarnet() {
  const q = normalize(carnetSearch);
  const list = carnet.filter(c => (carnetTab === 'tout' || c.type === carnetTab) && (!q || normalize(c.es + ' ' + c.fr).includes(q)));
  const due = dueItems().length;
  const tabs = [['tout', 'Tout'], ['mot', 'Mots'], ['phrase', 'Phrases'], ['correction', 'Corrections']];
  return `<main class="carnet">
    <h1>Mon carnet</h1>
    <p class="muted">Tout ce que tu apprends en parlant arrive ici automatiquement : ${carnet.length} élément${carnet.length > 1 ? 's' : ''}.</p>
    <button class="btn primary big" data-act="start-review" ${due ? '' : 'disabled'}>${due ? `🧠 Réviser (${Math.min(due, 15)} à revoir)` : '✅ Rien à revoir aujourd\'hui'}</button>
    <div class="tabs">${tabs.map(([id, l]) => `<button class="${carnetTab === id ? 'on' : ''}" data-act="carnet-tab" data-id="${id}">${l}</button>`).join('')}</div>
    <input class="search" data-change="carnet-search" value="${esc(carnetSearch)}" placeholder="🔎 Rechercher…">
    ${list.length ? `<ul class="items">${list.slice(0, 300).map(c => `
      <li class="item">
        <div class="item-main">
          <div class="item-es"><b>${esc(c.es)}</b><button class="mini" data-act="say" data-text="${esc(c.es)}">🔊</button></div>
          <div class="item-fr">${c.type === 'correction' ? `<s>${esc(c.fr)}</s>` : esc(c.fr)}</div>
          ${c.note ? `<div class="item-note">${esc(c.note)}</div>` : ''}
        </div>
        <div class="item-side"><span class="tag">${TYPE_LABEL[c.type] || ''}</span><span class="boxes">${[1, 2, 3, 4, 5].map(i => `<i class="${c.box >= i ? 'on' : ''}"></i>`).join('')}</span>
        <button class="mini del" data-act="carnet-del" data-id="${c.id}" title="Supprimer">✕</button></div>
      </li>`).join('')}</ul>` : `<div class="empty">📭<p>${carnet.length ? 'Rien ne correspond.' : `Ton carnet est vide pour l'instant. Discute avec ${persona().name} : les nouveaux mots, tes corrections et les phrases que tu demandes s'ajouteront tout seuls.`}</p></div>`}
  </main>`;
}

function startReview() {
  const q = shuffle(dueItems()).slice(0, 15);
  if (!q.length) { toast('Rien à revoir pour le moment 🎉'); return; }
  review = { queue: q, i: 0, state: 'ask', result: null, good: 0, total: q.length, retried: new Set() };
  screen = 'review';
  render();
}

function renderReview() {
  const r = review;
  if (!r) return '';
  if (r.i >= r.queue.length) {
    return `<main class="review"><div class="done">
      <div class="big-emoji">${r.good / r.total >= 0.7 ? '🎉' : '💪'}</div>
      <h1>Révision terminée !</h1><p>${r.good} bonne${r.good > 1 ? 's' : ''} réponse${r.good > 1 ? 's' : ''} sur ${r.total}.</p>
      <button class="btn primary big" data-act="go" data-to="home">Retour à l'accueil</button>
      <button class="btn ghost" data-act="go" data-to="carnet">Voir le carnet</button></div></main>`;
  }
  const c = r.queue[r.i];
  const head = `<div class="rev-top"><button class="icon" data-act="go" data-to="carnet">✕</button><div class="bar"><i style="width:${Math.round((r.i / r.queue.length) * 100)}%"></i></div><span>${r.i + 1}/${r.queue.length}</span></div>`;
  const prompt = c.type === 'correction'
    ? `<p class="rev-label">Dis cette phrase correctement :</p><p class="rev-prompt"><s>${esc(c.fr)}</s></p>`
    : `<p class="rev-label">Comment dit-on en espagnol ?</p><p class="rev-prompt">${esc(c.fr)}</p>`;
  if (r.state === 'ask') {
    return `<main class="review">${head}<div class="rev-card">${prompt}</div>
      <div class="interim" id="interim"></div>
      <div class="rev-actions">
        <button class="mic ${r.listening ? 'listening' : ''}" data-act="rev-mic">${r.listening ? '■' : '🎙️'}</button>
        <form class="typeform" data-form="rev-type"><input id="rev-in" placeholder="…ou écris ta réponse" autocomplete="off"><button class="btn small" type="submit">OK</button></form>
        <button class="btn ghost" data-act="rev-skip">Je ne sais pas</button>
      </div></main>`;
  }
  const res = r.result;
  return `<main class="review">${head}<div class="rev-card">${prompt}
      <div class="rev-answer ${res.good ? 'good' : 'bad'}">
        <div class="verdict">${res.good ? '✅ ¡Perfecto!' : res.said ? '🟠 Presque…' : '📖 La réponse'}</div>
        <p class="answer">${res.said ? wordsHTML(res.words) : esc(c.es)} <button class="mini" data-act="say" data-text="${esc(c.es)}">🔊</button></p>
        ${res.said ? `<p class="muted small">Entendu : « ${esc(res.said)} »</p>` : ''}
        ${c.note ? `<p class="expl">${esc(c.note)}</p>` : ''}
        ${(res.hints || []).map(h => `<p class="hint-p"><b>${esc(h.word)}</b> : ${esc(h.text)}</p>`).join('')}
      </div></div>
      <div class="rev-actions">
        <button class="btn primary big" data-act="rev-next">Suivant</button>
        ${!res.good && res.said ? `<button class="btn ghost" data-act="rev-override">En fait, j'avais bon</button>` : ''}
      </div></main>`;
}

function reviewAnswer(said) {
  const r = review, c = r.queue[r.i];
  const cmp = said ? compareSentences(c.es, said) : { pct: 0, words: [], hints: [] };
  const good = !!said && cmp.pct >= 80;
  r.result = { good, said, words: cmp.words, hints: cmp.pct >= 40 ? cmp.hints : [] };
  r.state = 'result';
  render();
  say(c.es);
}

function reviewNext(forceGood) {
  const r = review, c = r.queue[r.i];
  const good = forceGood ?? r.result.good;
  const item = carnet.find(x => x.id === c.id);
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

// ---------------------------------------------------------------- conjugaison
function renderConj() {
  const tabs = `<div class="tabs"><button class="${conj.tab === 'explorer' ? 'on' : ''}" data-act="conj-tab" data-id="explorer">📖 Explorer</button><button class="${conj.tab === 'defi' ? 'on' : ''}" data-act="conj-tab" data-id="defi">🎯 Défi</button></div>`;
  return `<main class="conj"><h1>Conjugaison</h1>${tabs}${conj.tab === 'explorer' ? renderExplorer() : renderDefi()}</main>`;
}

function renderExplorer() {
  const info = verbInfo(conj.verb);
  const t = TENSES.find(x => x.id === conj.tense);
  let table = '';
  if (info) {
    const forms = conjugate(conj.verb, conj.tense);
    const reg = conjugate(conj.verb, conj.tense, { regularOnly: true });
    table = `<table class="ctable">${forms.map((f, i) => `
      <tr><td class="pr">${PERSONS[i]}</td><td class="fm ${f !== reg[i] ? 'irr' : ''}">${esc(f)}</td>
      <td><button class="mini" data-act="say" data-text="${esc(PERSONS[i].split('/')[0] + ' ' + f)}">🔊</button></td></tr>`).join('')}</table>
      <p class="legend"><span class="irr-dot"></span> forme irrégulière ou changement d'orthographe</p>
      <button class="btn" data-act="conj-sayall">🔊 Tout écouter</button>`;
  }
  return `
    <form class="verb-form" data-form="verb">
      <input id="verb-in" list="verbs" value="${esc(conj.verb)}" placeholder="Un verbe à l'infinitif (ex. tener)" autocomplete="off" autocapitalize="none">
      <datalist id="verbs">${VERBS.map(([v, f]) => `<option value="${v}">${esc(f)}</option>`).join('')}</datalist>
      <button class="btn primary small" type="submit">Voir</button>
    </form>
    ${info ? `<p class="verb-info"><b>${esc(conj.verb)}</b>${VERB_FR[conj.verb] ? ' · ' + esc(VERB_FR[conj.verb]) : ''} <span class="tag">${info.kind}</span>${!VERB_FR[conj.verb] && info.kind === 'régulier' ? '<br><small class="muted">Verbe inconnu de ma liste : conjugué comme un verbe régulier.</small>' : ''}</p>`
      : `<p class="warn">Écris un verbe à l'infinitif (terminé par -ar, -er ou -ir).</p>`}
    <div class="tense-chips">${TENSES.map(x => `<button class="${conj.tense === x.id ? 'on' : ''}" data-act="conj-tense" data-id="${x.id}">${x.label}</button>`).join('')}</div>
    <p class="tense-hint"><b>${t.es}</b> · ${esc(t.hint)}</p>
    ${table}`;
}

function newQuestion() {
  const verbs = VERBS.slice(0, 70);
  const [verb] = verbs[Math.floor(Math.random() * Math.min(verbs.length, 20 + Math.floor(Math.random() * 50)))];
  const tense = conj.tenses[Math.floor(Math.random() * conj.tenses.length)];
  let person = Math.floor(Math.random() * 6);
  if (person === 4 && Math.random() < 0.6) person = Math.floor(Math.random() * 4); // vosotros moins souvent
  return { verb, tense, person, answer: conjugate(verb, tense)[person] };
}

function renderDefi() {
  const ch = conj.ch;
  if (!ch) {
    return `<p class="muted">10 questions rapides. Réponds à voix haute ou par écrit.</p>
      <p class="rev-label">Temps à travailler :</p>
      <div class="tense-chips wrap">${TENSES.map(x => `<button class="${conj.tenses.includes(x.id) ? 'on' : ''}" data-act="defi-tense" data-id="${x.id}">${x.label}</button>`).join('')}</div>
      <button class="btn primary big" data-act="defi-start" ${conj.tenses.length ? '' : 'disabled'}>Commencer le défi</button>`;
  }
  if (ch.i >= 10) {
    return `<div class="done"><div class="big-emoji">${ch.good >= 8 ? '🏆' : ch.good >= 5 ? '👏' : '💪'}</div><h2>${ch.good} / 10</h2>
      <button class="btn primary big" data-act="defi-start">Rejouer</button><button class="btn ghost" data-act="defi-reset">Changer de temps</button></div>`;
  }
  const q = ch.q;
  const t = TENSES.find(x => x.id === q.tense);
  return `<div class="rev-top"><div class="bar"><i style="width:${ch.i * 10}%"></i></div><span>${ch.i + 1}/10 · ✅ ${ch.good}</span></div>
    <div class="rev-card defi-card">
      <p class="rev-label">${t.label} · <i>${t.es}</i></p>
      <p class="rev-prompt"><span class="pr-big">${PERSONS[q.person]}</span> + <b>${q.verb}</b></p>
      <p class="muted">${esc(VERB_FR[q.verb] || '')}</p>
      ${ch.res ? `<div class="rev-answer ${ch.res.good ? 'good' : 'bad'}">
        <div class="verdict">${ch.res.good ? (ch.res.accent ? '✅ Juste (attention aux accents)' : '✅ ¡Correcto!') : '❌ La bonne réponse'}</div>
        <p class="answer">${esc(q.answer)} <button class="mini" data-act="say" data-text="${esc(PERSONS[q.person].split('/')[0] + ' ' + q.answer)}">🔊</button></p>
        ${ch.res.said && !ch.res.good ? `<p class="muted small">Ta réponse : « ${esc(ch.res.said)} »</p>` : ''}</div>` : ''}
    </div>
    <div class="interim" id="interim"></div>
    ${ch.res ? `<button class="btn primary big" data-act="defi-next">Suivant</button>` : `
      <div class="rev-actions">
        <button class="mic ${ch.listening ? 'listening' : ''}" data-act="defi-mic">${ch.listening ? '■' : '🎙️'}</button>
        <form class="typeform" data-form="defi-type"><input id="defi-in" placeholder="Écris la forme…" autocomplete="off" autocapitalize="none"><button class="btn small" type="submit">OK</button></form>
        <button class="btn ghost" data-act="defi-skip">Je ne sais pas</button>
      </div>`}`;
}

function defiAnswer(said, spoken) {
  const ch = conj.ch, q = ch.q;
  const pron = /^(yo|tu|tú|el|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i;
  const clean = String(said || '').trim().toLowerCase().replace(/[.!?¡¿,]/g, '').replace(pron, '').trim();
  const exact = clean === q.answer.toLowerCase();
  const loose = normalize(clean) === normalize(q.answer) || (spoken && normalize(clean).endsWith(normalize(q.answer)));
  const good = exact || loose;
  ch.res = { good, accent: good && !exact && !spoken, said };
  if (good) { ch.good++; bump({ xp: 2 }); }
  render();
  say(PERSONS[q.person].split('/')[0] + ' ' + q.answer);
}

// ---------------------------------------------------------------- réglages
function renderSettings() {
  const mem = memOf();
  const models = [...new Set([profile.model, ...(profile.models || [])].filter(Boolean))];
  return `<main class="settings">
    <h1>Réglages</h1>
    <section class="panel">
      <h3>Profil</h3>
      <label class="field"><span>Prénom</span><input data-change="name" value="${esc(profile.name)}"></label>
      <label class="field"><span>Niveau</span><select data-change="level">${LEVELS.map(l => `<option value="${l.id}" ${l.id === profile.level ? 'selected' : ''}>${l.label} (${l.cefr})</option>`).join('')}</select></label>
      <p class="label">Interlocuteur</p>
      <div class="personas compact">${Object.values(PERSONAS).map(p => `
        <button class="persona ${profile.persona === p.id ? 'on' : ''}" data-act="set-persona" data-id="${p.id}" style="--c:${p.color}">${avatar(p, 'sm')}<div><b>${p.name}</b><small>${p.city}</small></div></button>`).join('')}</div>
    </section>

    <section class="panel">
      <h3>Clé gratuite Gemini ${profile.apiKey ? '✅' : '⚠️'}</h3>
      ${profile.apiKey ? '' : keyGuide()}
      <label class="field"><span>Clé API</span><input id="key-in" type="password" value="${esc(profile.apiKey)}" placeholder="AIza…" autocomplete="off" spellcheck="false"></label>
      <div class="row"><button class="btn primary small" data-act="save-key">Enregistrer et tester</button>
      ${profile.apiKey ? `<a class="btn ghost small" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Gérer mes clés</a>` : ''}</div>
      ${models.length ? `<label class="field"><span>Modèle (choisi automatiquement)</span><select data-change="model">${models.map(m => `<option ${m === profile.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>` : ''}
    </section>

    <section class="panel">
      <h3>Voix et écoute</h3>
      <label class="field"><span>Voix de ${persona().name}</span><select id="voice-sel" data-change="voice"></select></label>
      <label class="field"><span>Vitesse : <b id="rate-v">${rate().toFixed(2)}</b></span><input type="range" min="0.6" max="1.2" step="0.02" value="${rate()}" data-change="rate"></label>
      <button class="btn small" data-act="test-voice">🔊 Tester la voix</button>
      <label class="switch"><input type="checkbox" data-change="subtitles" ${profile.subtitles ? 'checked' : ''}><span>Afficher la traduction française par défaut</span></label>
      <p class="muted small">Astuce : les voix « Google » (Android) ou « Améliorée / Premium » (iPhone : Réglages › Accessibilité › Contenu énoncé › Voix › Espagnol) sont bien plus naturelles.</p>
    </section>

    <section class="panel">
      <h3>Ce que ${persona().name} sait de toi</h3>
      ${mem.length ? `<ul class="memory">${mem.map((m, i) => `<li>${esc(m)}<button class="mini del" data-act="mem-del" data-i="${i}">✕</button></li>`).join('')}</ul>` : `<p class="muted">Rien pour l'instant : ça se remplira au fil de vos conversations.</p>`}
    </section>

    <section class="panel">
      <h3>Mes données</h3>
      <p class="muted small">Tout est enregistré sur ce téléphone uniquement. ${stats.sentences} phrases dites · ${stats.minutes} min de conversation · ${carnet.length} éléments au carnet.</p>
      <div class="row"><button class="btn small" data-act="export">⬇️ Sauvegarder</button>
      <label class="btn small">⬆️ Restaurer<input type="file" accept="application/json" data-change="import" hidden></label></div>
      <button class="btn danger small" data-act="reset">Tout effacer</button>
    </section>
    <p class="muted small center">¡Hablemos! · fait avec ❤️</p>
  </main>`;
}

function fillVoices() {
  const sel = document.getElementById('voice-sel');
  if (!sel) return;
  const list = sp.getVoices(persona().lang);
  const cur = sp.pickVoice(persona().lang, profile.voiceURI);
  sel.innerHTML = list.length
    ? list.map(v => `<option value="${esc(v.voiceURI)}" ${cur && v.voiceURI === cur.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
    : '<option>Voix par défaut du téléphone</option>';
}

// ---------------------------------------------------------------- actions
const ACT = {
  go: b => go(b.dataset.to),
  'ob-next': () => {
    if (ob.step === 0) { ob.name = document.getElementById('ob-name').value.trim(); if (!ob.name) { toast('Dis-moi ton prénom 🙂'); return; } }
    ob.step++; render();
  },
  'ob-back': () => { ob.step = Math.max(0, ob.step - 1); render(); },
  'ob-level': b => { ob.level = b.dataset.id; render(); },
  'ob-persona': b => { ob.persona = b.dataset.id; render(); },
  'ob-finish': () => {
    const k = (document.getElementById('ob-key')?.value || '').trim();
    if (!k) { toast('Colle ta clé, ou choisis « Plus tard ».'); return; }
    finishOnboarding(true);
  },
  'ob-skip': () => finishOnboarding(false),

  start: b => startChat(b.dataset.sc, b.dataset.call === '1'),
  'end-chat': () => endChat(true),
  mic: () => {
    if (!chat) return;
    sp.unlock();
    if (chat.status === 'listening' && chat.listenLang === 'es') { sp.stopListening(); return; }
    if (chat.status === 'thinking') return;
    chat.noSpeech = 0;
    listenNow('es');
  },
  'mic-fr': () => {
    if (!chat) return;
    sp.unlock();
    if (chat.status === 'listening' && chat.listenLang === 'fr') { sp.stopListening(); return; }
    if (chat.status === 'thinking') return;
    listenNow('fr');
  },
  'toggle-call': () => {
    chat.handsFree = !chat.handsFree;
    document.querySelector('.chat')?.classList.toggle('call', chat.handsFree);
    document.querySelector('[data-act="toggle-call"]')?.classList.toggle('on', chat.handsFree);
    toast(chat.handsFree ? '📞 Mode appel : parle naturellement, je t\'écoute après chaque réponse.' : 'Mode appel désactivé : appuie sur le micro pour parler.');
    if (chat.handsFree && chat.status === 'idle') listenNow('es');
    if (!chat.handsFree && chat.status === 'listening') { chat.token++; sp.abortListening(); setStatus('idle'); }
    renderComposer();
  },
  'toggle-fr': () => {
    chat.showFr = !chat.showFr;
    profile.subtitles = chat.showFr; save();
    chat.messages.forEach(m => delete m.showFr);
    document.querySelector('[data-act="toggle-fr"]')?.classList.toggle('on', chat.showFr);
    renderMessages();
  },
  'toggle-type': () => { chat.typing = !chat.typing; renderComposer(); },
  'type-lang': () => { chat.typeLang = chat.typeLang === 'es' ? 'fr' : 'es'; renderComposer(); },
  say: b => say(b.dataset.text, b.dataset.slow ? { rate: rate() * 0.7 } : {}),
  'say-msg': b => {
    const m = chat?.messages.find(x => x.id === b.dataset.id);
    if (!m) return;
    chat.token++;
    if (chat.status === 'listening') { sp.abortListening(); setStatus('idle'); }
    say(m.text, b.dataset.slow ? { rate: rate() * 0.7 } : {});
  },
  'msg-fr': b => { const m = chat.messages.find(x => x.id === b.dataset.id); m.showFr = !(m.showFr ?? chat.showFr); renderMessages(); },
  star: b => {
    const m = chat.messages.find(x => x.id === b.dataset.id);
    if (!m || m.starred) return;
    m.starred = true;
    addCarnet({ type: 'phrase', es: m.text, fr: m.fr });
    toast('★ Ajouté au carnet');
    renderMessages();
  },
  retry: b => {
    const i = chat.messages.findIndex(x => x.id === b.dataset.id);
    const m = chat.messages[i];
    chat.messages.splice(i, 1);
    renderMessages();
    aiTurn(m.retry);
  },

  'start-review': () => startReview(),
  'carnet-tab': b => { carnetTab = b.dataset.id; render(); },
  'carnet-del': b => { carnet = carnet.filter(c => c.id !== b.dataset.id); save(); render(); },
  'rev-mic': async () => {
    if (review.listening) { sp.stopListening(); return; }
    if (!sp.sttSupported) { toast('Micro indisponible ici : écris ta réponse.'); return; }
    sp.unlock(); sp.cancelSpeech();
    review.listening = true; render();
    let text = '';
    try { text = await sp.listen(persona().lang, { onInterim: showInterim }); } catch (e) { toast('Micro : ' + (e.code || e.message)); }
    if (!review || screen !== 'review') return;
    review.listening = false;
    if (text) reviewAnswer(text); else render();
  },
  'rev-skip': () => reviewAnswer(''),
  'rev-next': () => reviewNext(),
  'rev-override': () => reviewNext(true),

  'conj-tab': b => { conj.tab = b.dataset.id; render(); },
  'conj-tense': b => { conj.tense = b.dataset.id; render(); },
  'conj-sayall': async () => {
    const forms = conjugate(conj.verb, conj.tense);
    say(forms.map((f, i) => PERSONS[i].split('/')[0] + ' ' + f).join(', '), { rate: rate() * 0.9 });
  },
  'defi-tense': b => {
    const id = b.dataset.id;
    conj.tenses = conj.tenses.includes(id) ? conj.tenses.filter(t => t !== id) : [...conj.tenses, id];
    render();
  },
  'defi-start': () => { conj.ch = { i: 0, good: 0, q: newQuestion(), res: null }; render(); },
  'defi-reset': () => { conj.ch = null; render(); },
  'defi-next': () => { const ch = conj.ch; ch.i++; ch.res = null; ch.q = newQuestion(); render(); document.getElementById('defi-in')?.focus(); },
  'defi-skip': () => defiAnswer('', false),
  'defi-mic': async () => {
    const ch = conj.ch;
    if (ch.listening) { sp.stopListening(); return; }
    if (!sp.sttSupported) { toast('Micro indisponible ici : écris ta réponse.'); return; }
    sp.unlock(); sp.cancelSpeech();
    ch.listening = true; render();
    let text = '';
    try { text = await sp.listen(persona().lang, { onInterim: showInterim }); } catch (e) { toast('Micro : ' + (e.code || e.message)); }
    if (conj.ch !== ch) return;
    ch.listening = false;
    if (text) defiAnswer(text, true); else render();
  },

  'set-persona': b => { profile.persona = b.dataset.id; profile.voiceURI = ''; save(); render(); },
  'save-key': async () => {
    const k = document.getElementById('key-in').value.trim();
    if (!k) { toast('Colle ta clé dans le champ.'); return; }
    profile.apiKey = k; save();
    await testKey(k);
    render();
  },
  'test-voice': () => say(`¡Hola ${profile.name}! Soy ${persona().name}. ¿Qué tal estás hoy?`),
  'mem-del': b => { memOf().splice(+b.dataset.i, 1); save(); render(); },
  export: () => {
    const data = { app: 'hablemos', version: 1, date: new Date().toISOString(), profile: { ...profile, apiKey: '' }, carnet, memory, stats };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = `hablemos-sauvegarde-${todayStr()}.json`;
    a.click();
  },
  reset: () => {
    if (!confirm('Effacer toute la progression, le carnet et la mémoire ? Cette action est définitive.')) return;
    Object.keys(localStorage).filter(k => k.startsWith('hablemos:')).forEach(k => localStorage.removeItem(k));
    location.reload();
  },
};

const CHANGE = {
  name: el => { profile.name = el.value.trim() || profile.name; save(); },
  level: el => { profile.level = el.value; profile.rate = 0; save(); render(); },
  model: el => { profile.model = el.value; save(); },
  voice: el => { profile.voiceURI = el.value; save(); },
  rate: el => { profile.rate = +el.value; save(); const v = document.getElementById('rate-v'); if (v) v.textContent = (+el.value).toFixed(2); },
  subtitles: el => { profile.subtitles = el.checked; save(); },
  'carnet-search': el => {
    carnetSearch = el.value;
    const pos = el.selectionStart;
    render();
    const n = document.querySelector('[data-change="carnet-search"]');
    if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  },
  import: async el => {
    const f = el.files?.[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.app !== 'hablemos') throw new Error();
      const key = profile.apiKey;
      profile = { ...d.profile, apiKey: key || d.profile.apiKey || '' };
      carnet = d.carnet || []; memory = d.memory || {}; stats = d.stats || stats;
      save(); toast('✅ Sauvegarde restaurée'); render();
    } catch { toast('Fichier de sauvegarde invalide.'); }
  },
};

const FORMS = {
  type: () => {
    const v = document.getElementById('type-in').value.trim();
    if (!v || chat.status === 'thinking') return;
    sp.cancelSpeech(); chat.token++;
    if (chat.status === 'listening') sp.abortListening();
    chat.status = 'idle';
    userSays(v, chat.typeLang);
    const inp = document.getElementById('type-in'); if (inp) inp.value = '';
  },
  verb: () => {
    const v = document.getElementById('verb-in').value.trim().toLowerCase();
    if (v) { conj.verb = v; render(); }
  },
  'rev-type': () => { const v = document.getElementById('rev-in').value.trim(); if (v) reviewAnswer(v); },
  'defi-type': () => { const v = document.getElementById('defi-in').value.trim(); if (v) defiAnswer(v, false); },
};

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
app.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && el.dataset.change !== 'carnet-search') CHANGE[el.dataset.change]?.(el); });
app.addEventListener('input', e => { const el = e.target.closest('[data-change]'); if (el && ['rate', 'carnet-search'].includes(el.dataset.change)) CHANGE[el.dataset.change](el); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && chat) { chat.token++; sp.abortListening(); sp.cancelSpeech(); if (chat.status !== 'thinking') setStatus('idle'); }
});
window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if (screen === 'settings') fillVoices(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

render();
