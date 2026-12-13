// Speichern und Laden aller Daten im Browser (localStorage).
// Alles bleibt auf dem Handy, es gibt keinen Server.

const SCHLUESSEL = 'lernen.vokabeln.v1';

export const EI_PUNKTE = 100;

function leererZustand() {
  return {
    lektionen: [],
    punkte: 0,
    eier: 0,
    zoo: {},            // tierId -> Anzahl
    begleiter: null,    // tierId
    combo: 0,
    serie: { tage: 0, letzterTag: null },
    einstellungen: { ton: true, modus: 'aufdecken', richtung: 'en-de' }
  };
}

export const zustand = laden();

function laden() {
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (roh && Array.isArray(roh.lektionen)) {
      const z = Object.assign(leererZustand(), roh);
      z.einstellungen = Object.assign(leererZustand().einstellungen, roh.einstellungen);
      return z;
    }
  } catch (e) { /* kaputte Daten: neu anfangen */ }
  return leererZustand();
}

export function speichern() {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand));
  } catch (e) {
    console.error('Speichern fehlgeschlagen', e);
  }
}

export function neueId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- Lektionen & Karten ----------

export function lektion(id) {
  return zustand.lektionen.find(l => l.id === id) || null;
}

export function lektionAnlegen(name) {
  const l = { id: neueId(), name: name.trim() || 'Neue Lektion', karten: [], erstellt: Date.now() };
  zustand.lektionen.unshift(l);
  speichern();
  return l;
}

export function lektionLoeschen(id) {
  zustand.lektionen = zustand.lektionen.filter(l => l.id !== id);
  speichern();
}

// Alle Vokabeln einer Lektion in eine andere verschieben; die alte Lektion verschwindet.
// Gleiche Vokabeln (Englisch + Deutsch) werden zusammengelegt: Notizen zusammen, besserer Lernstand.
export function lektionVerschieben(vonId, nachId) {
  const von = lektion(vonId), nach = lektion(nachId);
  if (!von || !nach || von === nach) return null;
  const schluessel = k => (k.en + '|' + k.de).toLowerCase().replace(/\s+/g, ' ').trim();
  const vorhanden = new Map(nach.karten.map(k => [schluessel(k), k]));
  let neu = 0, doppelt = 0;
  for (const k of von.karten) {
    const gleich = vorhanden.get(schluessel(k));
    if (gleich) {
      doppelt++;
      gleich.fach = Math.max(gleich.fach || 1, k.fach || 1);
      const a = (gleich.notiz || '').trim(), b = (k.notiz || '').trim();
      if (b && !a.includes(b)) gleich.notiz = (b.includes(a) ? b : (a ? a + '\n' + b : b)).slice(0, 1000);
    } else {
      nach.karten.push(k);
      vorhanden.set(schluessel(k), k);
      neu++;
    }
  }
  zustand.lektionen = zustand.lektionen.filter(l => l.id !== vonId);
  speichern();
  return { neu, doppelt };
}

export function karteAnlegen(lek, en, de, notiz = '') {
  const k = { id: neueId(), en: en.trim(), de: de.trim(), notiz: notiz.trim(), fach: 1 };
  lek.karten.push(k);
  return k;
}

export function alleKarten() {
  return zustand.lektionen.flatMap(l => l.karten.map(k => ({ karte: k, lektion: l })));
}

export function findeKarte(id) {
  for (const l of zustand.lektionen) {
    const k = l.karten.find(x => x.id === id);
    if (k) return { karte: k, lektion: l };
  }
  return null;
}

// Wie gut sitzt eine Lektion? 0..1 (Fach 1 = 0, Fach 5 = 1)
export function fortschritt(lek) {
  if (!lek.karten.length) return 0;
  const summe = lek.karten.reduce((s, k) => s + (k.fach - 1), 0);
  return summe / (lek.karten.length * 4);
}

// ---------- Tages-Serie ----------

function tagSchluessel(d) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

export function serieAktualisieren() {
  const heute = tagSchluessel(new Date());
  const s = zustand.serie;
  if (s.letzterTag === heute) return;
  const gestern = new Date(); gestern.setDate(gestern.getDate() - 1);
  s.tage = s.letzterTag === tagSchluessel(gestern) ? s.tage + 1 : 1;
  s.letzterTag = heute;
}

// Serie anzeigen: zählt nur, wenn heute oder gestern gelernt wurde
export function serieTage() {
  const s = zustand.serie;
  if (!s.letzterTag) return 0;
  const heute = tagSchluessel(new Date());
  const gestern = new Date(); gestern.setDate(gestern.getDate() - 1);
  return (s.letzterTag === heute || s.letzterTag === tagSchluessel(gestern)) ? s.tage : 0;
}

// ---------- Teilen: Export & Import ----------

export function lektionExport(lek) {
  return {
    format: 'lernen-vokabeln',
    version: 1,
    name: lek.name,
    karten: lek.karten.map(k => ({ en: k.en, de: k.de, notiz: k.notiz || '' }))
  };
}

export function lektionImport(daten) {
  if (!daten || daten.format !== 'lernen-vokabeln' || !Array.isArray(daten.karten)) {
    throw new Error('Das ist keine Vokabel-Datei aus dieser App.');
  }
  const lek = lektionAnlegen(String(daten.name || 'Importierte Lektion').slice(0, 60));
  for (const k of daten.karten) {
    if (k && typeof k.en === 'string' && typeof k.de === 'string' && (k.en.trim() || k.de.trim())) {
      karteAnlegen(lek, k.en.slice(0, 200), k.de.slice(0, 200), String(k.notiz || '').slice(0, 1000));
    }
  }
  speichern();
  return lek;
}
