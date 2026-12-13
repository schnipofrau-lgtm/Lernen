// Die Tierbabys zum Sammeln. Bilder und Liste liegen im gemeinsamen Ordner shared/tiere.
import { zustand, speichern } from './daten.js';

export const BILDPFAD = '../../shared/tiere/';

export const SELTENHEIT = {
  'gewöhnlich': { gewicht: 60, klasse: 'r-gewoehnlich' },
  'selten': { gewicht: 28, klasse: 'r-selten' },
  'episch': { gewicht: 10, klasse: 'r-episch' },
  'legendär': { gewicht: 2, klasse: 'r-legendaer' }
};

export let TIERE = [];

export async function tiereLaden() {
  const antwort = await fetch(BILDPFAD + 'tiere.json');
  TIERE = await antwort.json();
}

export function tier(id) {
  return TIERE.find(t => t.id === id) || null;
}

export function bild(id) {
  const t = tier(id);
  return t ? BILDPFAD + t.bild : '';
}

// Zieht ein Tier: erst die Seltenheit nach Gewicht, dann bevorzugt eines, das man noch nicht hat.
export function tierZiehen() {
  const stufen = Object.keys(SELTENHEIT);
  const summe = stufen.reduce((s, k) => s + SELTENHEIT[k].gewicht, 0);
  let r = Math.random() * summe;
  let stufe = stufen[0];
  for (const k of stufen) {
    r -= SELTENHEIT[k].gewicht;
    if (r <= 0) { stufe = k; break; }
  }
  const inStufe = TIERE.filter(t => t.seltenheit === stufe);
  const neu = inStufe.filter(t => !zustand.zoo[t.id]);
  const pool = neu.length ? neu : inStufe;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function tierBekommen(t) {
  zustand.zoo[t.id] = (zustand.zoo[t.id] || 0) + 1;
  const erstesMal = zustand.zoo[t.id] === 1;
  if (!zustand.begleiter || erstesMal) zustand.begleiter = t.id;
  speichern();
  return erstesMal;
}

export function anzahlGesammelt() {
  return TIERE.filter(t => zustand.zoo[t.id]).length;
}
