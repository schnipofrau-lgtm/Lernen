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

function drehen(canvas, grad) {
  if (!grad) return canvas;
  const c = document.createElement('canvas');
  const quer = grad % 180 !== 0;
  c.width = quer ? canvas.height : canvas.width;
  c.height = quer ? canvas.width : canvas.height;
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((grad * Math.PI) / 180);
  ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
  return c;
}

function verkleinern(canvas, max) {
  const f = Math.min(1, max / Math.max(canvas.width, canvas.height));
  if (f === 1) return canvas;
  const c = document.createElement('canvas');
  c.width = Math.round(canvas.width * f);
  c.height = Math.round(canvas.height * f);
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  return c;
}

function woerterAus(data) {
  const woerter = [];
  for (const block of data.blocks || []) {
    for (const absatz of block.paragraphs || []) {
      for (const zeile of absatz.lines || []) {
        for (const wort of zeile.words || []) {
          const text = (wort.text || '').trim();
          if (!text) continue;
          woerter.push({ text, conf: wort.confidence, x0: wort.bbox.x0, x1: wort.bbox.x1, y0: wort.bbox.y0, y1: wort.bbox.y1 });
        }
      }
    }
  }
  return woerter;
}

// Wie gut lesbar ist ein Ergebnis? Viele sicher erkannte, echte Wörter = gut
function lesbarkeit(woerter) {
  return woerter
    .filter(w => w.conf >= 60 && /^[(]?[A-Za-zÄÖÜäöüß]{3,}/.test(w.text))
    .reduce((s, w) => s + w.text.length, 0);
}

// Liegt das Foto quer? Kurz in drei Richtungen probelesen und die beste nehmen.
async function richtungFinden(w, canvas) {
  const klein = verkleinern(canvas, 1400);
  let beste = { grad: 0, punkte: -1 };
  for (const grad of [0, 90, 270, 180]) {
    fortschrittMelden('Finde heraus, wie das Foto liegt …', [0.1, 0.3, 0.5, 0.7][[0, 90, 270, 180].indexOf(grad)]);
    const { data } = await w.recognize(drehen(klein, grad), {}, { blocks: true, text: false });
    const woerter = woerterAus(data);
    const punkte = lesbarkeit(woerter);
    if (punkte > beste.punkte) beste = { grad, punkte };
    // Gerade Fotos mit gut lesbarem Text: nicht weiter probieren
    if (grad === 0 && woerter.length >= 12) {
      const sicher = woerter.filter(x => x.conf >= 70).length / woerter.length;
      if (sicher > 0.7) break;
    }
  }
  return beste.grad;
}

export async function erkennen(datei, onFortschritt) {
  fortschrittMelden = onFortschritt || (() => {});
  fortschrittMelden('Bild wird vorbereitet …', 0);
  const vorbereitet = await bildVorbereiten(datei);
  const w = await worker();
  const grad = await richtungFinden(w, vorbereitet);
  const canvas = drehen(vorbereitet, grad);
  fortschrittMelden('Lese Wörter …', 0);
  // rotateAuto: leicht schiefe Fotos werden vor dem Lesen gerade gedreht
  const { data } = await w.recognize(canvas, { rotateAuto: true }, { blocks: true, text: false });
  const woerter = woerterAus(data).filter(x => x.conf >= 20);
  window.__ocrWoerter = woerter; // zur Fehlersuche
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
  return LAUTSCHRIFT.test(t) || /^\/.+\/?$/.test(t) || /^[\[{|]/.test(t) || /[\]}|]$/.test(t) ||
    /^[a-z]*['ː:][a-z]+[a-z:ː']*$/i.test(t) && !/'(s|t|ll|re|ve|d|m)$/i.test(t);
}

// Lautschrift in eckigen/geschweiften Klammern oder /.../ aus einem Text entfernen
function ohneLautschrift(text) {
  return text.replace(/\[[^\]]*\]?/g, ' ').replace(/\{[^}]*\}?/g, ' ').replace(/\/[^/]+\//g, ' ');
}

function aufraeumen(text) {
  return text
    .replace(/^[\s\-–•·*>»|]+/, '')
    .replace(/(\s[\-–]|[\s–•·*|])+$/, '')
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
  if (/(ung|keit|heit|chen|lich|isch|schaft|tik)\b/i.test(text)) p += 1;
  // Deutsche Nomen beginnen groß, englische Stichwörter meist klein
  const grossAnfang = worte.length && /^[A-ZÄÖÜ]/.test(text.replace(/^[(\s]+/, '')) && !/^I\b/.test(text);
  if (grossAnfang && worte.length <= 6) p += 1.5;
  if (/(tion|ing|ly|ful|ous)\b/i.test(text)) p -= 1;
  return p;
}

// Seitenangaben wie "p.26", "S. 12" oder reine Zahlen gehören nicht zu den Vokabeln
function istSeitenangabe(text) {
  return /^(p|s|pp|seite|page)\.?\d*$/i.test(text) || /^\d+[,:]?$/.test(text);
}

const UEBERSCHRIFT = /^(unit|vocabulary|vocab|words|wortschatz|wörter|wörterverzeichnis|lektion|chapter|kapitel|page|seite)\b/i;

export function paareBilden(woerterRoh, bildBreite) {
  // Seitenzahlen und "p.26" vorab entfernen ("p." + "26" kann auch getrennt erkannt werden)
  const woerter = woerterRoh.filter((w, i) => {
    if (istSeitenangabe(w.text)) return false;
    const vor = woerterRoh[i - 1];
    if (/^\d+$/.test(w.text) && vor && /^(p|s|pp)\.$/i.test(vor.text)) return false;
    return true;
  });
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

  // 2. Jede Zeile an großen Lücken in Stücke teilen
  const luecke = Math.max(hoehe * 2.2, bildBreite * 0.03);
  const alleStuecke = [];
  for (const z of zeilen) {
    z.woerter.sort((a, b) => a.x0 - b.x0);
    z.stuecke = [];
    let akt = null;
    for (const w of z.woerter) {
      // Nach einer Lautschrift wie [ˈtreɪnɪŋ kɔːs] beginnt oft direkt die deutsche Spalte
      const nachLautschrift = akt && /[\]}|]$/.test(akt.text) && /\[|\{/.test(akt.text);
      if (akt && !nachLautschrift && w.x0 - akt.x1 < luecke) {
        akt.text += ' ' + w.text;
        akt.x1 = w.x1;
      } else {
        akt = { text: w.text, x0: w.x0, x1: w.x1 };
        z.stuecke.push(akt);
      }
    }
    z.stuecke = z.stuecke
      .map(st => ({ ...st, text: aufraeumen(ohneLautschrift(st.text).split(' ').filter(t => !istLautschrift(t)).join(' ')) }))
      .filter(st => st.text && /[A-Za-zÄÖÜäöüß]{2,}/.test(st.text));
    alleStuecke.push(...z.stuecke);
  }
  if (!alleStuecke.length) return [];

  // 3. Spalten finden: Stücke, die etwa an derselben Stelle beginnen, bilden eine Spalte
  const toleranz = hoehe * 2.5;
  const starts = alleStuecke.map(st => st.x0).sort((a, b) => a - b);
  let spalten = [];
  for (const x of starts) {
    const letzte = spalten[spalten.length - 1];
    if (letzte && x - letzte.max <= toleranz) { letzte.xs.push(x); letzte.max = x; }
    else spalten.push({ xs: [x], max: x });
  }
  spalten = spalten.filter(sp => sp.xs.length >= 2).map(sp => ({ start: median(sp.xs), anzahl: sp.xs.length, texte: [] }));

  const spalteVon = st => {
    let wahl = -1;
    spalten.forEach((sp, i) => { if (sp.start <= st.x0 + toleranz) wahl = i; });
    return Math.max(0, wahl);
  };

  if (spalten.length < 2) return einspaltig(zeilen);

  for (const z of zeilen) for (const st of z.stuecke) { st.spalte = spalteVon(st); spalten[st.spalte].texte.push(st.text); }

  // Englisch: die linke Spalte mit den Stichwörtern (nicht nur ein, zwei Überschriften)
  const maxAnzahl = Math.max(...spalten.map(sp => sp.anzahl));
  let enSpalte = spalten.findIndex(sp => sp.anzahl >= Math.max(2, maxAnzahl * 0.35));
  if (enSpalte < 0) enSpalte = 0;
  // Deutsch: die Spalte rechts davon, die am deutschesten aussieht
  let deSpalte = -1, besteWertung = -Infinity;
  spalten.forEach((sp, i) => {
    if (i <= enSpalte || sp.anzahl < 2) return;
    const wertung = sp.texte.reduce((s, t) => s + deutschPunkte(t), 0) / sp.texte.length;
    if (wertung > besteWertung) { besteWertung = wertung; deSpalte = i; }
  });
  if (deSpalte < 0) return einspaltig(zeilen);

  // Erklärungen/Beispielsätze: die Spalte direkt rechts neben Deutsch -> Notiz.
  // (Was noch weiter rechts steht, ist meist schon die Nachbarseite.)
  const notizSpalte = spalten[deSpalte + 1] && spalten[deSpalte + 1].anzahl >= 2 ? deSpalte + 1 : -1;

  // 4. Einträge bilden. Zeilen ohne englisches Stichwort setzen den vorigen Eintrag fort.
  const paare = [];
  let akt = null;
  const anhaengen = (alt, neu) => !alt ? neu : /[a-zäöüß]-$/i.test(alt) ? alt.slice(0, -1) + neu : alt + ' ' + neu;
  for (const z of zeilen) {
    const teil = nr => z.stuecke.filter(st => st.spalte === nr).map(st => st.text).join(' ');
    const en = teil(enSpalte);
    const de = teil(deSpalte);
    const notiz = notizSpalte >= 0 ? teil(notizSpalte) : '';
    if (en) {
      if (!de && akt && !akt.de) akt.en += ' ' + en;       // englisches Stichwort über zwei Zeilen
      else { akt = { en, de, notiz: '' }; paare.push(akt); }
    } else if (de && akt) {
      akt.de = anhaengen(akt.de, de);                       // deutsche Bedeutung über mehrere Zeilen
    }
    if (notiz && akt) akt.notiz = anhaengen(akt.notiz, notiz);
  }
  return nachbearbeiten(paare);
}

// Für einfache Listen ohne erkennbare Spalten: "word – Wort" oder "word = Wort"
function einspaltig(zeilen) {
  const paare = [];
  for (const z of zeilen) {
    const text = z.stuecke.map(st => st.text).join('   ');
    const teile = text.split(/\s{3,}|\s[–—-]\s|\s=\s/).map(t => t.trim()).filter(Boolean);
    if (teile.length >= 2) paare.push({ en: teile[0], de: teile[teile.length - 1], notiz: '' });
  }
  return nachbearbeiten(paare);
}

function nachbearbeiten(paare) {
  for (const p of paare) {
    p.en = aufraeumen(ohneLautschrift(p.en).split(' ').filter(t => !istLautschrift(t)).join(' ')).replace(/[;,]$/, '');
    p.de = aufraeumen(ohneLautschrift(p.de).split(' ').filter(t => !istLautschrift(t)).join(' ')).replace(/[;,]$/, '');
    if (p.en && p.de && deutschPunkte(p.en) - deutschPunkte(p.de) >= 3) [p.en, p.de] = [p.de, p.en];
    p.notiz = (p.notiz || '').replace(/\s+/g, ' ').trim()
      .replace(/^[I!|l1]\s+(?=[A-Z])/, '')   // rotes Ausrufezeichen am Anfang
      .replace(/\s[A-Z]{1,2}$/, '')           // Schmutz am Ende
      .slice(0, 1000);
  }
  let ergebnis = paare.filter(p => (p.en || p.de) && !(UEBERSCHRIFT.test(p.en) && !p.de));
  // Zeilen ohne Übersetzung (Überschriften, Fußzeilen, Ränder) weglassen, wenn es genug echte Paare gibt
  const vollstaendig = ergebnis.filter(p => p.en && p.de);
  if (vollstaendig.length >= 2) ergebnis = vollstaendig;
  return ergebnis;
}
