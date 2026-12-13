// Eingefügter Text (z. B. aus Claude oder Google Lens) -> Vokabelpaare.
// Am besten eine Zeile pro Vokabel:  englisch | deutsch | notiz
// Verstanden werden auch Tabellen (Markdown), Tabulatoren und "englisch – deutsch".

export const SATZ_FUER_CLAUDE = `Lies die Vokabeln auf diesem Foto aus meinem Englischbuch.
Gib für jede Vokabel genau eine Zeile aus, in diesem Format:
englisch | deutsch | notiz

- englisch: das englische Wort oder der Ausdruck wie im Buch, ohne Lautschrift
- deutsch: die deutsche Übersetzung wie im Buch (mehrere Bedeutungen mit ; trennen)
- notiz: Erklärung, Beispielsatz oder Hinweis aus dem Buch (sonst leer lassen)

Nur diese Zeilen ausgeben: keine Überschrift, keine Tabelle, keine Seitenzahlen, kein weiterer Text. Nichts erfinden und nichts selbst übersetzen.`;

const KOPF = /^(englisch|english|engl\.?|en|wort|vokabel|vocabulary)$/i;
const KOPF_DE = /^(deutsch|german|de|übersetzung|bedeutung)$/i;

function sauber(t) {
  return t
    .replace(/\*\*|__|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function zerlegen(zeile) {
  let z = zeile.trim();
  if (!z || /^```/.test(z)) return null;
  // Trennzeile einer Markdown-Tabelle
  if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(z)) return null;
  // Aufzählungszeichen und Nummern am Anfang
  z = z.replace(/^(?:[-*•·]\s+|\d{1,3}[.)]\s+)/, '');

  let teile = null;
  if (z.includes('\t')) teile = z.split(/\t+/);
  else if (z.includes('|')) teile = z.replace(/^\|/, '').replace(/\|$/, '').split('|');
  else {
    for (const trenner of [' – ', ' — ', ' - ', ' = ', ' : ']) {
      const i = z.indexOf(trenner);
      if (i > 0) { teile = [z.slice(0, i), z.slice(i + trenner.length)]; break; }
    }
  }
  if (!teile) return null;
  teile = teile.map(sauber);
  const [en = '', de = '', ...rest] = teile;
  const notiz = rest.filter(Boolean).join(' – ');
  if (!en && !de) return null;
  if (KOPF.test(en) && (KOPF_DE.test(de) || !de)) return null;
  return { en, de, notiz: notiz.slice(0, 1000) };
}

export function textZuPaaren(text) {
  const paare = [];
  for (const zeile of String(text || '').split(/\r?\n/)) {
    const p = zerlegen(zeile);
    if (p) paare.push(p);
  }
  return paare;
}
