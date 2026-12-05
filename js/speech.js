// Voix : reconnaissance vocale et synthèse vocale intégrées au navigateur (gratuites).

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const sttSupported = !!SR;
export const ttsSupported = 'speechSynthesis' in window;

let current = null;
let voices = [];

function loadVoices() { try { voices = speechSynthesis.getVoices() || []; } catch { voices = []; } }
if (ttsSupported) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

/** Écoute une phrase. Résout avec le texte reconnu ('' si rien). */
export function listen(lang, { onInterim } = {}) {
  abortListening();
  return new Promise((resolve, reject) => {
    if (!SR) return reject(Object.assign(new Error('unsupported'), { code: 'unsupported' }));
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = '', lastHeard = '', settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      if (current === rec) current = null;
      resolve((finalText || lastHeard).trim());
    };
    rec.onresult = e => {
      let fin = '', interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
      }
      if (fin) finalText = fin;
      lastHeard = (fin + ' ' + interim).trim();
      onInterim && onInterim(lastHeard);
    };
    rec.onerror = e => {
      if (['no-speech', 'aborted', 'network-retry'].includes(e.error)) return done();
      if (settled) return;
      settled = true;
      if (current === rec) current = null;
      reject(Object.assign(new Error(e.error), { code: e.error }));
    };
    rec.onend = done;
    current = rec;
    try { rec.start(); } catch (err) { settled = true; current = null; reject(err); }
  });
}

export function isListening() { return !!current; }
/** Termine l'écoute en gardant ce qui a été dit. */
export function stopListening() { try { current && current.stop(); } catch {} }
/** Annule l'écoute. */
export function abortListening() { try { current && current.abort(); } catch {} current = null; }

export function getVoices(lang) {
  loadVoices();
  const base = lang.slice(0, 2).toLowerCase();
  return voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(base));
}

function scoreVoice(v, lang) {
  let s = 0;
  const vl = v.lang.replace('_', '-').toLowerCase();
  if (vl === lang.toLowerCase()) s += 4;
  if (lang === 'es-MX' && /es-(us|419|mx)/.test(vl)) s += 2;
  if (/(google|neural|natural|premium|enhanced|siri|mónica|monica|paulina|jorge|helena|laura|elvira|dalia)/i.test(v.name)) s += 2;
  if (/(compact|eloquence|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy)/i.test(v.name)) s -= 3;
  return s;
}

export function pickVoice(lang, preferredURI) {
  const list = getVoices(lang);
  if (preferredURI) { const v = list.find(x => x.voiceURI === preferredURI); if (v) return v; }
  return list.sort((a, b) => scoreVoice(b, lang) - scoreVoice(a, lang))[0] || null;
}

let unlocked = false;
/** Sur iPhone, la voix doit être « débloquée » par un premier geste de l'utilisateur. */
export function unlock() {
  if (unlocked || !ttsSupported) return;
  unlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
}

export function cancelSpeech() { try { ttsSupported && speechSynthesis.cancel(); } catch {} }
export function isSpeaking() { return ttsSupported && speechSynthesis.speaking; }

/** Lit un texte à voix haute. Résout à la fin de la lecture. */
export function speak(text, { lang = 'es-ES', rate = 1, voiceURI } = {}) {
  return new Promise(resolve => {
    if (!ttsSupported || !text) return resolve();
    const clean = String(text).replace(/[«»"*_]/g, '').replace(/\s+/g, ' ').trim();
    cancelSpeech();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = lang;
    u.rate = rate;
    const v = pickVoice(lang, voiceURI);
    if (v) u.voice = v;
    let finished = false;
    const fin = () => { if (finished) return; finished = true; clearTimeout(t); resolve(); };
    const t = setTimeout(fin, 3000 + (clean.length * 95) / rate);
    u.onend = fin;
    u.onerror = fin;
    setTimeout(() => { try { speechSynthesis.speak(u); } catch { fin(); } }, 40);
  });
}
