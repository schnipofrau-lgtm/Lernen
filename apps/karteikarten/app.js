// Karteikarten mit einfachem Leitner-System:
// Jede Karte liegt in einem Fach (1–5). "Gewusst" schiebt sie ein Fach weiter,
// "Nochmal" zurück in Fach 1. Karten aus niedrigen Fächern kommen öfter dran.

const SPEICHER = "lernen.karteikarten";

const BEISPIELE = [
  { frage: "Hauptstadt von Frankreich?", antwort: "Paris" },
  { frage: "7 × 8 = ?", antwort: "56" },
  { frage: "Englisch: der Apfel", antwort: "the apple" },
];

let karten = laden();
let aktuelle = null;

function laden() {
  try {
    const daten = JSON.parse(localStorage.getItem(SPEICHER));
    if (Array.isArray(daten)) return daten;
  } catch {}
  return BEISPIELE.map((k, i) => ({ ...k, id: Date.now() + i, fach: 1 }));
}

function speichern() {
  localStorage.setItem(SPEICHER, JSON.stringify(karten));
}

// Wählt eine Karte zufällig, gewichtet: Fach 1 sehr oft, Fach 5 selten.
function naechsteKarte() {
  if (karten.length === 0) return null;
  const kandidaten = karten.length > 1 ? karten.filter(k => k !== aktuelle) : karten;
  const gewichte = kandidaten.map(k => 2 ** (5 - k.fach));
  let r = Math.random() * gewichte.reduce((a, b) => a + b, 0);
  for (let i = 0; i < kandidaten.length; i++) {
    r -= gewichte[i];
    if (r <= 0) return kandidaten[i];
  }
  return kandidaten[kandidaten.length - 1];
}

const $ = id => document.getElementById(id);

function zeigeKarte() {
  aktuelle = naechsteKarte();
  $("hinten").classList.add("hidden");
  $("richtig").classList.add("hidden");
  $("falsch").classList.add("hidden");
  if (!aktuelle) {
    $("vorne").textContent = "Noch keine Karten – leg unten eine an!";
    $("aufdecken").classList.add("hidden");
    $("status").textContent = "";
    return;
  }
  $("aufdecken").classList.remove("hidden");
  $("vorne").textContent = aktuelle.frage;
  $("hinten").textContent = aktuelle.antwort;
  $("status").textContent = `Fach ${aktuelle.fach} von 5`;
}

function aufdecken() {
  if (!aktuelle) return;
  $("hinten").classList.remove("hidden");
  $("aufdecken").classList.add("hidden");
  $("richtig").classList.remove("hidden");
  $("falsch").classList.remove("hidden");
}

function bewerten(gewusst) {
  aktuelle.fach = gewusst ? Math.min(5, aktuelle.fach + 1) : 1;
  speichern();
  zeigeListe();
  zeigeKarte();
}

function zeigeListe() {
  $("anzahl").textContent = karten.length;
  const liste = $("liste");
  liste.innerHTML = "";
  for (const k of karten) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = `${k.frage} → ${k.antwort} (Fach ${k.fach})`;
    const loeschen = document.createElement("button");
    loeschen.className = "secondary";
    loeschen.textContent = "Löschen";
    loeschen.onclick = () => {
      karten = karten.filter(x => x.id !== k.id);
      speichern();
      zeigeListe();
      if (aktuelle && aktuelle.id === k.id) zeigeKarte();
    };
    li.append(text, loeschen);
    liste.append(li);
  }
}

$("aufdecken").onclick = aufdecken;
$("richtig").onclick = () => bewerten(true);
$("falsch").onclick = () => bewerten(false);

$("neu").onsubmit = e => {
  e.preventDefault();
  const frage = $("frage").value.trim();
  const antwort = $("antwort").value.trim();
  if (!frage || !antwort) return;
  karten.push({ id: Date.now(), frage, antwort, fach: 1 });
  speichern();
  $("neu").reset();
  zeigeListe();
  if (karten.length === 1) zeigeKarte();
};

// Tastatur: Leertaste = aufdecken, J = gewusst, N = nochmal
document.addEventListener("keydown", e => {
  if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
  if (e.key === " ") { e.preventDefault(); $("hinten").classList.contains("hidden") ? aufdecken() : null; }
  if (!$("richtig").classList.contains("hidden")) {
    if (e.key.toLowerCase() === "j") bewerten(true);
    if (e.key.toLowerCase() === "n") bewerten(false);
  }
});

zeigeListe();
zeigeKarte();
