// Onglet Traduire : une phrase en français → sa traduction en espagnol, à écouter avec le bouton 🔊.
import { S, SCREENS, ACT, FORMS, render, esc, uid, save, prof, persona, toast, tapWords, nav, store, addCarnet, accentBar, go } from './core.js';
import * as ai from './ai.js';
import * as sp from './speech.js';

const T = { from: 'fr', busy: false, result: null, draft: '', listening: false };
const hKey = () => 'p:' + S.pid + ':translations';
const history = () => store.get(hKey(), []);
const modelList = () => [...new Set([S.settings.model, ...(S.settings.models || []), ...ai.FALLBACK_MODELS].filter(Boolean))];

function esSide(r) { return r.from === 'fr' ? r.out : r.src; }
function frSide(r) { return r.from === 'fr' ? r.src : r.out; }

function resultCard(r) {
  const es = esSide(r), fr = frSide(r);
  const saved = S.carnet.some(c => c.es.trim().toLowerCase() === es.trim().toLowerCase());
  return `<section class="tr-card">
    <p class="tr-lab">🇫🇷 Français</p><p class="tr-fr">${esc(fr)}</p>
    <p class="tr-lab">🇪🇸 Espagnol</p><p class="tr-es">${tapWords(es)}</p>
    <div class="tr-actions">
      <button class="btn primary" data-act="say" data-text="${esc(es)}">🔊 Écouter</button>
      <button class="btn" data-act="say" data-text="${esc(es)}" data-slow="1">🐢 Lentement</button>
      <button class="btn ${saved ? 'saved' : ''}" data-act="tr-save" ${saved ? 'disabled' : ''}>${saved ? '★ Au carnet' : '☆ Carnet'}</button>
      <button class="btn" data-act="tr-copy">📋</button>
    </div>
    ${r.note ? `<p class="tr-note">💡 ${esc(r.note)}</p>` : ''}
    <p class="muted small">Touche un mot pour l'écouter seul.</p>
  </section>`;
}

SCREENS.translate = {
  render: () => {
    const h = history();
    const fromFr = T.from === 'fr';
    return `<main class="translate">
      <h1>Traduire</h1>
      <button class="tr-dir" data-act="tr-swap">${fromFr ? '🇫🇷 Français <b>→</b> 🇪🇸 Espagnol' : '🇪🇸 Espagnol <b>→</b> 🇫🇷 Français'} <span>⇄</span></button>
      ${S.settings.apiKey ? '' : `<div class="warn">La traduction utilise l'IA Gemini : ajoute ta clé dans les <a href="#" data-act="go" data-to="settings">réglages</a>.</div>`}
      <form class="tr-form" data-form="tr">
        <textarea id="tr-in" rows="3" placeholder="${fromFr ? 'Écris une phrase en français…' : 'Escribe una frase en español…'}" spellcheck="true">${esc(T.draft)}</textarea>
        ${fromFr ? '' : accentBar('tr-in')}
        <div class="tr-row">
          ${sp.sttSupported ? `<button type="button" class="icon ${T.listening ? 'rec' : ''}" data-act="tr-mic" title="Dicter">🎙️</button>` : ''}
          <button class="btn primary big" type="submit" ${T.busy ? 'disabled' : ''}>${T.busy ? 'Traduction…' : 'Traduire'}</button>
        </div>
      </form>
      ${T.result ? resultCard(T.result) : ''}
      ${h.length ? `<h2 class="section">Mes traductions</h2><ul class="tr-hist">${h.map(r => `
        <li><button class="tr-h-main" data-act="tr-open" data-id="${r.id}"><b>${esc(esSide(r))}</b><small>${esc(frSide(r))}</small></button>
        <button class="mini" data-act="say" data-text="${esc(esSide(r))}">🔊</button><button class="mini del" data-act="tr-del" data-id="${r.id}">✕</button></li>`).join('')}</ul>` : ''}
    </main>${nav()}`;
  },
  after: () => {
    const el = document.getElementById('tr-in');
    el?.addEventListener('input', () => { T.draft = el.value; });
    el?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); FORMS.tr(); } });
  },
};

FORMS.tr = async () => {
  const text = (document.getElementById('tr-in')?.value || '').trim();
  if (!text || T.busy) return;
  if (!S.settings.apiKey) { toast('Ajoute ta clé Gemini dans les réglages 🙂'); go('settings'); return; }
  T.draft = text; T.busy = true; render();
  try {
    const { translation, note } = await ai.translate({ key: S.settings.apiKey, models: modelList(), text, from: T.from, lang: persona().lang });
    if (!translation) throw new Error('Pas de traduction, réessaie.');
    const r = { id: uid(), from: T.from, src: text, out: translation, note, date: Date.now() };
    T.result = r;
    const h = history().filter(x => x.src.toLowerCase() !== text.toLowerCase());
    store.set(hKey(), [r, ...h].slice(0, 60));
    T.draft = '';
  } catch (e) { toast('❌ ' + (e.message || e), 4500); }
  T.busy = false;
  render();
};
ACT['tr-swap'] = () => { T.from = T.from === 'fr' ? 'es' : 'fr'; T.draft = ''; render(); };
ACT['tr-open'] = b => { T.result = history().find(r => r.id === b.dataset.id) || null; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
ACT['tr-del'] = b => { store.set(hKey(), history().filter(r => r.id !== b.dataset.id)); if (T.result?.id === b.dataset.id) T.result = null; render(); };
ACT['tr-save'] = () => { const r = T.result; if (!r) return; addCarnet({ type: 'phrase', es: esSide(r), fr: frSide(r), note: r.note || '' }); save(); toast('★ Ajouté au carnet, pour le réviser'); render(); };
ACT['tr-copy'] = async () => { try { await navigator.clipboard.writeText(esSide(T.result)); toast('📋 Copié'); } catch { toast('Copie impossible sur ce téléphone.'); } };
ACT['tr-mic'] = async () => {
  if (T.listening) { sp.stopListening(); return; }
  sp.unlock(); sp.cancelSpeech();
  T.listening = true; render();
  let text = '';
  try { text = await sp.listen(T.from === 'fr' ? 'fr-FR' : persona().lang, { autoStopMs: 1500 }); } catch (e) { toast('Micro : ' + (e.code || e.message)); }
  T.listening = false;
  if (text) T.draft = ((document.getElementById('tr-in')?.value || T.draft) + ' ' + text).trim();
  render();
};
