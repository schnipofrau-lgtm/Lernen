// Foto einer Vokabelliste -> Paare, gelesen von Google Gemini (KI).
// Der Schlüssel liegt nur auf diesem Handy (localStorage) und kann von allen Lern-Apps genutzt werden.

const SCHLUESSEL = 'lernen.gemini.schluessel';
const MODELL_SPEICHER = 'lernen.gemini.modell';
const API = 'https://generativelanguage.googleapis.com/v1beta/';

export function schluesselHolen() { return localStorage.getItem(SCHLUESSEL) || ''; }
export function schluesselSetzen(s) {
  if (s) localStorage.setItem(SCHLUESSEL, s.trim());
  else localStorage.removeItem(SCHLUESSEL);
  localStorage.removeItem(MODELL_SPEICHER);
}

class KiFehler extends Error {
  constructor(text, art) { super(text); this.art = art; }
}

async function anfrage(pfad, schluessel, koerper) {
  let antwort;
  try {
    antwort = await fetch(API + pfad, {
      method: koerper ? 'POST' : 'GET',
      headers: { 'x-goog-api-key': schluessel, ...(koerper ? { 'Content-Type': 'application/json' } : {}) },
      body: koerper ? JSON.stringify(koerper) : undefined
    });
  } catch (e) {
    throw new KiFehler('Keine Verbindung zum Internet. Die Foto-Erkennung braucht Internet.', 'netz');
  }
  let daten = {};
  try { daten = await antwort.json(); } catch (e) { /* leer */ }
  if (!antwort.ok) {
    const meldung = daten?.error?.message || '';
    const status = daten?.error?.status || '';
    if (antwort.status === 400 && /api key|API_KEY/i.test(meldung + status + JSON.stringify(daten?.error?.details || '')))
      throw new KiFehler('Der Schlüssel stimmt nicht. Bitte prüfe ihn unter „Foto-Erkennung einrichten“.', 'schluessel');
    if (antwort.status === 401 || antwort.status === 403)
      throw new KiFehler('Der Schlüssel wird nicht angenommen. Bitte prüfe ihn unter „Foto-Erkennung einrichten“.', 'schluessel');
    if (antwort.status === 429)
      throw new KiFehler('Für den Moment sind genug Fotos gelesen worden. Bitte versuche es in ein paar Minuten (oder morgen) nochmal.', 'limit');
    if (antwort.status === 404) throw new KiFehler('Modell nicht gefunden', 'modell');
    if (antwort.status >= 500) throw new KiFehler('Google ist gerade überlastet. Bitte versuche es gleich nochmal.', 'server');
    throw new KiFehler('Die Foto-Erkennung hat nicht geklappt (' + antwort.status + '): ' + meldung, 'sonst');
  }
  return daten;
}

// Versionsnummer aus dem Modellnamen, z. B. "gemini-2.5-flash" -> 2.5
function version(name) {
  const m = name.match(/gemini-(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

// Passende Modelle suchen: schnell (flash), kann Bilder lesen, bevorzugt stabil und neu
async function modelleFinden(schluessel) {
  const daten = await anfrage('models?pageSize=200', schluessel);
  const namen = (daten.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-[\d.]+-flash/.test(n) && !/image|tts|audio|live|embed|thinking|computer|robotics/.test(n));
  const wert = n => {
    let w = version(n) * 10;
    if (/preview|exp/.test(n)) w -= 15;     // Vorschau-Modelle nur, wenn nichts anderes da ist
    if (/lite/.test(n)) w -= 3;             // Lite ist schwächer, aber gute Reserve
    if (/-\d{3}$|-\d{2}-\d{4}$/.test(n)) w -= 1; // feste Unterversionen nach dem Hauptnamen
    return w;
  };
  namen.sort((a, b) => wert(b) - wert(a));
  return namen.length ? namen : ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
}

// Schlüssel prüfen (wird beim Speichern aufgerufen)
export async function schluesselTesten(schluessel) {
  const modelle = await modelleFinden(schluessel);
  return modelle[0];
}

// Bild verkleinern und als JPEG (Base64) verpacken
async function bildVerpacken(datei) {
  let quelle;
  try {
    quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  } catch (e) {
    quelle = await new Promise((ok, fehler) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => fehler(new KiFehler('Das Bild konnte nicht geöffnet werden.', 'bild'));
      img.src = URL.createObjectURL(datei);
    });
  }
  const max = 2048;
  const f = Math.min(1, max / Math.max(quelle.width, quelle.height));
  const c = document.createElement('canvas');
  c.width = Math.round(quelle.width * f);
  c.height = Math.round(quelle.height * f);
  c.getContext('2d').drawImage(quelle, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.88);
  return url.slice(url.indexOf(',') + 1);
}

const AUFTRAG = `Du bekommst ein Foto aus einem Englisch-Schulbuch (Vokabelverzeichnis) für deutsche Schüler.
Das Foto kann gedreht, schief, gewölbt oder schlecht beleuchtet sein. Lies es trotzdem sorgfältig.

Finde jede Vokabel auf der Seite, in der Reihenfolge wie im Buch, und gib für jede zurück:
- "englisch": das englische Wort oder der Ausdruck, genau wie im Buch (z. B. "(job) title", "to grow up"), OHNE Lautschrift wie [ˈtaːsk] oder /…/.
- "deutsch": die deutsche Übersetzung, genau wie im Buch (mehrere Bedeutungen mit "; " trennen).
- "notiz": alles, was sonst zu dieser Vokabel gehört: Erklärungen, Beispielsätze, Hinweise, Wortfamilien, Gegenteile (meist die dritte Spalte). Zeilenumbrüche innerhalb einer Zelle zu einem Text zusammenfügen, Trennstriche am Zeilenende entfernen. Leer lassen, wenn es nichts gibt.

Ignoriere Überschriften, Seitenzahlen, Unit-Titel, Lautschrift und abgeschnittene Wörter am Bildrand.
Erfinde nichts dazu und übersetze nichts selbst: nur, was wirklich auf dem Foto steht.
Wenn auf dem Foto keine Vokabeln stehen, gib eine leere Liste zurück.`;

const SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      englisch: { type: 'STRING' },
      deutsch: { type: 'STRING' },
      notiz: { type: 'STRING' }
    },
    required: ['englisch', 'deutsch']
  }
};

function antwortLesen(daten) {
  const teile = daten?.candidates?.[0]?.content?.parts || [];
  const text = teile.filter(t => !t.thought).map(t => t.text || '').join('');
  if (!text) {
    const grund = daten?.candidates?.[0]?.finishReason || daten?.promptFeedback?.blockReason;
    throw new KiFehler('Die KI hat nichts zurückgegeben' + (grund ? ' (' + grund + ')' : '') + '. Bitte versuche es nochmal.', 'leer');
  }
  let liste;
  try {
    liste = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch (e) {
    throw new KiFehler('Die Antwort der KI war unvollständig. Bitte versuche es nochmal.', 'leer');
  }
  if (!Array.isArray(liste)) liste = liste?.vokabeln || [];
  const sauber = s => String(s || '').replace(/\s+/g, ' ').trim();
  return liste
    .map(p => ({ en: sauber(p.englisch), de: sauber(p.deutsch), notiz: sauber(p.notiz).slice(0, 1000) }))
    .filter(p => p.en || p.de);
}

export async function erkennen(datei, melden = () => {}) {
  const schluessel = schluesselHolen();
  if (!schluessel) throw new KiFehler('Die Foto-Erkennung ist noch nicht eingerichtet.', 'schluessel');
  melden('Bild wird vorbereitet …', 0.1);
  const bild = await bildVerpacken(datei);

  let modelle = [];
  const gemerkt = localStorage.getItem(MODELL_SPEICHER);
  if (gemerkt) modelle.push(gemerkt);
  let alleGeholt = false;

  const koerper = {
    contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: bild } }, { text: AUFTRAG }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0 }
  };

  // Uhr für den Balken, solange die KI liest
  let anteil = 0.2;
  melden('Die KI liest deine Vokabeln …', anteil);
  const uhr = setInterval(() => { anteil = Math.min(0.95, anteil + (0.95 - anteil) * 0.08); melden('Die KI liest deine Vokabeln …', anteil); }, 500);

  try {
    let letzterFehler = null;
    for (let i = 0; i < 6; i++) {
      if (!modelle.length) {
        if (alleGeholt) break;
        modelle = await modelleFinden(schluessel);
        alleGeholt = true;
      }
      const modell = modelle.shift();
      try {
        const daten = await anfrage(`models/${modell}:generateContent`, schluessel, koerper);
        const paare = antwortLesen(daten);
        localStorage.setItem(MODELL_SPEICHER, modell);
        return paare;
      } catch (e) {
        letzterFehler = e;
        // Bei falschem Schlüssel oder fehlendem Internet hilft ein anderes Modell nicht
        if (e.art === 'schluessel' || e.art === 'netz') throw e;
        if (modell === gemerkt) localStorage.removeItem(MODELL_SPEICHER);
      }
    }
    throw letzterFehler || new KiFehler('Die Foto-Erkennung hat nicht geklappt.', 'sonst');
  } finally {
    clearInterval(uhr);
  }
}
