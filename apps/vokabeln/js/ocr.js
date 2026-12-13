// Foto einer Vokabelliste -> Paare aus Englisch und Deutsch.
// Die Texterkennung (Tesseract) läuft komplett auf dem Handy, ohne Internet-Dienst.

const VENDOR = new URL('../vendor/tesseract/', import.meta.url).href;

let workerPromise = null;
let fortschrittMelden = () => {};

function skriptLaden(src) {
  return new Promise((ok, fehler) => {
    if (window.Tesseract) return ok();
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => fehler(new Error('Texterkennung konnte nicht geladen werden.'));
    document.head.append(s);
  });
}

async function worker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      await skriptLaden(VENDOR + 'tesseract.min.js');
      return window.Tesseract.createWorker(['eng', 'deu'], 1, {
        workerPath: VENDOR + 'worker.min.js',
        corePath: VENDOR + 'core/',
        langPath: VENDOR + 'lang',
        workerBlobURL: false,
        logger: m => {
          if (m.status === 'recognizing text') fortschrittMelden('Lese Wörter …', m.progress);
          else if (/load|initializ/.test(m.status)) fortschrittMelden('Bereite Texterkennung vor …', m.progress);
        }
      });
    })().catch(e => { workerPromise = null; throw e; });
  }
  return workerPromise;
}

// Bild verkleinern, in Graustufen umwandeln und den Kontrast anheben
export async function bildVorbereiten(datei) {
  let quelle;
  try {
    quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  } catch (e) {
    quelle = await new Promise((ok, fehler) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => fehler(new Error('Das Bild konnte nicht geöffnet werden.'));
      img.src = URL.createObjectURL(datei);
    });
  }
  const max = 2200;
  const faktor = Math.min(1, max / Math.max(quelle.width, quelle.height));
  const w = Math.round(quelle.width * faktor);
  const h = Math.round(quelle.height * faktor);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(quelle, 0, 0, w, h);
  const daten = ctx.getImageData(0, 0, w, h);
  const p = daten.data;
  // Helligkeitsbereich bestimmen (1 % / 99 %), dann strecken
  const hist = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) {
    const g = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0;
    p[i] = g; hist[g]++;
  }
  const n = w * h;
  let lo = 0, hi = 255, acc = 0;
  for (let g = 0; g < 256; g++) { acc += hist[g]; if (acc > n * 0.01) { lo = g; break; } }
  acc = 0;
  for (let g = 255; g >= 0; g--) { acc += hist[g]; if (acc > n * 0.01) { hi = g; break; } }
  const spanne = Math.max(1, hi - lo);
  for (let i = 0; i < p.length; i += 4) {
    const g = Math.max(0, Math.min(255, ((p[i] - lo) * 255) / spanne));
    p[i] = p[i + 1] = p[i + 2] = g;
  }
  ctx.putImageData(daten, 0, 0);
  return canvas;
}

export async function erkennen(datei, onFortschritt) {
  fortschrittMelden = onFortschritt || (() => {});
  fortschrittMelden('Bild wird vorbereitet …', 0);
  const canvas = await bildVorbereiten(datei);
  const w = await worker();
  fortschrittMelden('Lese Wörter …', 0);
  // rotateAuto: schiefe Fotos werden vor dem Lesen gerade gedreht
  const { data } = await w.recognize(canvas, { rotateAuto: true }, { blocks: true, text: true });
  const woerter = [];
  for (const block of data.blocks || []) {
    for (const absatz of block.paragraphs || []) {
      for (const zeile of absatz.lines || []) {
        for (const wort of zeile.words || []) {
          const text = (wort.text || '').trim();
          if (!text || wort.confidence < 20) continue;
          woerter.push({ text, x0: wort.bbox.x0, x1: wort.bbox.x1, y0: wort.bbox.y0, y1: wort.bbox.y1 });
        }
      }
    }
  }
  return paareBilden(woerter, canvas.width);
}

// ---------- Aus Wörtern mit Position Vokabelpaare bauen ----------

function median(werte) {
  if (!werte.length) return 0;
  const s = [...werte].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const LAUTSCHRIFT = /[\[\]ˈˌəɪʊæʌɒɔːθðʃʒŋɜɑ]/;

function istLautschrift(text) {
  const t = text.trim();
  return LAUTSCHRIFT.test(t) || /^\/.*\/?$/.test(t) || /^[\[{]/.test(t) || /[\]}]$/.test(t);
}

// Lautschrift in eckigen/geschweiften Klammern oder /.../ aus einem Text entfernen
function ohneLautschrift(text) {
  return text.replace(/\[[^\]]*\]?/g, ' ').replace(/\{[^}]*\}?/g, ' ').replace(/\/[^/]+\//g, ' ');
}

function aufraeumen(text) {
  return text
    .replace(/^[\s\-–•·*>»|]+/, '')
    .replace(/[\s\-–•·*|]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const DE_WOERTER = new Set(['der', 'die', 'das', 'ein', 'eine', 'sich', 'und', 'nicht', 'mit', 'von', 'zu', 'ist', 'auf', 'für', 'etw', 'jdn', 'jdm', 'jemand']);
const EN_WOERTER = new Set(['the', 'to', 'a', 'an', 'of', 'and', 'is', 'it', 'you', 'my', 'your', 'with', 'at', 'on', 'for', 'sth', 'sb', 'something', 'somebody', 'be', 'are']);

function deutschPunkte(text) {
  let p = 0;
  if (/[äöüßÄÖÜ]/.test(text)) p += 3;
  const worte = text.toLowerCase().split(/[\s,;()]+/).filter(Boolean);
  for (const w of worte) {
    if (DE_WOERTER.has(w)) p += 2;
    if (EN_WOERTER.has(w)) p -= 2;
  }
  if (/(ung|keit|heit|chen|lich|isch)\b/i.test(text)) p += 1;
  if (/(tion|ing|ly|ful|ous)\b/i.test(text)) p -= 1;
  return p;
}

export function paareBilden(woerter, bildBreite) {
  if (!woerter.length) return [];
  const hoehe = median(woerter.map(w => w.y1 - w.y0)) || 20;

  // 1. Wörter zu Zeilen gruppieren (nach senkrechter Mitte)
  const sortiert = [...woerter].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1));
  const zeilen = [];
  for (const w of sortiert) {
    const mitte = (w.y0 + w.y1) / 2;
    const zeile = zeilen[zeilen.length - 1];
    if (zeile && Math.abs(mitte - zeile.mitte) < hoehe * 0.6) {
      zeile.woerter.push(w);
      zeile.mitte = (zeile.mitte * (zeile.woerter.length - 1) + mitte) / zeile.woerter.length;
    } else {
      zeilen.push({ mitte, woerter: [w] });
    }
  }

  // 2. Jede Zeile an großen Lücken in Spalten-Stücke teilen
  const luecke = Math.max(hoehe * 2.2, bildBreite * 0.035);
  for (const z of zeilen) {
    z.woerter.sort((a, b) => a.x0 - b.x0);
    z.stuecke = [];
    let akt = null;
    for (const w of z.woerter) {
      if (akt && w.x0 - akt.x1 < luecke) {
        akt.text += ' ' + w.text;
        akt.x1 = w.x1;
      } else {
        akt = { text: w.text, x0: w.x0, x1: w.x1 };
        z.stuecke.push(akt);
      }
    }
    z.stuecke = z.stuecke
      .map(s => ({ ...s, text: aufraeumen(s.text) }))
      .filter(s => s.text && /[A-Za-zÄÖÜäöüß]/.test(s.text));
  }

  // 3. Wo beginnt die rechte Spalte?
  const rechtsStarts = zeilen.filter(z => z.stuecke.length >= 2).map(z => z.stuecke[z.stuecke.length - 1].x0);
  const grenze = rechtsStarts.length ? median(rechtsStarts) - luecke : bildBreite * 0.5;

  // 4. Paare bilden
  const paare = [];
  for (const z of zeilen) {
    const st = z.stuecke;
    if (!st.length) continue;
    if (st.length === 1) {
      const s = st[0];
      // Überschrift oder Seitenzahl? ("Unit 3", "Vocabulary", "S. 12")
      const anzahlWorte = s.text.split(' ').length;
      if (/\d/.test(s.text) && anzahlWorte <= 5) continue;
      if (/^(unit|vocabulary|vocab|words|wortschatz|wörter|lektion|chapter|kapitel|page|seite)\b/i.test(s.text) && anzahlWorte <= 5) continue;
      const vorher = paare[paare.length - 1];
      if (s.x0 > grenze) {
        // Umbruch der deutschen Spalte -> an das vorige Paar anhängen
        if (vorher && vorher.de) vorher.de += ' ' + s.text;
        else if (vorher) vorher.de = s.text;
        else paare.push({ en: '', de: s.text, notiz: '' });
      } else if (vorher && !vorher.de && vorher.en) {
        vorher.en += ' ' + s.text;
      } else {
        paare.push({ en: s.text, de: '', notiz: '' });
      }
      continue;
    }
    const links = st[0].text;
    const rechts = st[st.length - 1].text;
    const mitte = st.slice(1, -1).map(s => s.text).filter(t => !istLautschrift(t));
    paare.push({ en: links, de: rechts, notiz: mitte.join(' ') });
  }

  // 5. Lautschrift aus den Wörtern entfernen, Sprachen prüfen
  for (const p of paare) {
    p.en = aufraeumen(ohneLautschrift(p.en).split(' ').filter(t => !istLautschrift(t)).join(' '));
    p.de = aufraeumen(ohneLautschrift(p.de).split(' ').filter(t => !istLautschrift(t)).join(' '));
    if (p.en && p.de && deutschPunkte(p.en) - deutschPunkte(p.de) >= 2) {
      [p.en, p.de] = [p.de, p.en];
    }
  }
  return paare.filter(p => p.en || p.de);
}
