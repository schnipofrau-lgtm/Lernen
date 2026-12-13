// Töne, Vibration, Konfetti und kleine Einblendungen.
import { zustand } from './daten.js';

let ac = null;

export function ton(art) {
  if (!zustand.einstellungen.ton) return;
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    ac = ac || new A();
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime;
    const noten = {
      richtig: [660, 880, 1320],
      falsch: [330, 247],
      ei: [523, 659, 784, 1047],
      schluepfen: [784, 988, 1175, 1568, 1976],
      klick: [520],
      gespeichert: [700, 940]
    }[art] || [600];
    noten.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const t = t0 + i * 0.09;
      o.type = art === 'falsch' ? 'triangle' : 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(art === 'klick' ? 0.05 : 0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.3);
    });
  } catch (e) { /* kein Ton möglich */ }
}

export function vibrieren(muster) {
  try { if (navigator.vibrate) navigator.vibrate(muster); } catch (e) { /* egal */ }
}

const FARBEN = ['#FF9DB8', '#B79CFF', '#7FD6B0', '#FFD66B', '#8FD3FF'];

// Konfetti, das aus der Mitte eines Elements herausfliegt
export function konfetti(element) {
  const box = document.createElement('div');
  box.className = 'konfetti';
  const anzahl = 16;
  for (let i = 0; i < anzahl; i++) {
    const arm = document.createElement('div');
    arm.className = 'konfetti-arm';
    arm.style.transform = `rotate(${(i * 360) / anzahl + Math.random() * 10}deg)`;
    const teil = document.createElement('div');
    teil.className = 'konfetti-teil';
    teil.style.background = FARBEN[i % FARBEN.length];
    teil.style.borderRadius = i % 2 ? '50%' : '3px';
    teil.style.animationDelay = (Math.random() * 0.08) + 's';
    arm.append(teil);
    box.append(arm);
  }
  element.append(box);
  setTimeout(() => box.remove(), 1000);
}

export function schweben(element, text) {
  const s = document.createElement('span');
  s.className = 'schweben';
  s.textContent = text;
  element.append(s);
  setTimeout(() => s.remove(), 1100);
}

let toastTimer = null;
export function toast(text) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = text;
  t.classList.remove('zeigen');
  void t.offsetWidth; // Animation neu starten
  t.classList.add('zeigen');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('zeigen'), 2400);
}

// Startet eine CSS-Animation erneut, auch wenn sie schon einmal lief
export function animieren(element, klasse) {
  if (!element) return;
  element.classList.remove(klasse);
  void element.offsetWidth;
  element.classList.add(klasse);
  setTimeout(() => element.classList.remove(klasse), 900);
}
