// Voix IA naturelle (modèles Gemini « TTS »), avec cache sur le téléphone.
// En cas d'échec, l'appelant revient à la voix du téléphone.
import * as sp from './speech.js';

const API = 'https://generativelanguage.googleapis.com/v1beta';

export const AI_VOICES = [
  { id: 'Kore', label: 'Kore (femme, posée)' },
  { id: 'Aoede', label: 'Aoede (femme, légère)' },
  { id: 'Leda', label: 'Leda (femme, jeune)' },
  { id: 'Zephyr', label: 'Zephyr (femme, lumineuse)' },
  { id: 'Puck', label: 'Puck (homme, enjoué)' },
  { id: 'Charon', label: 'Charon (homme, grave)' },
  { id: 'Orus', label: 'Orus (homme, ferme)' },
  { id: 'Fenrir', label: 'Fenrir (homme, dynamique)' },
];
export const DEFAULT_VOICE = { lucia: 'Kore', mateo: 'Puck', valentina: 'Leda' };

export class TTSError extends Error { constructor(m, status) { super(m); this.status = status; } }

/** Choisit les modèles TTS disponibles : les « lite » (plus rapides) d'abord, les plus récents d'abord. */
export function rankTTS(names) {
  const v = n => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  return names.filter(n => /tts/i.test(n) && /flash/i.test(n))
    .sort((a, b) => (v(b) + (/lite/.test(b) ? 0.5 : 0) - (/preview/.test(b) ? 0.2 : 0)) - (v(a) + (/lite/.test(a) ? 0.5 : 0) - (/preview/.test(a) ? 0.2 : 0)));
}

// ---------------------------------------------------------------- cache (IndexedDB)
let dbp;
function db() {
  dbp ||= new Promise(res => {
    try {
      const r = indexedDB.open('hablemos-voix', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('a');
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
async function cacheGet(k) {
  const d = await db(); if (!d) return null;
  return new Promise(res => { try { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch { res(null); } });
}
async function cachePut(k, blob) {
  const d = await db(); if (!d) return;
  try { d.transaction('a', 'readwrite').objectStore('a').put(blob, k); } catch {}
}

// ---------------------------------------------------------------- audio
// Les anciens modèles renvoient du son brut (PCM 16 bits), les nouveaux un fichier WAV complet
// (en-tête + son + bloc de métadonnées à la fin). Lire ces octets en trop comme du son produit un
// grésillement : on n'extrait donc que la partie « son », puis on adoucit le début et la fin.
const tag = (u8, o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
function extractPCM(u8, rate = 24000) {
  for (let depth = 0; depth < 3 && u8.length > 12 && tag(u8, 0) === 'RIFF' && tag(u8, 8) === 'WAVE'; depth++) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let off = 12, data = null;
    while (off + 8 <= u8.length) {
      const id = tag(u8, off);
      let size = dv.getUint32(off + 4, true);
      const st = off + 8;
      if (id === 'fmt ' && st + 8 <= u8.length) rate = dv.getUint32(st + 4, true) || rate;
      if (id === 'data') {
        if (!size || size === 0xFFFFFFFF || st + size > u8.length) size = u8.length - st;
        data = u8.subarray(st, st + size);
        break;
      }
      off = st + size + (size & 1);
    }
    if (!data) break;
    u8 = data; // si le son contient lui-même un WAV (anciennes copies en cache), on recommence
  }
  return { pcm: u8.subarray(0, u8.length - (u8.length % 2)), rate };
}

function buildWav(pcmBytes, rate) {
  const n = pcmBytes.length;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n, true);
  new Uint8Array(buf, 44).set(pcmBytes);
  // Fondu : 10 ms au début, 60 ms à la fin, pour supprimer tout clic résiduel.
  const smp = new Int16Array(buf, 44, n / 2);
  const fi = Math.min(smp.length, Math.round(rate * 0.01)), fo = Math.min(smp.length, Math.round(rate * 0.06));
  for (let i = 0; i < fi; i++) smp[i] = Math.round(smp[i] * (i / fi));
  for (let i = 0; i < fo; i++) { const k = smp.length - 1 - i; smp[k] = Math.round(smp[k] * (i / fo)); }
  return new Blob([buf], { type: 'audio/wav' });
}

function b64bytes(b64) { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; }

async function cleanBlob(blob) {
  const u8 = new Uint8Array(await blob.arrayBuffer());
  const { pcm, rate } = extractPCM(u8);
  return buildWav(pcm.slice(), rate);
}

async function synth({ key, models, voice, lang, text }) {
  let last;
  for (const model of models.slice(0, 2)) {
    const body = (withLang) => ({
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } }, ...(withLang ? { languageCode: lang } : {}) },
      },
    });
    for (const withLang of [true, false]) {
      let r;
      try {
        r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body(withLang)),
        });
      } catch { throw new TTSError('réseau', 0); }
      if (r.ok) {
        const j = await r.json();
        const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
        if (!part) { last = new TTSError('pas d\'audio', 500); break; }
        const rate = +((part.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1] || 24000;
        const { pcm, rate: r2 } = extractPCM(b64bytes(part.inlineData.data), rate);
        return buildWav(pcm.slice(), r2);
      }
      last = new TTSError('HTTP ' + r.status, r.status);
      if (r.status === 400 && withLang) continue; // la langue n'est peut-être pas acceptée : réessayer sans
      break;
    }
    if (last && [401, 403].includes(last.status)) break;
  }
  throw last || new TTSError('inconnu', 0);
}

let current = null;
export function stopAI() {
  if (current) { try { current.pause(); } catch {} current.onended?.(); current = null; }
}
sp.hooks.onCancel = stopAI;

/** Lit un texte avec la voix IA. Résout à la fin de la lecture ; rejette si la voix IA n'est pas disponible. */
export async function aiSpeak(text, { key, models, voice, lang = 'es-ES', rate = 1 }) {
  const clean = String(text).replace(/[«»"*_]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  const k = voice + '|' + lang + '|' + clean;
  let blob = await cacheGet(k);
  if (!blob) {
    blob = await synth({ key, models, voice, lang, text: clean });
    cachePut(k, blob);
  }
  blob = await cleanBlob(blob); // corrige aussi les sons gardés en cache avant ce correctif
  sp.cancelSpeech();
  const url = URL.createObjectURL(blob);
  const a = new Audio(url);
  a.preservesPitch = true;
  a.playbackRate = Math.max(0.5, Math.min(1.5, rate));
  current = a;
  await new Promise((res, rej) => {
    const done = () => { URL.revokeObjectURL(url); if (current === a) current = null; res(); };
    a.onended = done;
    a.onerror = () => { URL.revokeObjectURL(url); rej(new TTSError('lecture', 0)); };
    a.play().catch(err => { URL.revokeObjectURL(url); rej(new TTSError('lecture bloquée', 0)); });
  });
}
