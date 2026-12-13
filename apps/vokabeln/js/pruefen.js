// Vergleicht eine eingetippte Antwort tolerant mit der Lösung.
// Ergebnis: 'richtig', 'fast' (kleiner Tippfehler) oder 'falsch'.

const ARTIKEL = /^(der|die|das|den|dem|des|ein|eine|einen|sich|to|the|a|an)\s+/;

export function normalisieren(text) {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')       // "(to) go" -> "go"
    .replace(/[.!?¡¿"„“”'’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(ARTIKEL, '')
    .trim();
}

// "Welpe, Hündchen" oder "go / went" -> mehrere erlaubte Antworten
export function varianten(loesung) {
  const ganz = normalisieren(loesung);
  const teile = loesung.split(/[,;/]| oder | or /).map(normalisieren).filter(Boolean);
  return Array.from(new Set([ganz, ...teile]));
}

export function abstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

export function antwortPruefen(eingabe, loesung) {
  const ist = normalisieren(eingabe);
  if (!ist) return 'falsch';
  const erlaubt = varianten(loesung);
  if (erlaubt.includes(ist)) return 'richtig';
  for (const soll of erlaubt) {
    const grenze = soll.length > 8 ? 2 : soll.length > 3 ? 1 : 0;
    if (grenze && abstand(ist, soll) <= grenze) return 'fast';
  }
  return 'falsch';
}
