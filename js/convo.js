// Conversations avec le personnage : appel vocal épuré (+ bilan à la fin) et discussion écrite.
import { S, SCREENS, ACT, FORMS, go, render, esc, uid, save, bump, prof, persona, level, memOf, rate, say, toast, avatar, addCarnet, addMemory, accentBar, tapWords, nav, store } from './core.js';
import { SCENARIOS, normalize, compareSentences } from './data.js';
import * as sp from './speech.js';
import * as ai from './ai.js';

let C = null;        // conversation en cours
let lastCall = null; // pour le bilan

const modelList = () => [...new Set([S.settings.model, ...(S.settings.models || []), ...ai.FALLBACK_MODELS].filter(Boolean))];
const stripTags = s => String(s).replace(/<\/?[a-z]*>?/gi, '').trim();

function canTalk() {
  if (prof()?.kind === 'enfant') return false;
  if (!S.settings.apiKey) { toast("Ajoute d'abord ta clé Gemini dans les réglages 🙂", 4000); go('settings'); return false; }
  return true;
}

// La conversation écrite est gardée sur le téléphone : on la retrouve en revenant sur l'onglet Écrire.
const wKey = () => 'p:' + S.pid + ':write';
function saveWrite(my) {
  if (!my || my.mode !== 'write') return;
  store.set(wKey(), { sc: my.sc.id, started: my.started, messages: my.messages.filter(m => m.role !== 'sys').slice(-80), history: my.history.slice(-40) });
}
export function openWrite() {
  if (!canTalk()) return;
  const w = store.get(wKey(), null);
  const sc = w && SCENARIOS.find(s => s.id === w.sc);
  if (!w || !sc || !w.messages?.length) return startConvo('libre', 'write');
  C = { id: uid(), mode: 'write', sc, messages: w.messages, history: w.history || [], status: 'idle', started: Date.now(), token: 0, noSpeech: 0, live: '', liveFr: '', heard: '', showFr: false };
  go('write');
}

export function startConvo(scId, mode) {
  if (!canTalk()) return;
  sp.unlock();
  const sc = SCENARIOS.find(s => s.id === scId) || SCENARIOS[0];
  C = { id: uid(), mode, sc, messages: [], history: [], status: 'idle', started: Date.now(), token: 0, noSpeech: 0, live: '', liveFr: '', heard: '', showFr: mode === 'call' ? !!prof().subtitles : false };
  if (mode === 'write') saveWrite(C);
  go(mode === 'call' ? 'call' : 'write');
  aiTurn(`[START — today is ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}. Greet ${prof().name} naturally and open the scenario with one short question. If you know things about her, you may refer to one.]`);
}

function trimHistory(h) {
  let out = h.slice(-24);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  if (h[0] && out[0] !== h[0]) out = [h[0], ...out.filter(x => x !== h[0])];
  return out;
}

// ---------------------------------------------------------------- tour de parole du personnage
async function aiTurn(content) {
  const my = C;
  if (!my) return;
  my.history.push({ role: 'user', parts: [{ text: content }] });
  my.status = 'thinking'; my.live = ''; my.liveFr = ''; my.error = null;
  const tok = ++my.token;
  update();
  let lastSpeech = Promise.resolve(), spoke = false;
  const onSentence = s => {
    if (C !== my) return;
    s = stripTags(s);
    if (!s) return;
    my.live = (my.live + ' ' + s).trim();
    if (my.mode === 'call' && tok === my.token) {
      if (!spoke) sp.cancelSpeech();
      spoke = true;
      my.status = 'speaking';
      lastSpeech = say(s, { queue: true });
    }
    update();
  };
  try {
    const system = ai.buildSystemPrompt({ persona: persona(), level: level(), name: prof().name, scenario: my.sc, memory: memOf(), mode: my.mode });
    const { data, model } = await ai.converse({ key: S.settings.apiKey, models: modelList(), system, history: trimHistory(my.history), onSentence });
    if (C !== my) return;
    if (model !== S.settings.model) { S.settings.model = model; save(); }
    const { reply, ...meta } = data;
    my.history.push({ role: 'model', parts: [{ text: `<reply>${reply}</reply>\n<meta>${JSON.stringify(meta)}</meta>` }] });
    const msg = handleMeta(data, my);
    my.live = msg.text; my.liveFr = msg.fr;
    if (my.mode === 'call') {
      if (!spoke && msg.text && tok === my.token) { my.status = 'speaking'; update(); lastSpeech = say(msg.text); }
      update();
      await lastSpeech;
      if (C !== my || tok !== my.token) return;
      my.status = 'idle';
      update();
      if (!document.hidden) listen('es');
    } else {
      my.status = 'idle';
      update();
      saveWrite(my);
    }
  } catch (e) {
    if (C !== my) return;
    my.history.pop();
    my.status = 'idle';
    my.error = { text: e.message || String(e), retry: content, kind: e.kind };
    if (my.mode === 'write') my.messages.push({ id: uid(), role: 'sys', ...my.error });
    update();
  }
}

function handleMeta(d, my) {
  const lastUser = [...my.messages].reverse().find(m => m.role === 'user');
  const c = d.correction;
  if (c && lastUser && !lastUser.correction && normalize(c.corrected) !== normalize(c.original || lastUser.text)) {
    lastUser.correction = c;
    addCarnet({ type: 'correction', es: c.corrected, fr: c.original || lastUser.text, note: c.explanation });
  }
  const vocab = (d.vocab || []).slice(0, 3);
  vocab.forEach(v => addCarnet({ type: 'mot', es: v.es, fr: v.fr }));
  (d.memory || []).forEach(addMemory);
  if (my.mode === 'write' && d.user_es && lastUser && !lastUser.es) { lastUser.es = d.user_es; addCarnet({ type: 'phrase', es: d.user_es, fr: lastUser.text }); }
  if (d.repeat && lastUser?.lang === 'fr') { lastUser.asked = d.repeat; addCarnet({ type: 'phrase', es: d.repeat, fr: lastUser.text }); }
  const msg = { id: uid(), role: 'ai', text: d.reply, fr: d.reply_fr, tip: d.tip, vocab };
  my.messages.push(msg);
  return msg;
}

function userSays(text, lang) {
  const my = C;
  if (!my || !text.trim()) return;
  text = text.trim();
  my.messages.push({ id: uid(), role: 'user', text, lang });
  if (lang === 'es') bump({ sentences: 1, xp: 2 });
  my.heard = '';
  aiTurn(lang === 'fr' ? `[FR] ${text}` : text);
}

async function listen(lang) {
  const my = C;
  if (!my) return;
  if (!sp.sttSupported) { toast("Le micro n'est pas disponible sur ce navigateur : utilise Chrome.", 5000); return; }
  sp.cancelSpeech();
  const tok = ++my.token;
  my.listenLang = lang; my.status = 'listening'; my.heard = '';
  update();
  let text = '';
  try {
    text = await sp.listen(lang === 'fr' ? 'fr-FR' : persona().lang, { autoStopMs: 1100, onInterim: t => { my.heard = t; updateSub(); } });
  } catch (e) {
    if (C !== my || tok !== my.token) return;
    my.status = 'idle'; update();
    if (/not-allowed|service-not-allowed/.test(e.code)) toast("Autorise l'accès au micro pour ce site (réglages du navigateur).", 5000);
    else if (e.code !== 'aborted') toast('Micro : ' + (e.code || e.message));
    return;
  }
  if (C !== my || tok !== my.token) return;
  my.status = 'idle';
  if (!text) {
    my.noSpeech++;
    if (my.mode === 'call' && my.noSpeech < 3) return listen('es');
    update();
    return;
  }
  my.noSpeech = 0;
  if (my.mode === 'write') { const inp = document.getElementById('w-in'); if (inp) { inp.value = (inp.value + ' ' + text).trim(); inp.focus(); } update(); return; }
  userSays(text, lang);
}

// ---------------------------------------------------------------- affichage : appel
const CALL_STATUS = {
  idle: () => 'Touche le micro pour parler',
  listening: () => C?.listenLang === 'fr' ? 'Je t\'écoute… en français' : 'Je t\'écoute…',
  thinking: () => `${persona().name} réfléchit…`,
  speaking: () => `${persona().name} parle…`,
};

function renderCall() {
  const p = persona();
  return `<main class="call-screen" style="--c:${p.color}">
    <div class="call-top"><span>${C.sc.emoji} ${esc(C.sc.title)}</span><span id="call-time">00:00</span></div>
    <div class="call-center">
      <div class="call-avatar" id="call-avatar" data-state="${C.status}">${avatar(p, 'xxl')}</div>
      <h2>${p.name}</h2>
      <p class="call-status" id="call-status">${CALL_STATUS[C.status]()}</p>
    </div>
    <div class="call-sub" id="call-sub"></div>
    <div class="call-bar">
      <button class="cbtn ${C.status === 'listening' && C.listenLang === 'fr' ? 'on' : ''}" data-act="c-fr" id="c-fr">🇫🇷<small>Aide</small></button>
      <button class="cmic" data-act="c-mic" id="c-mic" data-state="${C.status}">🎙️</button>
      <button class="cbtn ${C.showFr ? 'on' : ''}" data-act="c-cc" id="c-cc">FR<small>Traduction</small></button>
    </div>
    <button class="hangup" data-act="c-hangup">Raccrocher</button>
  </main>`;
}

function updateSub() {
  const el = document.getElementById('call-sub');
  if (!el || !C) return;
  if (C.error) {
    el.innerHTML = `<p class="call-err">⚠️ ${esc(C.error.text)}</p><button class="btn small" data-act="c-retry">Réessayer</button>${C.error.kind === 'key' ? ' <button class="btn small" data-act="go" data-to="settings">Réglages</button>' : ''}`;
    return;
  }
  if (C.status === 'listening') {
    el.innerHTML = `${C.live ? `<p class="sub-prev">${esc(C.live)}</p>` : ''}<p class="sub-me">${C.heard ? esc(C.heard) : '<span class="dots-anim"><i></i><i></i><i></i></span>'}</p>`;
    return;
  }
  el.innerHTML = C.live ? `<p class="sub-es">${esc(C.live)}</p>${C.showFr && C.liveFr ? `<p class="sub-fr">${esc(C.liveFr)}</p>` : ''}` : '';
}

function updateCall() {
  if (!document.getElementById('call-sub')) return;
  document.getElementById('call-avatar').dataset.state = C.status;
  document.getElementById('call-status').textContent = CALL_STATUS[C.status]();
  const mic = document.getElementById('c-mic');
  mic.dataset.state = C.status;
  mic.textContent = C.status === 'listening' && C.listenLang !== 'fr' ? '■' : '🎙️';
  document.getElementById('c-fr').classList.toggle('on', C.status === 'listening' && C.listenLang === 'fr');
  updateSub();
}

let timer = null;
function startTimer() {
  clearInterval(timer);
  timer = setInterval(() => {
    const el = document.getElementById('call-time');
    if (!el || !C) return clearInterval(timer);
    const s = Math.floor((Date.now() - C.started) / 1000);
    el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }, 1000);
}

// ---------------------------------------------------------------- affichage : écrit
function msgHTML(m) {
  if (m.role === 'sys') return `<div class="msg sys"><p>⚠️ ${esc(m.text)}</p>${m.retry ? `<button class="btn small" data-act="w-retry" data-id="${m.id}">Réessayer</button>` : ''}${m.kind === 'key' ? ' <button class="btn small" data-act="go" data-to="settings">Réglages</button>' : ''}</div>`;
  if (m.role === 'user') {
    const c = m.correction;
    return `<div class="msg user"><div class="bubble">${esc(m.text)}</div>
      ${m.es ? `<div class="wtrans"><span class="wt-h">🇪🇸 En espagnol :</span> <span class="wt-es">${tapWords(m.es)}</span> <button class="mini" data-act="say" data-text="${esc(m.es)}">🔊</button><button class="mini" data-act="say" data-text="${esc(m.es)}" data-slow="1">🐢</button></div>` : ''}
      ${c ? `<div class="wcorr"><span class="wc-h">✏️ ${tapWords(c.corrected)}</span><button class="mini" data-act="say" data-text="${esc(c.corrected)}">🔊</button><button class="mini" data-act="say" data-text="${esc(c.corrected)}" data-slow="1">🐢</button><p>${c.category ? `<span class="tag">${esc(c.category)}</span> ` : ''}${esc(c.explanation)}</p></div>` : ''}</div>`;
  }
  const showFr = m.showFr ?? C.showFr;
  return `<div class="msg ai"><div class="bubble" data-act="w-fr" data-id="${m.id}">
      <p class="es">${tapWords(m.text)}</p>${m.fr && showFr ? `<p class="fr">${esc(m.fr)}</p>` : ''}
      <div class="actions"><button data-act="say" data-text="${esc(m.text)}" title="Écouter">🔊</button><button data-act="say" data-text="${esc(m.text)}" data-slow="1" title="Lentement">🐢</button>${m.fr ? `<button data-act="w-fr" data-id="${m.id}">FR</button>` : ''}</div></div>
    ${m.tip ? `<p class="wtip">💡 ${esc(m.tip.text)}</p>` : ''}
    ${m.vocab?.length ? `<div class="vocab">${m.vocab.map(v => `<button class="vchip" data-act="say" data-text="${esc(v.es)}"><b>${esc(v.es)}</b> · ${esc(v.fr)}</button>`).join('')}</div>` : ''}</div>`;
}

function renderWrite() {
  const p = persona();
  return `<main class="write">
    <header class="chat-head">
      <button class="icon" data-act="w-back" aria-label="Retour">←</button>
      <div class="who">${avatar(p, 'sm')}<div><b>${p.name}</b><small>${C.sc.emoji} ${esc(C.sc.title)}</small></div></div>
      <button class="icon toggle ${C.showFr ? 'on' : ''}" data-act="w-showfr" title="Tout traduire en français">FR</button>
      <button class="icon" data-act="w-new" title="Nouvelle conversation">✏️</button>
    </header>
    <div class="messages" id="messages"></div>
    <p class="w-hint">Écris en espagnol, ou en français si tu bloques : ${p.name} te répond toujours en espagnol. Touche 🔊 pour écouter, FR pour traduire.</p>
    <form class="w-input" data-form="w-send">
      ${C.accents ? accentBar('w-in') : ''}
      <div class="w-row">
        <button type="button" class="icon" data-act="w-accents" title="Accents">á</button>
        <textarea id="w-in" rows="1" placeholder="Écris ton message…" autocapitalize="sentences"></textarea>
        ${sp.sttSupported ? `<button type="button" class="icon ${C.status === 'listening' ? 'rec' : ''}" data-act="w-dict" title="Dicter">🎙️</button>` : ''}
        <button class="send" type="submit" aria-label="Envoyer">➤</button>
      </div>
    </form>
  </main>${nav()}`;
}

function updateWrite() {
  const el = document.getElementById('messages');
  if (!el) return;
  let html = C.messages.map(msgHTML).join('');
  if (C.status === 'thinking') html += C.live ? `<div class="msg ai"><div class="bubble"><p class="es">${esc(C.live)}</p></div></div>` : `<div class="msg ai"><div class="bubble typing"><i></i><i></i><i></i></div></div>`;
  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
  document.querySelector('[data-act="w-dict"]')?.classList.toggle('rec', C.status === 'listening');
}

function update() { if (!C) return; if (C.mode === 'call') updateCall(); else updateWrite(); }

function endConvo() {
  if (!C) return;
  clearInterval(timer);
  C.token++;
  sp.abortListening(); sp.cancelSpeech();
  S.stats.minutes += Math.round((Date.now() - C.started) / 60000);
  save();
  const ended = C;
  C = null;
  return ended;
}

// ---------------------------------------------------------------- bilan de l'appel
function renderRecap() {
  const R = lastCall;
  if (!R) return '';
  const p = persona();
  const mins = Math.max(1, Math.round((R.ended - R.started) / 60000));
  const users = R.messages.filter(m => m.role === 'user');
  const said = users.filter(m => m.lang === 'es').length;
  const items = [];
  users.forEach(m => { if (m.correction) items.push({ kind: 'corr', es: m.correction.corrected, fr: m.correction.original || m.text, note: m.correction.explanation, cat: m.correction.category }); });
  users.forEach(m => { if (m.asked) items.push({ kind: 'asked', es: m.asked, fr: m.text }); });
  R.items ||= items;
  const vocab = [], seen = new Set();
  R.messages.forEach(m => (m.vocab || []).forEach(v => { const k = normalize(v.es); if (!seen.has(k)) { seen.add(k); vocab.push(v); } }));
  const tips = R.messages.filter(m => m.tip).map(m => m.tip);
  const itemHTML = (it, i) => `<li class="rc-item">
      ${it.kind === 'corr' ? `<p class="rc-wrong">${esc(it.fr)}</p>` : `<p class="rc-asked">🇫🇷 ${esc(it.fr)}</p>`}
      <p class="rc-right">${tapWords(it.es)} <button class="mini" data-act="say" data-text="${esc(it.es)}">🔊</button><button class="mini" data-act="say" data-text="${esc(it.es)}" data-slow="1">🐢</button></p>
      ${it.note ? `<p class="rc-note">${it.cat ? `<span class="tag">${esc(it.cat)}</span> ` : ''}${esc(it.note)}</p>` : ''}
      ${sp.sttSupported ? `<button class="btn small" data-act="rc-mic" data-i="${i}">${R.listening === i ? '■ J\'écoute…' : '🎙️ Je m\'entraîne'}</button>` : ''}
      ${it.score ? `<div class="score-line">${it.score.words.map(x => `<span class="${x.ok ? 'ok' : 'ko'}">${esc(x.w)}</span>`).join(' ')} <b>${it.score.pct}%</b></div>${it.score.hints.map(h => `<p class="hint-p"><b>${esc(h.word)}</b> : ${esc(h.text)}</p>`).join('')}` : ''}
    </li>`;
  return `<main class="recap">
    <div class="recap-head">${avatar(p, 'lg')}<div><h1>Bilan de l'appel</h1><p class="muted">avec ${p.name} · ${mins} min · ${said} phrase${said > 1 ? 's' : ''} en espagnol</p></div></div>
    ${said ? `<p class="recap-bravo">${said >= 8 ? '🔥 Superbe conversation !' : '👏 Bien joué, continue comme ça !'}</p>` : ''}
    ${R.items.length ? `<h2>À retenir</h2><p class="muted small">Tes corrections et les phrases que tu as demandées. Entraîne-toi à les dire.</p><ul class="rc-list">${R.items.map(itemHTML).join('')}</ul>` : (said ? `<p class="recap-ok">✅ Aucune erreur relevée. ¡Estupendo!</p>` : '')}
    ${vocab.length ? `<h2>Nouveaux mots</h2><div class="vocab">${vocab.map(v => `<button class="vchip" data-act="say" data-text="${esc(v.es)}"><b>${esc(v.es)}</b> · ${esc(v.fr)}</button>`).join('')}</div>` : ''}
    ${tips.length ? `<h2>Conseils</h2><ul class="tips">${tips.map(t => `<li>💡 ${esc(t.text)}</li>`).join('')}</ul>` : ''}
    <details class="transcript"><summary>Revoir la conversation</summary>
      ${R.messages.filter(m => m.role !== 'sys').map(m => `<p class="${m.role}"><b>${m.role === 'ai' ? p.name : 'Toi'} :</b> ${m.role === 'ai' ? tapWords(m.text) : esc(m.text)}${m.role === 'ai' && m.fr ? `<br><small>${esc(m.fr)}</small>` : ''}</p>`).join('')}
    </details>
    <p class="muted small">Tout a été ajouté à ton carnet pour les révisions.</p>
    <button class="btn primary big" data-act="go" data-to="home">Terminer</button>
    <button class="btn ghost" data-act="convo" data-sc="${R.sc.id}" data-mode="call">📞 Rappeler ${p.name}</button>
  </main>`;
}

// ---------------------------------------------------------------- actions
ACT.convo = b => startConvo(b.dataset.sc || 'libre', b.dataset.mode || 'call');
ACT['c-mic'] = () => {
  if (!C) return;
  sp.unlock();
  if (C.status === 'listening' && C.listenLang === 'es') { sp.stopListening(); return; }
  if (C.status === 'thinking') return;
  C.noSpeech = 0; C.error = null;
  listen('es');
};
ACT['c-fr'] = () => {
  if (!C || C.status === 'thinking') return;
  sp.unlock();
  if (C.status === 'listening' && C.listenLang === 'fr') { sp.stopListening(); return; }
  C.error = null;
  listen('fr');
};
ACT['c-cc'] = b => { C.showFr = !C.showFr; prof().subtitles = C.showFr; save(); b.classList.toggle('on', C.showFr); updateSub(); };
ACT['c-retry'] = () => { const r = C.error?.retry; C.error = null; if (r) aiTurn(r); };
ACT['c-hangup'] = () => {
  const ended = endConvo();
  if (ended && ended.messages.some(m => m.role === 'user')) { lastCall = { ...ended, ended: Date.now() }; go('recap'); }
  else go('home');
};
ACT['rc-mic'] = async b => {
  const R = lastCall, i = +b.dataset.i, it = R.items[i];
  if (R.listening === i) { sp.stopListening(); return; }
  sp.unlock(); sp.cancelSpeech();
  R.listening = i; render();
  let text = '';
  try { text = await sp.listen(persona().lang, { autoStopMs: 1500 }); } catch (e) { toast('Micro : ' + (e.code || e.message)); }
  R.listening = null;
  if (text) { it.score = compareSentences(it.es, text); bump({ xp: it.score.pct >= 75 ? 3 : 1 }); }
  else toast("Je n'ai rien entendu, réessaie.");
  render();
};
ACT['w-back'] = () => go('home');
ACT['w-showfr'] = b => { C.showFr = !C.showFr; prof().subtitles = C.showFr; save(); C.messages.forEach(m => delete m.showFr); b.classList.toggle('on', C.showFr); updateWrite(); };
ACT['w-fr'] = b => { const m = C.messages.find(x => x.id === b.dataset.id); if (!m) return; m.showFr = !(m.showFr ?? C.showFr); updateWrite(); };
ACT['w-accents'] = () => { const v = document.getElementById('w-in')?.value || ''; C.accents = !C.accents; render(); const el = document.getElementById('w-in'); el.value = v; el.focus(); };
ACT['w-dict'] = () => { if (C.status === 'listening') { sp.stopListening(); return; } if (C.status !== 'thinking') listen('es'); };
ACT['w-retry'] = b => { const i = C.messages.findIndex(x => x.id === b.dataset.id); const m = C.messages[i]; C.messages.splice(i, 1); aiTurn(m.retry); };
FORMS['w-send'] = () => {
  const el = document.getElementById('w-in');
  const v = (el?.value || '').trim();
  if (!v || C.status === 'thinking') return;
  el.value = '';
  // Le personnage détecte lui-même si le message est en français.
  C.messages.push({ id: uid(), role: 'user', text: v, lang: 'es' });
  bump({ sentences: 1, xp: 2 });
  saveWrite(C);
  aiTurn(v);
};
ACT['open-write'] = () => { if (S.screen !== 'write') openWrite(); };
ACT['w-new'] = () => {
  if (C.messages.filter(m => m.role === 'user').length && !confirm('Commencer une nouvelle conversation ? La conversation actuelle sera effacée (les mots restent dans le carnet).')) return;
  const sc = C.sc.id; endConvo(); store.del(wKey()); startConvo(sc, 'write');
};

SCREENS.call = { render: () => C ? renderCall() : '', after: () => { startTimer(); updateCall(); }, leave: () => { if (C) endConvo(); } };
SCREENS.write = {
  render: () => C ? renderWrite() : '',
  after: () => {
    updateWrite();
    const el = document.getElementById('w-in');
    el?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); FORMS['w-send'](); } });
    el?.addEventListener('input', () => { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; });
  },
  leave: () => { if (C) endConvo(); },
};
SCREENS.recap = { render: () => renderRecap() };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && C) { C.token++; sp.abortListening(); sp.cancelSpeech(); if (C.status !== 'thinking') { C.status = 'idle'; update(); } }
});
