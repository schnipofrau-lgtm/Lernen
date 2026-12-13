// Vokabel-App: Bildschirme, Lernen, Belohnungen.
import {
  zustand, speichern, lektion, lektionAnlegen, lektionLoeschen, lektionVerschieben, karteAnlegen, alleKarten,
  findeKarte, fortschritt, serieAktualisieren, serieTage, lektionExport, lektionImport, EI_PUNKTE
} from './daten.js';
import { antwortPruefen } from './pruefen.js';
import { textZuPaaren, SATZ_FUER_CLAUDE } from './textimport.js';
import { ton, vibrieren, konfetti, schweben, toast, animieren } from './effekte.js';
import { tiereLaden, TIERE, tier, bild, tierZiehen, tierBekommen, anzahlGesammelt, SELTENHEIT } from './tiere.js';

const app = document.getElementById('app');

// ---------- Hilfen ----------

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (pfad, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${pfad}</svg>`;

const I = {
  ton: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  stumm: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/>'),
  flamme: svg('<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"/>', 'stroke="#E8743B"'),
  stern: `<svg viewBox="0 0 24 24" fill="#FFD66B" stroke="#E0A92A" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z"/></svg>`,
  ei: `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="68" rx="40" ry="52" fill="#FFF1D6" stroke="#F2C98B" stroke-width="6"/><circle cx="44" cy="56" r="9" fill="#FFC4D4"/><circle cx="74" cy="84" r="11" fill="#CDEBFF"/></svg>`,
  plus: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="3"'),
  haus: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  pfote: svg('<circle cx="6" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="10" r="2"/><path d="M8 17c0-2.5 1.8-5 4-5s4 2.5 4 5c0 2-1.5 3-4 3s-4-1-4-3z"/>'),
  zurueck: svg('<path d="M15 18l-6-6 6-6"/>'),
  drehen: svg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  verschieben: svg('<path d="M3 7h11M10 3l4 4-4 4"/><path d="M21 17H10M14 13l-4 4 4 4"/>'),
  stift: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  kamera: svg('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'),
  bild: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  tastatur: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  empfangen: svg('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>'),
  teilen: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  muell: svg('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  tauschen: svg('<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  liste: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  laden: svg('<path d="M12 3v12M7 10l5 5 5-5"/><rect x="3" y="17" width="18" height="4" rx="1"/>')
};

const funkelStern = (farbe, stil) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="${farbe}" aria-hidden="true" style="${stil}"><path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg>`;

function tierRund(id, groesse, fehlt = false) {
  const t = tier(id);
  if (!t) return '';
  return `<span class="tier-rund${fehlt ? ' fehlt' : ''}" style="width:${groesse}px;height:${groesse}px">` +
    `<img src="${bild(id)}" alt="${fehlt ? 'Noch nicht gefundenes Tierbaby' : esc(t.name)}" loading="lazy"></span>`;
}

function seltenChip(t) {
  return `<span class="selten ${SELTENHEIT[t.seltenheit].klasse}">${esc(t.seltenheit)}</span>`;
}

function gehe(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function blattOeffnen(inhalt, { mitte = false } = {}) {
  blattSchliessen();
  const d = document.createElement('div');
  d.className = 'dunkel' + (mitte ? ' mitte' : '');
  d.id = 'overlay';
  d.innerHTML = mitte ? inhalt : `<div class="blatt" role="dialog" aria-modal="true"><div class="blatt-griff"></div>${inhalt}</div>`;
  d.addEventListener('click', e => { if (e.target === d && !mitte) blattSchliessen(); });
  document.body.append(d);
  const erstes = d.querySelector('input:not([data-kein-fokus]), textarea');
  if (erstes && !mitte) setTimeout(() => erstes.focus(), 350);
  return d;
}

function blattSchliessen() {
  document.getElementById('overlay')?.remove();
}

// ---------- Kopf mit Punkten ----------

function kopfPunkte() {
  const pct = zustand.punkte % EI_PUNKTE;
  const eier = zustand.eier;
  return `
  <div class="punkte">
    <div class="punkte-text">
      <div class="punkte-zahl">${I.stern} <span id="punkteZahl">${zustand.punkte}</span> Punkte</div>
      <div class="balken"><div id="punkteBalken" style="width:${pct}%"></div></div>
      <p class="leise" id="eiText">${eier > 0 ? (eier === 1 ? 'Ein Ei wartet auf dich!' : eier + ' Eier warten auf dich!') : 'Noch ' + (EI_PUNKTE - pct) + ' Punkte bis zum nächsten Ei'}</p>
    </div>
    <div id="eiPlatz">${eier > 0
      ? `<button class="ei-knopf" data-aktion="ei-oeffnen">${I.ei}Ei öffnen</button>`
      : `<span class="ei-leer" aria-hidden="true">${I.ei}</span>`}</div>
  </div>`;
}

function punkteAktualisieren() {
  const el = document.querySelector('.punkte');
  if (el) el.outerHTML = kopfPunkte();
}

function untereLeiste(aktiv) {
  return `
  <nav class="unten" aria-label="Navigation"><div class="unten-innen">
    <button class="reiter ${aktiv === 'start' ? 'aktiv' : ''}" data-aktion="gehe" data-ziel="#/">${I.haus}Lernen</button>
    <button class="plus" data-aktion="hinzufuegen" aria-label="Vokabeln hinzufügen">${I.plus}</button>
    <button class="reiter ${aktiv === 'zoo' ? 'aktiv' : ''}" data-aktion="gehe" data-ziel="#/zoo">${I.pfote}Mein Zoo</button>
  </div></nav>`;
}

// ---------- Startseite ----------

const SPRUECHE = [
  'Schön, dass du da bist! Los geht\'s?',
  'Ein paar Karten, und schon gibt\'s Punkte!',
  'Ich glaube an dich!',
  'Heute schon gelernt? Ich freu mich drauf!',
  'Jede Karte bringt dich näher zum nächsten Ei!'
];

let installEreignis = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEreignis = e;
  if (aktuelleSeite === 'start') render();
});

function seiteStart() {
  const serie = serieTage();
  const lek = zustand.lektionen;
  const begleiter = zustand.begleiter || 'kueken';
  const spruch = lek.length ? SPRUECHE[Math.floor(Math.random() * SPRUECHE.length)] : 'Füge deine ersten Vokabeln hinzu – tippe unten auf das Plus!';
  const mitKarten = lek.filter(l => l.karten.length);
  return `
  <header class="kopf">
    <div><p class="leise">Hallo!</p><h1>Vokabeln</h1></div>
    <div class="kopf-rechts">
      <span class="chip" title="Tage in Folge gelernt">${I.flamme} ${serie} ${serie === 1 ? 'Tag' : 'Tage'}</span>
      <button class="rundknopf" data-aktion="ton" aria-label="${zustand.einstellungen.ton ? 'Ton ausschalten' : 'Ton einschalten'}" style="color:var(--lila)">${zustand.einstellungen.ton ? I.ton : I.stumm}</button>
    </div>
  </header>
  ${kopfPunkte()}
  <div class="begleiter-gruss">
    ${zustand.zoo[begleiter] || begleiter === 'kueken' ? tierRund(begleiter, 64) : ''}
    <p class="sprechblase">${esc(spruch)}</p>
  </div>
  ${installEreignis ? `<button class="knopf zweit breit" style="margin-top:14px" data-aktion="installieren">${I.laden} App auf dem Handy installieren</button>` : ''}
  <div class="abschnitt"><h2>Deine Lektionen</h2>${mitKarten.length > 1 ? `<button class="knopf zweit" style="min-height:40px;font-size:14px" data-aktion="lernen" data-id="alle">Alle mischen</button>` : ''}</div>
  ${lek.length ? lek.map(l => {
    const f = Math.round(fortschritt(l) * 100);
    return `
    <article class="lektion">
      <div class="lektion-kopf"><h3>${esc(l.name)}</h3><button class="klein-weg" data-aktion="lektion-loeschen" data-id="${l.id}" aria-label="Lektion „${esc(l.name)}“ löschen">${I.muell}</button></div>
      <p class="leise" style="margin-top:2px">${l.karten.length} ${l.karten.length === 1 ? 'Vokabel' : 'Vokabeln'} · ${f} % sicher</p>
      <div class="balken"><div style="width:${f}%"></div></div>
      <div class="lektion-knoepfe">
        <button class="knopf haupt" data-aktion="lernen" data-id="${l.id}" ${l.karten.length ? '' : 'disabled'}>Lernen</button>
        <button class="knopf zweit" data-aktion="gehe" data-ziel="#/liste/${l.id}">${I.liste} Liste</button>
      </div>
    </article>`;
  }).join('') : `
    <div class="leer">
      ${tierRund('kueken', 96)}
      <h2 style="margin-top:12px">Noch keine Vokabeln</h2>
      <p>Fotografiere eine Vokabelliste aus deinem Buch oder tippe Vokabeln ein.</p>
      <button class="knopf haupt" style="margin-top:14px" data-aktion="hinzufuegen">${I.plus} Vokabeln hinzufügen</button>
    </div>`}
  <p class="leise" style="text-align:center;font-size:12px;margin:18px 0 90px">Version 10</p>
  ${untereLeiste('start')}`;
}

// ---------- Hinzufügen-Menü ----------

let fotoZiel = null; // Lektion, in die ein Foto gespeichert werden soll

function kiBereit() { return !!localStorage.getItem('lernen.gemini.schluessel'); }

function menueHinzufuegen(lekId = null) {
  fotoZiel = lekId;
  blattOeffnen(`
    <h2>Vokabeln hinzufügen</h2>
    <button class="menue-punkt" data-aktion="foto" data-quelle="kamera"><span class="symbol">${I.kamera}</span><span><b>Foto machen</b><span>Buchseite fotografieren, die App erkennt die Wörter</span></span></button>
    <button class="menue-punkt" data-aktion="foto" data-quelle="galerie"><span class="symbol">${I.bild}</span><span><b>Foto aus der Galerie</b><span>Ein Bild nehmen, das schon auf dem Handy ist</span></span></button>
    <button class="menue-punkt" data-aktion="gehe" data-ziel="#/text"><span class="symbol">${I.liste}</span><span><b>Text einfügen</b><span>Eine Vokabelliste einfügen, z. B. von Claude</span></span></button>
    <button class="menue-punkt" data-aktion="gehe" data-ziel="#/neu/${lekId || ''}"><span class="symbol">${I.tastatur}</span><span><b>Von Hand eintippen</b><span>Englisch, Deutsch und eine Notiz</span></span></button>
    <button class="menue-punkt" data-aktion="importieren"><span class="symbol">${I.empfangen}</span><span><b>Lektion öffnen</b><span>Eine geteilte Vokabel-Datei laden</span></span></button>
    <button class="menue-punkt" data-aktion="ki-einrichten"><span class="symbol">${I.stern}</span><span><b>Foto-Erkennung einrichten</b><span>${kiBereit() ? 'Eingerichtet ✓ – hier kannst du den Schlüssel ändern' : 'Einmal nötig, damit Fotos gelesen werden'}</span></span></button>
  `);
}

// ---------- Foto-Erkennung (KI) einrichten ----------

let kiDanach = null; // 'kamera' oder 'galerie': nach dem Einrichten direkt weitermachen

function kiEinrichten(danach = null) {
  kiDanach = danach;
  blattOeffnen(`
    <h2>Foto-Erkennung einrichten</h2>
    <p class="leise" style="margin-top:6px;font-size:14px">Die Fotos liest eine KI von Google („Gemini“). Dafür braucht die App einmal einen kostenlosen Schlüssel. Das sollte ein Erwachsener mit einem Google-Konto machen:</p>
    <ol class="schritte">
      <li>Öffne <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener"><b>aistudio.google.com/apikey</b></a> und melde dich mit dem Google-Konto an.</li>
      <li>Tippe auf <b>„API-Schlüssel erstellen“</b> (Create API key). Wenn gefragt wird, ein neues Projekt anlegen lassen.</li>
      <li>Schlüssel <b>kopieren</b> (er beginnt meist mit „AIza…“) und hier einfügen.</li>
    </ol>
    <label class="feld">Schlüssel<input id="kiSchluessel" data-kein-fokus value="${esc(localStorage.getItem('lernen.gemini.schluessel') || '')}" placeholder="AIza…" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
    <p class="leise" id="kiMeldung" style="margin-top:8px;min-height:18px"></p>
    <button class="knopf haupt breit" style="margin-top:8px" data-aktion="ki-speichern">Speichern und testen</button>
    ${kiBereit() ? '<button class="knopf zweit breit" style="margin-top:10px" data-aktion="ki-entfernen">Schlüssel entfernen</button>' : ''}
    <p class="leise" style="margin-top:14px;font-size:12px">Der Schlüssel bleibt nur auf diesem Handy. Die Fotos werden zum Lesen an Google geschickt. Kostenlos ist eine begrenzte Anzahl Fotos pro Tag – für Vokabelseiten reicht das gut.</p>
  `);
}

async function kiSpeichern() {
  const feld = document.getElementById('kiSchluessel');
  const meldung = document.getElementById('kiMeldung');
  const s = feld.value.replace(/\s+/g, '');
  if (!s) { meldung.textContent = 'Bitte zuerst den Schlüssel einfügen.'; return; }
  meldung.textContent = 'Ich teste den Schlüssel …';
  try {
    const ki = await import('./ki.js');
    await ki.schluesselTesten(s);
    ki.schluesselSetzen(s);
    blattSchliessen();
    toast('Foto-Erkennung ist bereit!');
    ton('richtig');
    if (kiDanach) document.getElementById(kiDanach).click();
  } catch (e) {
    meldung.textContent = e.message || String(e);
  }
}

// ---------- Lernen ----------

let sitzung = null;

function lernenStarten(id) {
  sitzung = { quelle: id, karte: null, lektion: null, richtung: 'en-de', umgedreht: false, ergebnis: null, letzteId: null };
  naechsteKarte();
  gehe('#/lernen/' + id);
}

// Lernfortschritt: gekonnt (Fach 4–5), fast (Fach 2–3), noch zu lernen (Fach 1)
function lernStandHtml() {
  const karten = kartenPool().map(p => p.karte);
  const n = karten.length;
  if (!n) return '';
  const gekonnt = karten.filter(k => k.fach >= 4).length;
  const fast = karten.filter(k => k.fach === 2 || k.fach === 3).length;
  const offen = n - gekonnt - fast;
  const pz = x => (x / n * 100).toFixed(2) + '%';
  return `
    <p class="lern-stand-text"><b class="gekonnt">${gekonnt} gekonnt</b> · <span class="fast">${fast} fast</span> · <span class="offen">${offen} noch zu lernen</span></p>
    <div class="lern-stand-balken" role="img" aria-label="${gekonnt} von ${n} Vokabeln gekonnt, ${fast} fast, ${offen} noch zu lernen">
      <div class="gekonnt" style="width:${pz(gekonnt)}"></div><div class="fast" style="width:${pz(fast)}"></div>
    </div>`;
}

function lernStandZeichnen() {
  const el = document.getElementById('lernStand');
  if (!el) return;
  const alt = parseInt(el.querySelector('.lern-stand-text .gekonnt')?.textContent) || 0;
  const neu = document.createElement('div');
  neu.innerHTML = lernStandHtml();
  const balken = el.querySelector('.lern-stand-balken');
  const neuBalken = neu.querySelector('.lern-stand-balken');
  if (balken && neuBalken) {
    // Breiten im bestehenden Balken ändern, damit er sichtbar wächst
    el.querySelector('.lern-stand-text').innerHTML = neu.querySelector('.lern-stand-text').innerHTML;
    balken.setAttribute('aria-label', neuBalken.getAttribute('aria-label'));
    balken.querySelector('.gekonnt').style.width = neuBalken.querySelector('.gekonnt').style.width;
    balken.querySelector('.fast').style.width = neuBalken.querySelector('.fast').style.width;
  } else {
    el.innerHTML = neu.innerHTML;
  }
  const jetzt = parseInt(el.querySelector('.lern-stand-text .gekonnt')?.textContent) || 0;
  if (jetzt > alt) animieren(el.querySelector('.lern-stand-balken'), 'leuchten');
}

function kartenPool() {
  if (!sitzung) return [];
  if (sitzung.quelle === 'alle') return alleKarten();
  const l = lektion(sitzung.quelle);
  return l ? l.karten.map(k => ({ karte: k, lektion: l })) : [];
}

function naechsteKarte() {
  const pool = kartenPool();
  sitzung.umgedreht = false;
  sitzung.ergebnis = null;
  sitzung.notizOffen = false;
  if (!pool.length) { sitzung.karte = null; return; }
  const kandidaten = pool.length > 1 ? pool.filter(p => p.karte.id !== sitzung.letzteId) : pool;
  const gewichte = kandidaten.map(p => 2 ** (5 - p.karte.fach));
  let r = Math.random() * gewichte.reduce((a, b) => a + b, 0);
  let wahl = kandidaten[kandidaten.length - 1];
  for (let i = 0; i < kandidaten.length; i++) { r -= gewichte[i]; if (r <= 0) { wahl = kandidaten[i]; break; } }
  sitzung.karte = wahl.karte;
  sitzung.lektion = wahl.lektion;
  sitzung.letzteId = wahl.karte.id;
  const r2 = zustand.einstellungen.richtung;
  sitzung.richtung = r2 === 'mix' ? (Math.random() < .5 ? 'en-de' : 'de-en') : r2;
}

function seiteLernen(id) {
  if (!sitzung || sitzung.quelle !== id) {
    sitzung = { quelle: id, letzteId: null };
    naechsteKarte();
  }
  const name = id === 'alle' ? 'Alle Lektionen' : (lektion(id)?.name || 'Lektion');
  const k = sitzung.karte;
  const ein = zustand.einstellungen;
  const umschalter = (feld, werte) => `<div class="umschalter" role="group">${werte.map(([w, t]) =>
    `<button class="${ein[feld] === w ? 'an' : ''}" data-aktion="einstellung" data-feld="${feld}" data-wert="${w}" aria-pressed="${ein[feld] === w}">${t}</button>`).join('')}</div>`;
  if (!k) {
    return `<button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Zurück</button>
      <div class="leer" style="margin-top:20px">${tierRund('kueken', 96)}<h2 style="margin-top:12px">Keine Karten</h2><p>In dieser Lektion sind noch keine Vokabeln.</p></div>`;
  }
  const enDe = sitzung.richtung === 'en-de';
  const frage = enDe ? k.en : k.de;
  const antwort = enDe ? k.de : k.en;
  const begleiter = zustand.begleiter || 'kueken';
  return `
  <div class="kopf">
    <button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck}<span>${esc(name)}</span></button>
    <div class="kopf-rechts">
      <button class="rundknopf" data-aktion="ton" aria-label="${ein.ton ? 'Ton ausschalten' : 'Ton einschalten'}" style="color:var(--lila)">${ein.ton ? I.ton : I.stumm}</button>
    </div>
  </div>
  ${kopfPunkte()}
  <div class="lern-leiste">
    ${umschalter('modus', [['aufdecken', 'Aufdecken'], ['tippen', 'Eintippen']])}
    ${umschalter('richtung', [['en-de', 'EN→DE'], ['de-en', 'DE→EN'], ['mix', 'Mix']])}
  </div>
  <div id="lernStand" class="lern-stand">${lernStandHtml()}</div>
  <div class="karten-bereich" id="kartenBereich">
    <div class="karte-huelle" id="karteHuelle">
      <button class="karte-knopf" data-aktion="umdrehen" aria-label="Karte umdrehen">
        <div class="karte-innen" id="karteInnen">
          <div class="seite vorn">
            <span class="sprache">${enDe ? 'ENGLISCH' : 'DEUTSCH'}</span>
            <span class="wort${frage.length > 18 ? ' lang' : ''}">${esc(frage)}</span>
            <span class="hinweis">${I.drehen} ${ein.modus === 'tippen' ? 'Tippe unten deine Antwort ein' : 'Antippen zum Umdrehen'}</span>
          </div>
          <div class="seite hinten">
            <span class="sprache">${enDe ? 'DEUTSCH' : 'ENGLISCH'}</span>
            <span class="wort${antwort.length > 18 ? ' lang' : ''}">${esc(antwort)}</span>
            <span id="notizAnzeige">${notizHtml(k)}</span>
          </div>
        </div>
      </button>
    </div>
    <span id="stiftPlatz"></span>
  </div>
  <div class="steuerung" id="steuerung"></div>
  <div class="begleiter" id="begleiter">${tierRund(begleiter, 80)}</div>`;
}

// Karte wächst genau so weit, dass die ganze Notiz draufpasst (ohne Scrollen)
function karteAnpassen() {
  const bereich = document.getElementById('kartenBereich');
  if (!bereich) return;
  bereich.style.height = '';
  bereich.classList.remove('angepasst');
  const normal = bereich.offsetHeight;
  let noetig = 0;
  for (const seite of bereich.querySelectorAll('.seite')) {
    const st = getComputedStyle(seite);
    let h = parseFloat(st.paddingTop) + parseFloat(st.paddingBottom) + parseFloat(st.borderTopWidth) * 2;
    const kinder = [...seite.children];
    for (const kind of kinder) {
      const notiz = kind.querySelector?.('.notiz');
      h += notiz ? notiz.scrollHeight : kind.offsetHeight;
    }
    h += parseFloat(st.rowGap || st.gap || 0) * Math.max(0, kinder.length - 1);
    noetig = Math.max(noetig, Math.ceil(h) + 8);
  }
  if (noetig > normal) {
    bereich.classList.add('angepasst');
    bereich.style.height = Math.min(noetig, Math.round(window.innerHeight * 0.7)) + 'px';
  }
}

function notizHtml(k) {
  return k.notiz
    ? `<span class="notiz">${I.stift}<span>${esc(k.notiz)}</span></span>`
    : `<span class="notiz-leer">Noch keine Notiz – tippe auf den Stift</span>`;
}

function steuerungZeichnen() {
  const el = document.getElementById('steuerung');
  if (!el || !sitzung?.karte) return;
  const modus = zustand.einstellungen.modus;
  const e = sitzung.ergebnis;
  const k = sitzung.karte;
  const loesung = sitzung.richtung === 'en-de' ? k.de : k.en;
  if (e) {
    const text = { richtig: 'Super, richtig!', fast: 'Fast richtig! Genau: ' + loesung, falsch: 'Kein Problem – merk dir: ' + loesung }[e];
    el.innerHTML = `<div class="rueckmeldung ${e}">${esc(text)}</div>` +
      (modus === 'tippen' ? `<button class="knopf haupt" data-aktion="weiter">Weiter</button>` : '');
    if (modus === 'tippen') el.querySelector('[data-aktion="weiter"]').focus();
  } else if (modus === 'tippen') {
    el.innerHTML = `
      <label class="leise" for="antwort">${sitzung.richtung === 'en-de' ? 'Auf Deutsch heißt das …' : 'Auf Englisch heißt das …'}
        <input id="antwort" class="eingabe-feld" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Antwort eintippen" enterkeyhint="done">
      </label>
      <button class="knopf haupt" data-aktion="pruefen">Prüfen</button>`;
    el.querySelector('#antwort').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); antwortAbgeben(); } });
  } else {
    el.innerHTML = `
      ${sitzung.umgedreht ? '' : '<p class="leise" style="font-size:15px">Lösung sehen? Tippe auf die Karte.</p>'}
      <div class="zwei">
        <button class="knopf rot" data-aktion="bewerten" data-wert="falsch">Nochmal</button>
        <button class="knopf gruen" data-aktion="bewerten" data-wert="richtig">Gewusst!</button>
      </div>`;
  }
  stiftZeichnen();
}

function stiftZeichnen() {
  const platz = document.getElementById('stiftPlatz');
  if (!platz) return;
  const zeigen = sitzung.umgedreht && !sitzung.notizOffen && !(zustand.einstellungen.modus === 'aufdecken' && sitzung.ergebnis);
  platz.innerHTML = zeigen ? `<button class="rundknopf stift ploppen" data-aktion="notiz-bearbeiten" aria-label="Notiz bearbeiten">${I.stift}</button>` : '';
}

function umdrehen(an) {
  sitzung.umgedreht = an;
  document.getElementById('karteInnen')?.classList.toggle('umgedreht', an);
}

function antwortAbgeben() {
  const feld = document.getElementById('antwort');
  if (!feld || !feld.value.trim() || sitzung.ergebnis) return;
  const k = sitzung.karte;
  bewerten(antwortPruefen(feld.value, sitzung.richtung === 'en-de' ? k.de : k.en));
}

let weiterTimer = null;

function bewerten(ergebnis) {
  if (!sitzung?.karte || sitzung.ergebnis) return;
  const k = sitzung.karte;
  const modus = zustand.einstellungen.modus;
  sitzung.ergebnis = ergebnis;
  serieAktualisieren();
  const huelle = document.getElementById('karteHuelle');
  const bereich = document.getElementById('kartenBereich');
  const begleiter = document.getElementById('begleiter');

  if (ergebnis === 'falsch') {
    k.fach = 1;
    lernStandZeichnen();
    zustand.combo = 0;
    speichern();
    umdrehen(true);
    animieren(huelle, 'schuetteln');
    animieren(begleiter, 'schuetteln');
    ton('falsch');
    vibrieren([70, 50, 70]);
  } else {
    k.fach = Math.min(5, k.fach + 1);
    lernStandZeichnen();
    zustand.combo += 1;
    const basis = ergebnis === 'fast' ? 10 : (modus === 'tippen' ? 15 : 10);
    const bonus = zustand.combo >= 3 ? 5 : 0;
    const plus = basis + bonus;
    const vorher = Math.floor(zustand.punkte / EI_PUNKTE);
    zustand.punkte += plus;
    const neuesEi = Math.floor(zustand.punkte / EI_PUNKTE) > vorher;
    if (neuesEi) zustand.eier += 1;
    speichern();
    umdrehen(true);
    animieren(huelle, 'leuchten');
    animieren(begleiter, 'huepfen');
    konfetti(bereich);
    schweben(bereich, '+' + plus);
    punkteAktualisieren();
    if (neuesEi) { toast('Du hast ein Ei bekommen! 🥚'); ton('ei'); }
    else { if (zustand.combo >= 3) toast(zustand.combo + 'er Serie! Bonus +5'); ton('richtig'); }
    vibrieren(40);
  }
  steuerungZeichnen();
  if (modus === 'aufdecken') {
    clearTimeout(weiterTimer);
    weiterTimer = setTimeout(weiter, 1500);
  }
}

function weiter() {
  clearTimeout(weiterTimer);
  if (!location.hash.startsWith('#/lernen/')) return;
  umdrehen(false);
  setTimeout(() => { naechsteKarte(); render(); }, 280);
}

function notizBearbeiten() {
  const k = sitzung.karte;
  sitzung.notizOffen = true;
  clearTimeout(weiterTimer);
  const bereich = document.getElementById('kartenBereich');
  const ed = document.createElement('div');
  ed.className = 'notiz-editor';
  ed.innerHTML = `
    <span class="wort">${esc(sitzung.richtung === 'en-de' ? k.de : k.en)}</span>
    <textarea aria-label="Notiz auf der Karte" placeholder="Schreib hier deine Notiz …" maxlength="1000">${esc(k.notiz || '')}</textarea>
    <button class="knopf" data-aktion="notiz-fertig">Fertig</button>`;
  bereich.append(ed);
  stiftZeichnen();
  const ta = ed.querySelector('textarea');
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}

function notizFertig() {
  const ed = document.querySelector('.notiz-editor');
  if (!ed) return;
  sitzung.karte.notiz = ed.querySelector('textarea').value.trim();
  speichern();
  ed.remove();
  sitzung.notizOffen = false;
  document.getElementById('notizAnzeige').innerHTML = notizHtml(sitzung.karte);
  karteAnpassen();
  stiftZeichnen();
  toast('Notiz gespeichert');
  ton('gespeichert');
}

// ---------- Ei öffnen ----------

function eiOeffnen() {
  if (zustand.eier < 1 || !TIERE.length) return;
  zustand.eier -= 1;
  speichern();
  clearTimeout(weiterTimer);
  const d = blattOeffnen(`<div class="popup" role="dialog" aria-modal="true" aria-label="Ei schlüpft">
      <svg class="ei-gross" viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="68" rx="40" ry="52" fill="#FFF1D6" stroke="#F2C98B" stroke-width="4"/><circle cx="44" cy="56" r="9" fill="#FFC4D4"/><circle cx="74" cy="84" r="11" fill="#CDEBFF"/><circle cx="80" cy="44" r="6" fill="#D9F5EA"/><path d="M30 64 L42 58 L50 68 L60 60" stroke="#E0B272" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <p class="fredoka" style="font-size:22px">Da tut sich was …</p></div>`, { mitte: true });
  ton('klick');
  vibrieren([30, 60, 30, 60, 30]);
  setTimeout(() => {
    const t = tierZiehen();
    const neu = tierBekommen(t);
    const popup = d.querySelector('.popup');
    popup.innerHTML = `
      <div class="funkeln">
        ${funkelStern('#FFD66B', 'left:0;top:10px')}
        ${funkelStern('#B79CFF', 'right:6px;top:0;animation-delay:.4s')}
        ${funkelStern('#FF9DB8', 'right:0;bottom:14px;animation-delay:.8s')}
        <span class="ploppen">${tierRund(t.id, 150)}</span>
      </div>
      <p class="fredoka" style="font-size:24px">${esc(t.name)}!</p>
      ${seltenChip(t)}
      <p class="leise">${neu ? 'Neu in deinem Zoo! Es ist jetzt dein Begleiter.' : 'Das hast du schon – jetzt ' + zustand.zoo[t.id] + '×!'}</p>
      <div style="display:flex;gap:8px;width:100%;margin-top:4px">
        <button class="knopf zweit" style="flex:1" data-aktion="zoo-nach-ei">Zum Zoo</button>
        <button class="knopf haupt" style="flex:1" data-aktion="ei-schliessen">Weiter</button>
      </div>`;
    ton('schluepfen');
    vibrieren(80);
    punkteAktualisieren();
  }, 1600);
}

// ---------- Zoo ----------

function seiteZoo() {
  const begleiter = zustand.begleiter;
  return `
  <header class="kopf"><div><p class="leise">${anzahlGesammelt()} von ${TIERE.length} gefunden</p><h1>Mein Zoo</h1></div></header>
  ${kopfPunkte()}
  <p class="leise" style="margin-top:16px;font-size:14px">Sammle Punkte, öffne Eier und finde alle Tierbabys! Tippe auf ein Tier, um es als Begleiter zu wählen.</p>
  <div class="zoo">
    ${TIERE.map(t => {
      const n = zustand.zoo[t.id] || 0;
      return `<button class="zoo-feld${t.id === begleiter ? ' ist-begleiter' : ''}" data-aktion="tier" data-id="${t.id}" aria-label="${n ? esc(t.name) : 'Noch nicht gefunden'}">
        ${n > 1 ? `<span class="mal">${n}×</span>` : ''}
        ${tierRund(t.id, 76, !n)}
        <span class="name">${n ? esc(t.name) : '???'}</span>
        ${seltenChip(t)}
      </button>`;
    }).join('')}
  </div>
  ${untereLeiste('zoo')}`;
}

function tierZeigen(id) {
  const t = tier(id);
  if (!zustand.zoo[id]) { toast('Noch nicht gefunden – sammle Punkte für Eier!'); return; }
  const istBegleiter = zustand.begleiter === id;
  blattOeffnen(`
    <div style="display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
      ${tierRund(id, 200)}
      <h2>${esc(t.name)}</h2>
      ${seltenChip(t)}
      <p class="leise">${zustand.zoo[id]}× gefunden</p>
      ${istBegleiter
        ? '<p class="leise" style="color:var(--lila)">Das ist dein Begleiter beim Lernen.</p>'
        : `<button class="knopf haupt breit" data-aktion="begleiter" data-id="${id}">Als Begleiter wählen</button>`}
    </div>`);
}

// ---------- Vokabelliste einer Lektion ----------

function seiteListe(id) {
  const l = lektion(id);
  if (!l) return `<button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Zurück</button><p class="leer">Diese Lektion gibt es nicht mehr.</p>`;
  return `
  <button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Lektionen</button>
  <div class="kopf" style="margin-top:4px">
    <h1 style="overflow-wrap:anywhere">${esc(l.name)}</h1>
    <div style="display:flex;gap:8px;flex:none">
      ${zustand.lektionen.length > 1 ? `<button class="rundknopf" data-aktion="verschieben" data-id="${l.id}" aria-label="In andere Lektion verschieben" style="color:var(--lila)">${I.verschieben}</button>` : ''}
      <button class="rundknopf" data-aktion="umbenennen" data-id="${l.id}" aria-label="Lektion umbenennen" style="color:var(--lila)">${I.stift}</button>
    </div>
  </div>
  <p class="leise" style="margin-top:4px">${l.karten.length} ${l.karten.length === 1 ? 'Vokabel' : 'Vokabeln'}</p>
  <div class="knopf-reihe">
    <button class="knopf haupt" data-aktion="lernen" data-id="${l.id}" ${l.karten.length ? '' : 'disabled'}>Lernen</button>
    <button class="knopf zweit" data-aktion="hinzufuegen" data-id="${l.id}">${I.plus} Vokabeln</button>
    <button class="knopf zweit" data-aktion="teilen" data-id="${l.id}">${I.teilen} Teilen</button>
  </div>
  <div style="margin-top:18px">
    ${l.karten.length ? '<p class="leise" style="margin-bottom:8px">Tippe auf eine Vokabel, um sie zu ändern. Mit dem Mülleimer löschst du sie.</p>' + l.karten.map(k => `
      <div class="vokabel-reihe">
      <button class="vokabel-zeile" data-aktion="karte-bearbeiten" data-id="${k.id}">
        <span class="texte"><span class="en">${esc(k.en)}</span><br><span class="de">${esc(k.de)}</span>${k.notiz ? `<br><span class="de" style="font-size:12px">✎ ${esc(k.notiz)}</span>` : ''}</span>
        <span class="fach" aria-label="Fach ${k.fach} von 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= k.fach ? 'voll' : ''}"></i>`).join('')}</span>
      </button>
      <button class="klein-weg" data-aktion="karte-loeschen" data-id="${k.id}" aria-label="„${esc(k.en)}“ löschen">${I.muell}</button>
      </div>`).join('') : '<p class="leise">Noch keine Vokabeln in dieser Lektion.</p>'}
  </div>
  <button class="knopf rot breit" style="margin-top:20px" data-aktion="lektion-loeschen" data-id="${l.id}">${I.muell} Lektion löschen</button>
  ${untereLeiste('')}`;
}

function karteBearbeiten(id) {
  const f = findeKarte(id);
  if (!f) return;
  const k = f.karte;
  blattOeffnen(`
    <h2>Vokabel bearbeiten</h2>
    <label class="feld">Englisch<input id="bEn" value="${esc(k.en)}" maxlength="200" autocapitalize="off"></label>
    <label class="feld">Deutsch<input id="bDe" value="${esc(k.de)}" maxlength="200"></label>
    <label class="feld">Notiz<textarea id="bNotiz" maxlength="1000" placeholder="Beispielsatz, Eselsbrücke, Mehrzahl …">${esc(k.notiz || '')}</textarea></label>
    <div class="zwei" style="margin-top:16px">
      <button class="knopf rot" data-aktion="karte-loeschen" data-id="${k.id}">Löschen</button>
      <button class="knopf haupt" data-aktion="karte-speichern" data-id="${k.id}">Speichern</button>
    </div>`);
}

// ---------- Gelöschte Vokabel zurückholen ----------

let geloescht = null;
let rueckTimer = null;

// Neu zeichnen, ohne nach oben zu springen
function renderAnOrt() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

function rueckgaengigZeigen(text) {
  let r = document.getElementById('rueck');
  if (!r) {
    r = document.createElement('div');
    r.id = 'rueck';
    r.setAttribute('role', 'status');
    document.body.append(r);
  }
  r.innerHTML = `<span>${esc(text)}</span><button data-aktion="rueckgaengig">Rückgängig</button>`;
  r.classList.add('zeigen');
  clearTimeout(rueckTimer);
  rueckTimer = setTimeout(rueckgaengigVerstecken, 6000);
}

function rueckgaengigVerstecken() {
  document.getElementById('rueck')?.classList.remove('zeigen');
  geloescht = null;
}

// ---------- Von Hand eintippen ----------

function lektionAuswahl(vorgabe) {
  const opts = zustand.lektionen.map(l => `<option value="${l.id}" ${l.id === vorgabe ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  const neuName = 'Lektion vom ' + new Date().toLocaleDateString('de-DE');
  return `
    <label class="feld">In welche Lektion?
      <select id="lekWahl">${opts}<option value="__neu" ${!vorgabe || !lektion(vorgabe) ? 'selected' : ''}>+ Neue Lektion …</option></select>
    </label>
    <label class="feld" id="lekNeuFeld">Name der neuen Lektion<input id="lekNeu" placeholder="z. B. Unit 3" value="${esc(neuName)}" maxlength="60"></label>`;
}

function lektionAusAuswahl() {
  const wahl = document.getElementById('lekWahl')?.value;
  if (wahl && wahl !== '__neu') return lektion(wahl);
  const name = document.getElementById('lekNeu')?.value || '';
  const l = lektionAnlegen(name);
  return l;
}

function lekWahlVerknuepfen() {
  const sel = document.getElementById('lekWahl');
  const feld = document.getElementById('lekNeuFeld');
  if (!sel || !feld) return;
  const pruefen = () => feld.classList.toggle('versteckt', sel.value !== '__neu');
  sel.addEventListener('change', pruefen);
  pruefen();
}

let handZaehler = 0;

function seiteNeu(lekId) {
  handZaehler = 0;
  return `
  <button class="zurueck" data-aktion="zurueck">${I.zurueck} Zurück</button>
  <h1 style="margin-top:4px">Vokabeln eintippen</h1>
  <form class="box" id="handForm" autocomplete="off">
    ${lektionAuswahl(lekId)}
    <label class="feld">Englisch<input id="hEn" required maxlength="200" autocapitalize="off" placeholder="z. B. the puppy" enterkeyhint="next"></label>
    <label class="feld">Deutsch<input id="hDe" required maxlength="200" placeholder="z. B. der Welpe" enterkeyhint="next"></label>
    <label class="feld">Notiz (freiwillig)<textarea id="hNotiz" maxlength="1000" placeholder="Beispielsatz, Eselsbrücke, Mehrzahl …"></textarea></label>
    <div class="zwei" style="margin-top:16px">
      <button type="button" class="knopf zweit" data-aktion="hand-fertig">Fertig</button>
      <button type="submit" class="knopf haupt">Speichern</button>
    </div>
    <p class="leise" id="handInfo" style="margin-top:10px;text-align:center"></p>
  </form>`;
}

let handLektionId = null;

function handSpeichern() {
  const en = document.getElementById('hEn').value.trim();
  const de = document.getElementById('hDe').value.trim();
  if (!en || !de) { toast('Bitte Englisch und Deutsch ausfüllen'); return; }
  let l = handLektionId && lektion(handLektionId);
  if (!l) {
    l = lektionAusAuswahl();
    handLektionId = l.id;
    // Auswahl festhalten, damit nicht bei jeder Vokabel eine neue Lektion entsteht
    const sel = document.getElementById('lekWahl');
    sel.insertAdjacentHTML('afterbegin', `<option value="${l.id}">${esc(l.name)}</option>`);
    sel.value = l.id;
    document.getElementById('lekNeuFeld').classList.add('versteckt');
  }
  karteAnlegen(l, en, de, document.getElementById('hNotiz').value);
  speichern();
  handZaehler++;
  ton('gespeichert');
  document.getElementById('hEn').value = '';
  document.getElementById('hDe').value = '';
  document.getElementById('hNotiz').value = '';
  document.getElementById('handInfo').textContent = `Gespeichert! ${handZaehler} ${handZaehler === 1 ? 'Vokabel' : 'Vokabeln'} in „${l.name}“.`;
  document.getElementById('hEn').focus();
}

// ---------- Foto → Vokabeln ----------

let foto = null; // { status: 'laden'|'fertig'|'fehler', text, anteil, paare, fehler }

async function fotoVerarbeiten(datei) {
  foto = { status: 'laden', text: 'Bild wird vorbereitet …', anteil: 0, paare: [] };
  gehe('#/foto');
  try {
    const { erkennen } = await import(kiBereit() ? './ki.js' : './ocr.js');
    const paare = await erkennen(datei, (text, anteil) => {
      if (!foto || foto.status !== 'laden') return;
      foto.text = text; foto.anteil = anteil || 0;
      const t = document.getElementById('ladeText');
      const b = document.getElementById('ladeBalken');
      if (t) t.textContent = text;
      if (b) b.style.width = Math.round((anteil || 0) * 100) + '%';
    });
    foto = { status: 'fertig', paare };
    ton(paare.length ? 'ei' : 'falsch');
  } catch (e) {
    console.error(e);
    foto = { status: 'fehler', fehler: e.message || String(e), art: e.art };
  }
  if (location.hash === '#/foto') render();
}

function seiteFoto() {
  if (!foto) return `<button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Zurück</button><p class="leer">Kein Foto ausgewählt.</p>`;
  if (foto.status === 'laden') {
    return `
    <div class="box lade-box">
      ${tierRund(zustand.begleiter || 'kueken', 96)}
      <h2>Ich lese deine Vokabeln …</h2>
      <p class="leise" id="ladeText" style="margin-top:8px">${esc(foto.text)}</p>
      <div class="balken" style="margin-top:14px"><div id="ladeBalken" style="width:${Math.round(foto.anteil * 100)}%"></div></div>
      <p class="leise" style="margin-top:14px;font-weight:600">Beim ersten Mal dauert es etwas länger, danach geht es schneller.</p>
    </div>`;
  }
  if (foto.status === 'fehler' || !foto.paare.length) {
    return `
    <button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Zurück</button>
    <div class="leer" style="margin-top:12px">
      ${tierRund(zustand.begleiter || 'kueken', 96)}
      <h2 style="margin-top:12px">Ich konnte keine Vokabeln finden</h2>
      <p>${foto.fehler ? esc(foto.fehler) + '<br>' : ''}${foto.art === 'schluessel' || foto.art === 'netz' || foto.art === 'limit' ? '' : 'Tipps: Gutes Licht, Handy ruhig halten, nur die Vokabelliste aufs Bild nehmen.'}</p>
      ${foto.art === 'schluessel' ? `<button class="knopf haupt breit" style="margin-top:14px" data-aktion="ki-einrichten">Schlüssel prüfen</button>` : ''}
      <div class="zwei" style="margin-top:16px">
        <button class="knopf zweit" data-aktion="foto" data-quelle="galerie">Galerie</button>
        <button class="knopf haupt" data-aktion="foto" data-quelle="kamera">${I.kamera} Neues Foto</button>
      </div>
    </div>`;
  }
  return `
  <button class="zurueck" data-aktion="foto-abbrechen">${I.zurueck} Abbrechen</button>
  <h1 style="margin-top:4px">${foto.paare.length} Vokabeln gefunden</h1>
  <p class="leise" style="margin-top:6px;font-size:14px">Prüfe die Liste: Tippe in ein Feld, um etwas zu verbessern. Mit ✕ löschst du falsche Zeilen.</p>
  <div class="box">
    ${lektionAuswahl(fotoZiel)}
  </div>
  <div class="knopf-reihe">
    <button class="knopf zweit" data-aktion="seiten-tauschen">${I.tauschen} Seiten tauschen</button>
    <button class="knopf zweit" data-aktion="zeile-neu">${I.plus} Zeile</button>
  </div>
  <div class="paar-kopf"><span>ENGLISCH</span><span>DEUTSCH</span><span></span></div>
  <div id="paare">${foto.paare.map((p, i) => paarZeile(p, i)).join('')}</div>
  <button class="knopf haupt breit" style="margin-top:14px" data-aktion="foto-speichern">Vokabeln speichern</button>`;
}

// ---------- Text einfügen ----------

let textEntwurf = '';

function seiteText() {
  return `
  <button class="zurueck" data-aktion="gehe" data-ziel="#/">${I.zurueck} Zurück</button>
  <h1 style="margin-top:4px">Text einfügen</h1>
  <div class="box" style="margin-top:12px">
    <h2 style="font-size:18px">So geht's mit Claude</h2>
    <ol class="schritte">
      <li>Tippe auf <b>„Satz kopieren“</b>.</li>
      <li>Öffne Claude, mache ein Foto von der Buchseite und füge den Satz dazu ein.</li>
      <li>Kopiere Claudes Antwort und füge sie unten ein.</li>
    </ol>
    <button class="knopf zweit breit" style="margin-top:10px" data-aktion="satz-kopieren">Satz kopieren</button>
  </div>
  <label class="feld" style="margin-top:16px">Vokabeln (eine pro Zeile: englisch | deutsch | notiz)
    <textarea id="textEingabe" rows="10" placeholder="task | Aufgabe | Please do this task.&#10;logistics | Logistik" autocapitalize="off" spellcheck="false">${esc(textEntwurf)}</textarea>
  </label>
  ${navigator.clipboard?.readText ? `<button class="knopf zweit breit" style="margin-top:10px" data-aktion="text-einfuegen">Aus der Zwischenablage einfügen</button>` : ''}
  <button class="knopf haupt breit" style="margin-top:10px" data-aktion="text-pruefen">Vokabeln übernehmen</button>
  ${untereLeiste('')}`;
}

function textPruefen() {
  const feld = document.getElementById('textEingabe');
  textEntwurf = feld?.value || '';
  const paare = textZuPaaren(textEntwurf);
  if (!paare.length) {
    toast('Ich finde keine Vokabeln. Bitte eine pro Zeile: englisch | deutsch');
    ton('falsch');
    return;
  }
  textEntwurf = '';
  foto = { status: 'fertig', paare };
  ton('ei');
  gehe('#/foto');
}

function paarZeile(p, i) {
  return `<div class="paar" data-i="${i}">
    <input aria-label="Englisch, Zeile ${i + 1}" value="${esc(p.en)}" data-feld="en" class="${p.en ? '' : 'leer-feld'}" autocapitalize="off">
    <input aria-label="Deutsch, Zeile ${i + 1}" value="${esc(p.de)}" data-feld="de" class="${p.de ? '' : 'leer-feld'}">
    <button class="weg" data-aktion="zeile-weg" data-i="${i}" aria-label="Zeile ${i + 1} löschen">${I.x}</button>
    ${p.notiz ? `<textarea aria-label="Notiz, Zeile ${i + 1}" data-feld="notiz" placeholder="Notiz" rows="3" class="paar-notiz">${esc(p.notiz)}</textarea>` : ''}
  </div>`;
}

function fotoFelderUebernehmen() {
  document.querySelectorAll('#paare .paar').forEach(z => {
    const p = foto.paare[+z.dataset.i];
    z.querySelectorAll('input, textarea').forEach(inp => { p[inp.dataset.feld] = inp.value; });
  });
}

function paareNeuZeichnen() {
  document.getElementById('paare').innerHTML = foto.paare.map((p, i) => paarZeile(p, i)).join('');
}

function fotoSpeichern() {
  fotoFelderUebernehmen();
  const gute = foto.paare.filter(p => p.en.trim() && p.de.trim());
  const halbe = foto.paare.filter(p => (p.en.trim() || p.de.trim()) && !(p.en.trim() && p.de.trim())).length;
  if (!gute.length) { toast('Es gibt noch keine vollständige Zeile.'); return; }
  const l = lektionAusAuswahl();
  for (const p of gute) karteAnlegen(l, p.en, p.de, p.notiz || '');
  speichern();
  foto = null;
  fotoZiel = null;
  ton('gespeichert');
  toast(`${gute.length} Vokabeln gespeichert!${halbe ? ' ' + halbe + ' unvollständige Zeilen übersprungen.' : ''}`);
  gehe('#/liste/' + l.id);
}

// ---------- Teilen & Empfangen ----------

async function lektionTeilen(id) {
  const l = lektion(id);
  if (!l) return;
  const json = JSON.stringify(lektionExport(l), null, 2);
  const dateiname = l.name.replace(/[^\wäöüÄÖÜß -]/g, '').trim().replace(/\s+/g, '-') || 'lektion';
  const datei = new File([json], dateiname + '.vokabeln.json', { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [datei] })) {
      await navigator.share({ files: [datei], title: 'Vokabeln: ' + l.name, text: 'Vokabeln für die Lern-App: ' + l.name });
      return;
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei);
  a.download = datei.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Datei gespeichert – du kannst sie jetzt verschicken.');
}

async function importieren(datei) {
  try {
    const text = await datei.text();
    const l = lektionImport(JSON.parse(text));
    toast(`„${l.name}“ mit ${l.karten.length} Vokabeln geladen!`);
    ton('gespeichert');
    gehe('#/liste/' + l.id);
  } catch (e) {
    toast(e instanceof SyntaxError ? 'Die Datei konnte nicht gelesen werden.' : e.message);
  }
}

// ---------- Klicks ----------

document.addEventListener('click', e => {
  const el = e.target.closest('[data-aktion]');
  if (!el || el.disabled) return;
  const a = el.dataset.aktion;
  const id = el.dataset.id;
  switch (a) {
    case 'gehe': blattSchliessen(); gehe(el.dataset.ziel); break;
    case 'zurueck': history.length > 1 ? history.back() : gehe('#/'); break;
    case 'ton':
      zustand.einstellungen.ton = !zustand.einstellungen.ton; speichern();
      el.innerHTML = zustand.einstellungen.ton ? I.ton : I.stumm;
      el.setAttribute('aria-label', zustand.einstellungen.ton ? 'Ton ausschalten' : 'Ton einschalten');
      ton('klick');
      break;
    case 'installieren':
      if (installEreignis) { installEreignis.prompt(); installEreignis.userChoice.finally(() => { installEreignis = null; render(); }); }
      break;
    case 'hinzufuegen': menueHinzufuegen(id || null); break;
    case 'foto': {
      const quelle = el.dataset.quelle === 'kamera' ? 'kamera' : 'galerie';
      if (!kiBereit()) { kiEinrichten(quelle); break; }
      blattSchliessen();
      document.getElementById(quelle).click();
      break;
    }
    case 'ki-einrichten': kiEinrichten(); break;
    case 'ki-speichern': kiSpeichern(); break;
    case 'ki-entfernen':
      localStorage.removeItem('lernen.gemini.schluessel'); localStorage.removeItem('lernen.gemini.modell');
      blattSchliessen(); toast('Schlüssel entfernt'); break;
    case 'importieren': blattSchliessen(); document.getElementById('importDatei').click(); break;
    case 'lernen': lernenStarten(id); break;
    case 'einstellung':
      if (sitzung?.ergebnis || sitzung?.notizOffen) return;
      zustand.einstellungen[el.dataset.feld] = el.dataset.wert; speichern();
      if (el.dataset.feld === 'richtung') { sitzung.richtung = el.dataset.wert === 'mix' ? (Math.random() < .5 ? 'en-de' : 'de-en') : el.dataset.wert; }
      sitzung.umgedreht = false;
      render();
      break;
    case 'umdrehen':
      if (sitzung.notizOffen) return;
      if (zustand.einstellungen.modus === 'tippen' && !sitzung.ergebnis) { document.getElementById('antwort')?.focus(); return; }
      if (zustand.einstellungen.modus === 'aufdecken' && sitzung.ergebnis) return;
      umdrehen(!sitzung.umgedreht);
      ton('klick');
      steuerungZeichnen();
      break;
    case 'bewerten': bewerten(el.dataset.wert); break;
    case 'pruefen': antwortAbgeben(); break;
    case 'weiter': weiter(); break;
    case 'notiz-bearbeiten': notizBearbeiten(); break;
    case 'notiz-fertig': notizFertig(); break;
    case 'ei-oeffnen': eiOeffnen(); break;
    case 'ei-schliessen':
      blattSchliessen();
      if (!location.hash.startsWith('#/lernen/')) render();
      else if (sitzung?.ergebnis && zustand.einstellungen.modus === 'aufdecken') weiter();
      break;
    case 'zoo-nach-ei': blattSchliessen(); if (sitzung?.ergebnis) naechsteKarte(); gehe('#/zoo'); break;
    case 'tier': tierZeigen(id); break;
    case 'begleiter':
      zustand.begleiter = id; speichern(); blattSchliessen(); render();
      toast(tier(id).name + ' begleitet dich jetzt!');
      break;
    case 'umbenennen': {
      const l = lektion(id);
      blattOeffnen(`<h2>Lektion umbenennen</h2>
        <label class="feld">Name<input id="neuerName" value="${esc(l.name)}" maxlength="60"></label>
        <button class="knopf haupt breit" style="margin-top:16px" data-aktion="umbenennen-ok" data-id="${id}">Speichern</button>`);
      break;
    }
    case 'umbenennen-ok': {
      const name = document.getElementById('neuerName').value.trim();
      if (name) { lektion(id).name = name; speichern(); }
      blattSchliessen(); render();
      break;
    }
    case 'teilen': lektionTeilen(id); break;
    case 'lektion-loeschen': {
      const l = lektion(id);
      blattOeffnen(`<h2>„${esc(l.name)}“ löschen?</h2>
        <p class="leise" style="margin-top:8px;font-size:14px">Alle ${l.karten.length} Vokabeln dieser Lektion werden gelöscht. Deine Punkte und Tiere bleiben.</p>
        <div class="zwei" style="margin-top:16px">
          <button class="knopf zweit" data-aktion="schliessen">Abbrechen</button>
          <button class="knopf rot" data-aktion="lektion-loeschen-ok" data-id="${id}">Löschen</button>
        </div>`);
      break;
    }
    case 'verschieben': {
      const l = lektion(id);
      const andere = zustand.lektionen.filter(x => x.id !== id);
      blattOeffnen(`<h2>In andere Lektion verschieben</h2>
        <p class="leise" style="margin-top:6px;font-size:14px">Alle ${l.karten.length} Vokabeln von „${esc(l.name)}“ kommen in die Lektion, die du hier wählst. „${esc(l.name)}“ wird danach gelöscht.</p>
        ${andere.map(x => `<button class="menue-punkt" data-aktion="verschieben-wahl" data-id="${id}" data-nach="${x.id}"><span class="symbol">${I.liste}</span><span><b>${esc(x.name)}</b><span>${x.karten.length} ${x.karten.length === 1 ? 'Vokabel' : 'Vokabeln'}</span></span></button>`).join('')}`);
      break;
    }
    case 'verschieben-wahl': {
      const von = lektion(id), nach = lektion(el.dataset.nach);
      blattOeffnen(`<h2>Wirklich verschieben?</h2>
        <p class="leise" style="margin-top:8px;font-size:14px">Alle ${von.karten.length} Vokabeln von „${esc(von.name)}“ nach „${esc(nach.name)}“ verschieben? Notizen und Lernstand bleiben erhalten. „${esc(von.name)}“ wird danach gelöscht.</p>
        <div class="zwei" style="margin-top:16px">
          <button class="knopf zweit" data-aktion="schliessen">Abbrechen</button>
          <button class="knopf haupt" data-aktion="verschieben-ok" data-id="${id}" data-nach="${nach.id}">Verschieben</button>
        </div>`);
      break;
    }
    case 'verschieben-ok': {
      const nachId = el.dataset.nach;
      const erg = lektionVerschieben(id, nachId);
      blattSchliessen();
      if (!erg) break;
      if (sitzung && (sitzung.quelle === id || sitzung.quelle === nachId)) sitzung = null;
      toast(`${erg.neu} ${erg.neu === 1 ? 'Vokabel' : 'Vokabeln'} verschoben${erg.doppelt ? ', ' + erg.doppelt + ' doppelte zusammengelegt' : ''}`);
      ton('gespeichert');
      gehe('#/liste/' + nachId);
      break;
    }
    case 'lektion-loeschen-ok': lektionLoeschen(id); blattSchliessen(); toast('Lektion gelöscht'); gehe('#/'); break;
    case 'schliessen': blattSchliessen(); break;
    case 'karte-bearbeiten': karteBearbeiten(id); break;
    case 'karte-speichern': {
      const f = findeKarte(id);
      const en = document.getElementById('bEn').value.trim();
      const de = document.getElementById('bDe').value.trim();
      if (!en || !de) { toast('Englisch und Deutsch dürfen nicht leer sein'); return; }
      Object.assign(f.karte, { en, de, notiz: document.getElementById('bNotiz').value.trim() });
      speichern(); blattSchliessen(); render(); toast('Gespeichert');
      break;
    }
    case 'karte-loeschen': {
      const f = findeKarte(id);
      if (!f) break;
      const index = f.lektion.karten.findIndex(k => k.id === id);
      geloescht = { lektionId: f.lektion.id, karte: f.karte, index };
      f.lektion.karten.splice(index, 1);
      speichern(); blattSchliessen(); renderAnOrt();
      rueckgaengigZeigen('„' + f.karte.en + '“ gelöscht');
      break;
    }
    case 'rueckgaengig': {
      const l = geloescht && lektion(geloescht.lektionId);
      if (l) { l.karten.splice(geloescht.index, 0, geloescht.karte); speichern(); renderAnOrt(); toast('Wiederhergestellt'); }
      geloescht = null; rueckgaengigVerstecken();
      break;
    }
    case 'hand-fertig': {
      const l = handLektionId && lektion(handLektionId);
      handLektionId = null;
      gehe(l ? '#/liste/' + l.id : '#/');
      break;
    }
    case 'zeile-weg': fotoFelderUebernehmen(); foto.paare.splice(+el.dataset.i, 1); paareNeuZeichnen(); break;
    case 'zeile-neu':
      fotoFelderUebernehmen(); foto.paare.push({ en: '', de: '', notiz: '' }); paareNeuZeichnen();
      document.querySelector('#paare .paar:last-child input')?.focus();
      break;
    case 'seiten-tauschen':
      fotoFelderUebernehmen();
      foto.paare.forEach(p => { [p.en, p.de] = [p.de, p.en]; });
      paareNeuZeichnen(); toast('Englisch und Deutsch getauscht');
      break;
    case 'foto-speichern': fotoSpeichern(); break;
    case 'satz-kopieren':
      navigator.clipboard?.writeText(SATZ_FUER_CLAUDE)
        .then(() => toast('Satz kopiert – jetzt in Claude einfügen'))
        .catch(() => toast('Kopieren ging nicht'));
      break;
    case 'text-einfuegen':
      navigator.clipboard.readText().then(t => {
        const feld = document.getElementById('textEingabe');
        if (!t) { toast('Die Zwischenablage ist leer'); return; }
        feld.value = feld.value.trim() ? feld.value.trimEnd() + '\n' + t : t;
        textEntwurf = feld.value;
      }).catch(() => toast('Bitte lange ins Feld tippen und „Einfügen“ wählen'));
      break;
    case 'text-pruefen': textPruefen(); break;
    case 'foto-abbrechen': foto = null; gehe('#/'); break;
  }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'handForm') { e.preventDefault(); handSpeichern(); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') blattSchliessen();
});

for (const id of ['kamera', 'galerie']) {
  document.getElementById(id).addEventListener('change', e => {
    const datei = e.target.files[0];
    e.target.value = '';
    if (datei) fotoVerarbeiten(datei);
  });
}
document.getElementById('importDatei').addEventListener('change', e => {
  const datei = e.target.files[0];
  e.target.value = '';
  if (datei) importieren(datei);
});

// ---------- Bildschirme umschalten ----------

let aktuelleSeite = '';

function render() {
  const teile = (location.hash || '#/').slice(2).split('/');
  const [seite, param] = [teile[0] || 'start', teile[1] || ''];
  aktuelleSeite = seite;
  if (seite !== 'lernen') clearTimeout(weiterTimer);
  let html;
  switch (seite) {
    case 'lernen': html = seiteLernen(param); break;
    case 'zoo': html = seiteZoo(); break;
    case 'liste': html = seiteListe(param); break;
    case 'neu': html = seiteNeu(param); handLektionId = null; break;
    case 'foto': html = seiteFoto(); break;
    case 'text': html = seiteText(); break;
    default: html = seiteStart();
  }
  app.innerHTML = html;
  if (seite === 'lernen') { steuerungZeichnen(); karteAnpassen(); }
  if (seite === 'neu' || (seite === 'foto' && foto?.status === 'fertig')) lekWahlVerknuepfen();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => { blattSchliessen(); render(); });

// ---------- Start ----------

(async () => {
  try {
    await tiereLaden();
  } catch (e) {
    console.error('Tiere konnten nicht geladen werden', e);
  }
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Sobald eine neue Version bereit ist, einmal neu laden
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    }
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(err => console.warn('Offline-Modus nicht verfügbar', err));
  }
})();
