// Leçons quotidiennes : exercices courts et variés, générés à partir du programme. Hors ligne.
import { S, SCREENS, ACT, FORMS, go, render, esc, shuffle, pick, save, bump, prof, isKid, persona, say, sayFr, sound, confetti, toast, accentBar, nav, tapWords } from './core.js';
import { unitById, unitsFor, STEPS, STICKERS } from './curriculum.js';
import { compareSentences, checkWritten, VERBS, VERB_FR, normalize } from './data.js';
import { conjugate, TENSES, PERSONS } from './conjugation.js';
import * as sp from './speech.js';

let L = null;
let noSpeakUntil = 0;

const audience = () => { const p = prof(); return p?.kind === 'enfant' ? (p.age <= 6 ? 'kid6' : 'kid') : 'adult'; };
const speakOK = () => sp.sttSupported && Date.now() > noSpeakUntil;

// ---------------------------------------------------------------- prochaine leçon
export function nextLesson() {
  const units = unitsFor(prof());
  for (const u of units) { const done = S.progress[u.id] || 0; if (done < STEPS.length) return { unit: u, step: done }; }
  const u = pick(units);
  return { unit: u, step: STEPS.length - 1 };
}
export function unitDone(u) { return S.progress[u.id] || 0; }

// ---------------------------------------------------------------- génération
const clean = s => s.replace(/…/g, '').trim();
function others(pool, item, n, key = 'es') {
  const seen = new Set([normalize(item[key])]);
  const out = [];
  for (const x of shuffle(pool)) { const k = normalize(x[key]); if (!seen.has(k)) { seen.add(k); out.push(x); } if (out.length >= n) break; }
  return out;
}
function rotate(types) { let bag = []; return () => { if (!bag.length) bag = shuffle(types); return bag.pop(); }; }

function tokens(s) { return s.replace(/[¿¡?!.,;:«»"]/g, ' ').split(/\s+/).filter(Boolean); }

function makeWordEx(type, w, unit, aud) {
  const pool = unit.words.length >= 4 ? unit.words : [...unit.words, ...unitsFor(prof()).flatMap(u => u.words)];
  const nOpt = aud === 'kid6' ? 3 : 4;
  switch (type) {
    case 'pick-es': return { type, item: w, options: shuffle([w, ...others(pool, w, nOpt - 1)]) };
    case 'pick-fr': return { type, item: w, options: shuffle([w, ...others(pool, w, nOpt - 1, 'fr')]) };
    case 'listen-emoji': {
      const ep = pool.filter(x => x.emoji);
      if (!w.emoji || ep.length < 3) return makeWordEx('pick-fr', w, unit, aud);
      return { type, item: w, options: shuffle([w, ...others(ep, w, nOpt - 1, 'emoji')]) };
    }
    case 'type-es': return { type, item: w };
    case 'dict-word': return { type, item: w };
    case 'speak': return { type, item: w };
    default: return makeWordEx('pick-es', w, unit, aud);
  }
}

function makePhraseEx(type, p, unit, aud) {
  const pool = unit.phrases;
  switch (type) {
    case 'tiles-fr':
    case 'tiles-listen': {
      const toks = tokens(p.es);
      const extra = others(pool.flatMap(x => tokens(x.es)).map(es => ({ es })), { es: '' }, 12)
        .map(x => x.es).filter(t => !toks.some(k => normalize(k) === normalize(t))).slice(0, aud === 'adult' ? 3 : 2);
      return { type, item: p, answer: toks, bank: shuffle([...toks, ...extra]).map((t, i) => ({ t, i })) };
    }
    case 'pick-fr': return { type: 'pick-fr', item: p, options: shuffle([p, ...others(pool, p, aud === 'adult' ? 3 : 2, 'fr')]) };
    case 'dictation': return { type, item: p };
    case 'type-es': return { type, item: p };
    case 'speak': return { type, item: p };
    default: return makePhraseEx('tiles-fr', p, unit, aud);
  }
}

function conjVerbs(unit) {
  return (unit.verbs || VERBS.slice(0, 40).map(v => v[0]));
}
function makeConjEx(unit) {
  const lv = prof()?.level || 'a2';
  const tenses = { a1: ['presente'], a2: ['presente', 'perfecto'], b1: ['presente', 'perfecto', 'indefinido', 'imperfecto', 'futuro'], b2: ['indefinido', 'imperfecto', 'futuro', 'condicional', 'subjuntivo', 'perfecto'] }[lv];
  const verb = pick(conjVerbs(unit));
  const tense = pick(tenses);
  let person = Math.floor(Math.random() * 6);
  if (person === 4 && Math.random() < 0.6) person = Math.floor(Math.random() * 4);
  const forms = conjugate(verb, tense);
  const answer = forms[person];
  const opts = [...new Set(forms)].filter(f => f !== answer);
  const typed = lv === 'b1' || lv === 'b2';
  return { type: 'conj', verb, tense, person, answer, typed, options: typed ? null : shuffle([answer, ...shuffle(opts).slice(0, 3)]) };
}

function buildExercises(unit, step) {
  const aud = audience();
  const lv = prof()?.level || 'a2';
  const wordTypes = {
    kid6: ['listen-emoji', 'listen-emoji', 'speak'],
    kid: ['pick-es', 'listen-emoji', 'pick-fr', 'speak'],
    adult: lv === 'a1' ? ['pick-es', 'pick-fr', 'listen-emoji', 'speak', 'type-es'] : ['pick-es', 'pick-fr', 'type-es', 'dict-word', 'speak', 'type-es'],
  }[aud];
  const phraseTypes = {
    kid6: ['speak'],
    kid: ['tiles-fr', 'tiles-listen', 'pick-fr', 'speak'],
    adult: lv === 'a1' ? ['tiles-fr', 'tiles-listen', 'pick-fr', 'speak'] : lv === 'a2' ? ['tiles-fr', 'tiles-listen', 'dictation', 'speak', 'type-es'] : ['dictation', 'type-es', 'tiles-listen', 'speak', 'type-es'],
  }[aud];
  const fix = t => (t === 'speak' && !speakOK()) ? (aud === 'kid6' ? 'listen-emoji' : 'pick-fr') : t;
  const wt = rotate(wordTypes), pt = rotate(phraseTypes);
  const W = (w, t) => makeWordEx(fix(t || wt()), w, unit, aud);
  const Ph = (p, t) => makePhraseEx(fix(t || pt()), p, unit, aud);
  const ex = [];
  const words = unit.words;

  if (step <= 1) {
    let fresh = words.slice(step * 6, step * 6 + 6);
    const review = step === 1 ? shuffle(words.slice(0, 6)).slice(0, Math.max(0, 6 - fresh.length)) : [];
    for (let g = 0; g < fresh.length; g += 3) {
      const grp = fresh.slice(g, g + 3);
      grp.forEach(w => ex.push({ type: 'intro', item: w }));
      shuffle(grp).forEach(w => ex.push(W(w)));
      const pairPool = [...grp, ...others(words, grp[0], 4)].filter((x, i, a) => a.findIndex(y => y.es === x.es) === i).slice(0, 4);
      if (pairPool.length >= 3) ex.push({ type: 'pairs', items: pairPool, emoji: aud === 'kid6' && pairPool.every(x => x.emoji) });
    }
    shuffle([...fresh, ...review]).slice(0, 3).forEach((w, i) => ex.push(W(w, i === 0 && speakOK() ? 'speak' : undefined)));
  } else if (step === 2) {
    if (aud === 'kid6') {
      shuffle(unit.phrases).slice(0, 4).forEach(p => ex.push(Ph(p, 'speak')));
      shuffle(words.filter(w => w.emoji)).slice(0, 5).forEach(w => ex.push(W(w, 'listen-emoji')));
      ex.splice(3, 0, { type: 'pairs', items: shuffle(words.filter(w => w.emoji)).slice(0, 4), emoji: true });
    } else {
      shuffle(unit.phrases).slice(0, 6).forEach(p => ex.push(Ph(p)));
      ex.splice(3, 0, { type: 'pairs', items: shuffle(words).slice(0, 4) });
      shuffle(unit.phrases).slice(0, 2).forEach(p => ex.push(Ph(p, speakOK() ? 'speak' : undefined)));
    }
  } else {
    shuffle(words).slice(0, aud === 'kid6' ? 6 : 4).forEach(w => ex.push(W(w)));
    if (aud !== 'kid6') shuffle(unit.phrases).slice(0, 4).forEach(p => ex.push(Ph(p)));
    else shuffle(unit.phrases).slice(0, 2).forEach(p => ex.push(Ph(p, 'speak')));
    ex.push({ type: 'pairs', items: shuffle(aud === 'kid6' ? words.filter(w => w.emoji) : words).slice(0, 4), emoji: aud === 'kid6' });
    if (aud === 'adult') { ex.push(makeConjEx(unit)); ex.push(makeConjEx(unit)); }
    const intro = ex.splice(0, 1);
    return [...intro, ...shuffle(ex)];
  }
  return ex.filter(Boolean);
}

// ---------------------------------------------------------------- déroulé
export function startLesson(unitId, step) {
  const unit = unitById(unitId);
  if (!unit) return;
  sp.unlock();
  const queue = buildExercises(unit, step);
  L = { unit, step, queue, i: 0, total: queue.filter(e => e.type !== 'intro').length, good: 0, xp: 0, combo: 0, best: 0, fb: null, retried: new Set(), t0: Date.now(), done: false };
  go('lesson');
}

const cur = () => L?.queue[L.i];

function instruction(e) {
  const kid = audience() !== 'adult';
  switch (e.type) {
    case 'intro': return kid ? 'Nouveau mot ! Écoute et répète.' : 'Nouveau mot';
    case 'pick-es': return kid ? `Comment dit-on « ${clean(e.item.fr)} » ?` : 'Choisis la bonne traduction';
    case 'pick-fr': return 'Que veut dire… ?';
    case 'listen-emoji': return kid ? 'Écoute et touche la bonne image.' : 'Écoute et choisis.';
    case 'type-es': return 'Écris en espagnol';
    case 'dict-word':
    case 'dictation': return 'Écris ce que tu entends';
    case 'speak': return kid ? 'À toi ! Dis-le dans le micro.' : 'Dis-le à voix haute';
    case 'pairs': return kid ? 'Relie les paires !' : 'Associe les paires';
    case 'tiles-fr': return 'Traduis cette phrase';
    case 'tiles-listen': return 'Écoute et remets les mots dans l\'ordre';
    case 'conj': return 'Conjugue le verbe';
  }
  return '';
}

function renderLesson() {
  if (!L) return '';
  if (L.done) return renderEnd();
  const e = cur();
  const pct = Math.round((L.i / L.queue.length) * 100);
  return `<main class="lesson">
    <div class="l-top"><button class="icon" data-act="lesson-quit" aria-label="Quitter">✕</button>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${L.combo >= 3 ? `<span class="combo">🔥${L.combo}</span>` : ''}</div>
    <div class="l-body"><p class="l-instr">${audience() !== 'adult' ? `<button class="instr-say" data-act="say-instr" title="Écouter la consigne">🔊</button>` : ''}${esc(instruction(e))}</p>${body(e)}</div>
    <div class="l-foot ${L.fb ? (L.fb.ok ? 'fb-ok' : 'fb-ko') : ''}">${foot(e)}</div>
  </main>`;
}

const audioBtn = (text, big) => `<button class="${big ? 'audio-big' : 'mini'}" data-act="say" data-text="${esc(clean(text))}">🔊</button>`;
const slowMini = text => `<button class="mini" data-act="say" data-text="${esc(clean(text))}" data-slow="1">🐢</button>`;
const slowBtn = text => `<button class="audio-slow" data-act="say" data-text="${esc(clean(text))}" data-slow="1">🐢</button>`;

function body(e) {
  const locked = !!L.fb;
  switch (e.type) {
    case 'intro': return `<div class="intro-card">${e.item.emoji ? `<div class="emoji-xl">${e.item.emoji}</div>` : ''}
      <div class="intro-es">${tapWords(clean(e.item.es))} ${audioBtn(e.item.es)}${slowMini(e.item.es)}</div><div class="intro-fr">${esc(e.item.fr)}</div>
      ${speakOK() ? `<button class="btn ghost small" data-act="l-mic" data-mode="intro">🎙️ Essayer de le dire</button><div class="interim" id="interim"></div>${L.introScore ? scoreHTML(L.introScore) : ''}` : ''}</div>`;
    case 'pick-es': return `<div class="prompt-card">${e.item.emoji ? `<div class="emoji-l">${e.item.emoji}</div>` : ''}<div class="prompt-fr">${esc(e.item.fr)}</div></div>
      <div class="options">${e.options.map((o, i) => optBtn(i, esc(clean(o.es)), o.es === e.item.es, locked, e)).join('')}</div>`;
    case 'pick-fr': return `<div class="prompt-card"><div class="prompt-es">${esc(clean(e.item.es))} ${audioBtn(e.item.es)}</div></div>
      <div class="options">${e.options.map((o, i) => optBtn(i, esc(o.fr), o.fr === e.item.fr, locked, e)).join('')}</div>`;
    case 'listen-emoji': return `<div class="listen-row">${audioBtn(e.item.es, true)}${slowBtn(e.item.es)}</div>
      <div class="options emoji-grid">${e.options.map((o, i) => optBtn(i, `<span class="emoji-opt">${o.emoji}</span>`, o.es === e.item.es, locked, e)).join('')}</div>`;
    case 'type-es': return `<div class="prompt-card">${e.item.emoji ? `<div class="emoji-l">${e.item.emoji}</div>` : ''}<div class="prompt-fr">${esc(e.item.fr)}</div></div>${typeBox(locked)}`;
    case 'dict-word':
    case 'dictation': return `<div class="listen-row">${audioBtn(e.item.es, true)}${slowBtn(e.item.es)}</div>${typeBox(locked)}`;
    case 'speak': return `<div class="prompt-card">${e.item.emoji ? `<div class="emoji-l">${e.item.emoji}</div>` : ''}<div class="prompt-es">${esc(clean(e.item.es))} ${audioBtn(e.item.es)}</div>${audience() === 'kid6' ? '' : `<div class="prompt-sub">${esc(e.item.fr)}</div>`}</div>
      ${L.fb ? '' : `<div class="speak-zone"><button class="mic big ${L.listening ? 'listening' : ''}" data-act="l-mic">${L.listening ? '■' : '🎙️'}</button><div class="interim" id="interim"></div>
      ${L.tries ? `<p class="muted small">Essai ${L.tries + 1}</p>` : ''}
      <button class="btn ghost small" data-act="l-nospeak">Je ne peux pas parler maintenant</button></div>`}`;
    case 'pairs': {
      const P = L.pairs;
      const left = P.left, right = P.right;
      return `<div class="pairs">
        <div class="pcol">${left.map(x => `<button class="pbtn ${P.done.has(x.es) ? 'done' : ''} ${P.selL === x.es ? 'sel' : ''} ${P.bad === 'L' + x.es ? 'shake' : ''}" data-act="pair" data-side="L" data-k="${esc(x.es)}">${esc(clean(x.es))}</button>`).join('')}</div>
        <div class="pcol">${right.map(x => `<button class="pbtn ${P.done.has(x.es) ? 'done' : ''} ${P.selR === x.es ? 'sel' : ''} ${P.bad === 'R' + x.es ? 'shake' : ''} ${e.emoji ? 'emo' : ''}" data-act="pair" data-side="R" data-k="${esc(x.es)}">${e.emoji ? x.emoji : esc(x.fr)}</button>`).join('')}</div>
      </div>`;
    }
    case 'tiles-fr':
    case 'tiles-listen': {
      const T = L.tiles;
      return `${e.type === 'tiles-fr' ? `<div class="prompt-card"><div class="prompt-fr">${esc(e.item.fr)}</div></div>` : `<div class="listen-row">${audioBtn(e.item.es, true)}${slowBtn(e.item.es)}</div>`}
        <div class="tile-answer">${T.chosen.map(i => `<button class="tile" data-act="tile-out" data-i="${i}" ${locked ? 'disabled' : ''}>${esc(e.bank[i].t)}</button>`).join('') || '<span class="muted small">Touche les mots dans l\'ordre</span>'}</div>
        <div class="tile-bank">${e.bank.map((b, i) => `<button class="tile ${T.chosen.includes(i) ? 'used' : ''}" data-act="tile-in" data-i="${i}" ${locked || T.chosen.includes(i) ? 'disabled' : ''}>${esc(b.t)}</button>`).join('')}</div>`;
    }
    case 'conj': {
      const t = TENSES.find(x => x.id === e.tense);
      return `<div class="prompt-card"><div class="muted small">${t.label} · <i>${t.es}</i></div>
        <div class="prompt-es"><span class="pr">${PERSONS[e.person]}</span> + ${e.verb}</div><div class="prompt-sub">${esc(VERB_FR[e.verb] || '')}</div></div>
        ${e.typed ? typeBox(locked) : `<div class="options">${e.options.map((o, i) => optBtn(i, esc(o), o === e.answer, locked, e)).join('')}</div>`}`;
    }
  }
  return '';
}

function optBtn(i, html, isRight, locked, e) {
  let cls = '';
  if (locked) { if (isRight) cls = 'right'; else if (L.sel === i) cls = 'wrong'; else cls = 'dim'; }
  return `<button class="opt ${cls}" data-act="opt" data-i="${i}" ${locked ? 'disabled' : ''}>${html}</button>`;
}
function typeBox(locked) {
  return `<form class="type-zone" data-form="l-type"><textarea id="l-in" rows="2" placeholder="Écris ici…" autocomplete="off" autocapitalize="sentences" spellcheck="false" ${locked ? 'disabled' : ''}>${esc(L.typed || '')}</textarea>${locked ? '' : accentBar('l-in')}</form>`;
}
function scoreHTML(r) {
  return `<div class="score-line">${r.words.map(x => `<span class="${x.ok ? 'ok' : 'ko'}">${esc(x.w)}</span>`).join(' ')} <b>${r.pct}%</b></div>
    ${r.hints.map(h => `<p class="hint-p"><b>${esc(h.word)}</b> : ${esc(h.text)}</p>`).join('')}`;
}

function foot(e) {
  if (L.fb) {
    const f = L.fb;
    return `<div class="fb">
      <div class="fb-title">${f.ok ? pick(['¡Muy bien! 🎉', '¡Perfecto! ⭐', '¡Genial! 💪', '¡Eso es! ✨', '¡Bravo! 🌟']) : (f.title || 'Pas tout à fait…')}</div>
      ${f.html || ''}${f.note ? `<p class="fb-note">${esc(f.note)}</p>` : ''}
      <div class="fb-actions">${f.retry ? `<button class="btn" data-act="l-retry">🔁 Réessayer</button>` : ''}<button class="btn ${f.ok ? 'good' : 'primary'} big" data-act="l-next">Continuer</button></div></div>`;
  }
  if (e.type === 'intro') return `<button class="btn primary big" data-act="l-next">Continuer</button>`;
  if (['type-es', 'dict-word', 'dictation'].includes(e.type) || (e.type === 'conj' && e.typed)) return `<button class="btn primary big" data-act="l-check">Vérifier</button>`;
  if (e.type.startsWith('tiles')) return `<button class="btn primary big" data-act="l-check" ${L.tiles.chosen.length ? '' : 'disabled'}>Vérifier</button>`;
  if (e.type === 'pairs' || e.type === 'speak') return `<button class="btn ghost" data-act="l-skip">Passer</button>`;
  return '';
}

function prepare() {
  const e = cur();
  if (!e) return;
  L.fb = null; L.sel = null; L.typed = ''; L.tries = 0; L.listening = false; L.introScore = null;
  if (e.type.startsWith('tiles')) L.tiles = { chosen: [] };
  if (e.type === 'pairs') L.pairs = { left: shuffle(e.items), right: shuffle(e.items), done: new Set(), selL: null, selR: null, bad: null, errors: 0 };
}

function after() {
  const e = cur();
  if (!e || L.done) return;
  if (!L.fb && !audience().startsWith('kid')) document.getElementById('l-in')?.focus();
}

function answer(ok, { html = '', note = '', title = '', retry = false } = {}) {
  const e = cur();
  if (e.type !== 'intro') {
    if (ok) { L.good++; L.combo++; L.best = Math.max(L.best, L.combo); L.xp += 2; sound('good'); }
    else {
      L.combo = 0; sound('bad');
      if (!L.retried.has(L.i) && e.type !== 'pairs' && e.type !== 'speak') {
        L.retried.add(L.i);
        const copy = { ...e, retry: true };
        if (copy.options) copy.options = shuffle(copy.options);
        if (copy.bank) copy.bank = shuffle(copy.bank.map(b => b.t)).map((t, i) => ({ t, i }));
        L.queue.push(copy);
        L.retried.add(L.queue.length - 1);
      }
    }
  }
  L.fb = { ok, html, note, title, retry };
  render();
}

function correctHTML(es, extra = '') {
  return `<p class="fb-answer">${tapWords(clean(es))} ${audioBtn(es)}${slowMini(es)}</p>${extra}`;
}

function next() {
  sp.cancelSpeech();
  L.i++;
  L.spoken = false;
  if (L.i >= L.queue.length) return finish();
  prepare();
  render();
}

function finish() {
  L.done = true;
  const p = prof();
  const prev = S.progress[L.unit.id] || 0;
  if (L.step + 1 > prev) S.progress[L.unit.id] = L.step + 1;
  L.xp += 5;
  L.acc = Math.min(100, Math.round((L.good / Math.max(1, L.total)) * 100));
  if (p.kind === 'enfant') {
    const free = STICKERS.filter(s => !S.stickers.includes(s));
    L.sticker = free.length ? pick(free) : pick(STICKERS);
    if (free.length) S.stickers.push(L.sticker);
  }
  bump({ xp: L.xp, lessons: 1 });
  save();
  render();
  sound('win');
  confetti();
}

function renderEnd() {
  const kid = isKid();
  const mins = Math.max(1, Math.round((Date.now() - L.t0) / 60000));
  const nxt = nextLesson();
  return `<main class="lesson end">
    <div class="end-box">
      ${kid ? `<div class="sticker-win">${L.sticker}</div><h1>Bravo ${esc(prof().name)} !</h1><p>Tu as gagné un nouvel autocollant !</p>`
             : `<div class="big-emoji">${L.acc >= 80 ? '🏆' : '🎉'}</div><h1>Leçon terminée !</h1><p class="muted">${esc(L.unit.emoji + ' ' + L.unit.title)} · ${STEPS[L.step].title}</p>`}
      <div class="end-stats">
        <div><b>+${L.xp}</b><small>XP</small></div>
        <div><b>${L.acc}%</b><small>réussite</small></div>
        <div><b>${kid ? '⭐'.repeat(L.acc >= 90 ? 3 : L.acc >= 60 ? 2 : 1) : mins + ' min'}</b><small>${kid ? 'étoiles' : 'durée'}</small></div>
      </div>
      <button class="btn primary big" data-act="go" data-to="home">Continuer</button>
      ${nxt && !(nxt.unit.id === L.unit.id && nxt.step === L.step) ? `<button class="btn ghost" data-act="lesson-start" data-u="${nxt.unit.id}" data-s="${nxt.step}">Leçon suivante : ${esc(nxt.unit.emoji + ' ' + nxt.unit.title)} ›</button>` : ''}
    </div></main>`;
}

// ---------------------------------------------------------------- vérifications
function checkChoice(i) {
  const e = cur();
  L.sel = i;
  const o = e.options[i];
  let ok;
  if (e.type === 'conj') ok = o === e.answer;
  else if (e.type === 'pick-fr') ok = o.fr === e.item.fr;
  else ok = o.es === e.item.es;
  const target = e.type === 'conj' ? `${PERSONS[e.person].split('/')[0]} ${e.answer}` : e.item.es;
  answer(ok, { html: ok ? (e.type === 'listen-emoji' ? correctHTML(e.item.es, `<p class="fb-sub">${esc(e.item.fr)}</p>`) : '') : correctHTML(target, e.type !== 'conj' ? `<p class="fb-sub">${esc(e.item.fr)}</p>` : '') });
}

function checkTyped() {
  const e = cur();
  const v = (document.getElementById('l-in')?.value || '').trim();
  L.typed = v;
  if (!v) { toast('Écris ta réponse 🙂'); return; }
  const target = e.type === 'conj' ? e.answer : e.item.es;
  let r = checkWritten(target, v);
  if (!r.ok && e.type === 'conj') r = checkWritten(target, v.replace(/^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i, ''));
  const sub = e.item?.fr && e.type !== 'type-es' ? `<p class="fb-sub">${esc(e.item.fr)}</p>` : '';
  answer(r.ok, { html: r.exact ? sub : correctHTML(target, sub), note: r.ok ? r.note : (e.type === 'conj' ? '' : 'Ta réponse : « ' + v + ' »') });
}

function checkTiles() {
  const e = cur();
  const said = L.tiles.chosen.map(i => e.bank[i].t).join(' ');
  const ok = normalize(said) === normalize(e.answer.join(' '));
  answer(ok, { html: correctHTML(e.item.es, e.type === 'tiles-listen' ? `<p class="fb-sub">${esc(e.item.fr)}</p>` : '') });
}

async function listenSpeak(mode) {
  const e = cur();
  if (L.listening) { sp.stopListening(); return; }
  if (!sp.sttSupported) { toast('Le micro ne fonctionne pas sur ce navigateur.'); return; }
  sp.unlock(); sp.cancelSpeech();
  L.listening = true;
  if (mode !== 'intro') render(); else document.querySelector('[data-act="l-mic"]')?.classList.add('listening');
  let text = '';
  try {
    text = await sp.listen(persona().lang, {
      autoStopMs: 1500,
      onInterim: t => { const el = document.getElementById('interim'); if (el) el.textContent = t ? '« ' + t + ' »' : ''; },
    });
  } catch (err) {
    L.listening = false;
    if (/not-allowed/.test(err.code)) toast("Autorise l'accès au micro dans les réglages du navigateur.", 5000);
    render(); return;
  }
  L.listening = false;
  if (cur() !== e) return;
  if (mode === 'intro') {
    L.introScore = text ? compareSentences(clean(e.item.es), text) : null;
    if (L.introScore) sound(L.introScore.pct >= 70 ? 'good' : 'bad');
    render(); return;
  }
  if (!text) { toast(audience() === 'adult' ? "Je n'ai rien entendu. Réessaie !" : "Je n'ai rien entendu… Parle plus fort !"); render(); return; }
  const r = compareSentences(clean(e.item.es), text);
  const pass = audience() === 'adult' ? 75 : 60;
  L.tries++;
  if (r.pct >= pass) answer(true, { html: scoreHTML(r) });
  else if (L.tries < 3) { L.fb = { ok: false, title: 'Presque ! Écoute et réessaie 👂', html: scoreHTML(r) + correctHTML(e.item.es), retry: true }; sound('bad'); render(); }
  else answer(false, { html: scoreHTML(r) + correctHTML(e.item.es), note: 'Ce n\'est pas grave, on le retravaillera.' });
}

// ---------------------------------------------------------------- actions
ACT['say-instr'] = () => { const e = cur(); if (e) sayFr(e.type === 'pick-es' ? `Comment dit-on : ${clean(e.item.fr)} ?` : instruction(e)); };
ACT['lesson-start'] = b => startLesson(b.dataset.u, +b.dataset.s);
ACT['lesson-today'] = () => { const n = nextLesson(); startLesson(n.unit.id, n.step); };
ACT['lesson-quit'] = () => {
  if (L && L.i > 1 && !L.done && !confirm('Quitter la leçon ? Ta progression dans cette leçon sera perdue.')) return;
  sp.cancelSpeech(); sp.abortListening(); L = null; go('home');
};
ACT.opt = b => { if (!L.fb) checkChoice(+b.dataset.i); };
ACT['l-check'] = () => { const e = cur(); if (e.type.startsWith('tiles')) checkTiles(); else checkTyped(); };
ACT['l-next'] = () => next();
ACT['l-skip'] = () => { const e = cur(); if (e.type === 'speak') noSpeakUntil = 0; next(); };
ACT['l-retry'] = () => { L.fb = null; render(); };
ACT['l-mic'] = b => listenSpeak(b.dataset.mode);
ACT['l-nospeak'] = () => {
  noSpeakUntil = Date.now() + 15 * 60000;
  toast('OK, pas d\'exercices de prononciation pendant 15 minutes.');
  L.queue = L.queue.map((x, k) => (k > L.i && x.type === 'speak') ? { ...x, type: 'pick-fr', options: shuffle([x.item, ...others(L.unit.words.some(w => w.es === x.item.es) ? L.unit.words : L.unit.phrases, x.item, 3, 'fr')]) } : x);
  next();
};
ACT['tile-in'] = b => { L.tiles.chosen.push(+b.dataset.i); render(); };
ACT['tile-out'] = b => { L.tiles.chosen = L.tiles.chosen.filter(i => i !== +b.dataset.i); render(); };
ACT.pair = b => {
  const P = L.pairs, e = cur(), k = b.dataset.k, side = b.dataset.side;
  if (P.done.has(k)) return;
  P.bad = null;
  if (side === 'L') P.selL = k; else P.selR = k;
  if (P.selL && P.selR) {
    if (P.selL === P.selR) { P.done.add(k); sound('good'); }
    else { P.bad = side + k; P.errors++; sound('bad'); }
    P.selL = P.selR = null;
  }
  render();
  if (P.done.size === e.items.length) setTimeout(() => answer(P.errors <= 1, { note: P.errors > 1 ? `${P.errors} erreurs, on y retravaillera.` : '' }), 350);
};
FORMS['l-type'] = () => checkTyped();

// ---------------------------------------------------------------- écran parcours
export function parcoursHTML() {
  const units = unitsFor(prof());
  const nxt = nextLesson();
  return `<div class="path">${units.map(u => {
    const d = unitDone(u);
    return `<div class="unit ${d >= STEPS.length ? 'complete' : ''} ${nxt.unit.id === u.id ? 'current' : ''}">
      <div class="unit-head"><span class="unit-emoji">${u.emoji}</span><div><b>${esc(u.title)}</b><small>${d}/${STEPS.length} étapes</small></div></div>
      <div class="steps">${STEPS.map(s => `<button class="step ${s.id < d ? 'done' : ''} ${s.id === d ? 'next' : ''}" data-act="lesson-start" data-u="${u.id}" data-s="${s.id}" title="${esc(s.title)}">${s.id < d ? '✓' : s.emoji}<small>${esc(s.title)}</small></button>`).join('')}</div>
    </div>`;
  }).join('')}</div>`;
}

SCREENS.lesson = {
  render: () => renderLesson(),
  after: () => after(),
  leave: () => { sp.cancelSpeech(); sp.abortListening(); },
};
SCREENS.parcours = {
  render: () => `<main class="parcours"><div class="par-head"><h1>Leçons</h1><button class="btn small" data-act="go" data-to="conj">🔤 Conjugaison</button></div><p class="muted">5 minutes par jour suffisent. Chaque thème a 4 étapes : deux pour les mots, une pour les phrases, un défi.</p>${parcoursHTML()}</main>${nav()}`,
};

export function lessonStarted() { return !!L; }
export { prepare as _prepare };

// Le premier exercice doit être préparé avant l'affichage.
const _go = SCREENS.lesson.render;
SCREENS.lesson.render = () => { if (L && !L.prepared) { L.prepared = true; prepare(); } return _go(); };
