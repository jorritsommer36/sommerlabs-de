"use client";

/**
 * Rückmeldung beim Erfassen.
 *
 * Auf iOS-Safari steht `navigator.vibrate` nicht zur Verfügung; Vibration ist
 * deshalb nur Progressive Enhancement. Primärkanal sind Farbe und Bewegung,
 * optional ein kurzer Ton (Abschnitt 15).
 */
import { getSettings } from "@/lib/settings";

let audioContext: AudioContext | null = null;

function tone(frequency: number, durationMs: number) {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioContext ??= new Ctor();
    if (audioContext.state === "suspended") void audioContext.resume();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + durationMs / 1000);
    osc.connect(gain).connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + durationMs / 1000);
  } catch {
    /* Ton ist Beiwerk — Fehler bleiben folgenlos. */
  }
}

function buzz(pattern: number | number[]) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* Nicht verfügbar: kein Problem. */
  }
}

export function feedbackNew() {
  const s = getSettings();
  if (s.sound) tone(880, 120);
  if (s.haptics) buzz([12, 40, 18]);
}

export function feedbackKnown() {
  const s = getSettings();
  if (s.sound) tone(440, 90);
  if (s.haptics) buzz(10);
}

export function feedbackError() {
  const s = getSettings();
  if (s.sound) tone(220, 140);
  if (s.haptics) buzz([20, 60, 20]);
}
