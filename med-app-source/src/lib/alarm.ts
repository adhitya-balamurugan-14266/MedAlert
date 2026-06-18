/**
 * alarm.ts — Web Audio API synthesized alarm with gesture-safe unlock.
 *
 * Strategy:
 * - AudioContext is created lazily on first user gesture (unlockAudio).
 * - playAlarm() starts a looping pattern of beeps; stopAlarm() cancels it.
 * - Safe to call playAlarm() before unlockAudio() — it will auto-unlock then play.
 * - Works on Chrome, Firefox, Safari (iOS requires gesture, handled here).
 */

let ctx: AudioContext | null = null;
let stopRequested = false;
let alarmLoopId: ReturnType<typeof setTimeout> | null = null;
let gainNode: GainNode | null = null;

function getContext(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return ctx;
}

/** Call this inside any user-gesture handler (click, keydown, touchstart) to
 *  pre-unlock the AudioContext so alarms can play without a gesture later. */
export async function unlockAudio(): Promise<void> {
  try {
    const context = getContext();
    if (context.state === 'suspended') {
      await context.resume();
    }
    // Play a silent buffer to fully unlock on iOS Safari
    const buf = context.createBuffer(1, 1, 22050);
    const src = context.createBufferSource();
    src.buffer = buf;
    src.connect(context.destination);
    src.start(0);
  } catch {
    // Non-fatal — alarm will attempt resume on play
  }
}

/** Synthesize a single urgent beep at the given frequency and duration. */
function beep(
  frequency: number,
  durationSec: number,
  startTime: number,
  volume = 0.7
): void {
  const context = getContext();
  const osc = context.createOscillator();
  const gain = context.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
  gain.gain.setValueAtTime(volume, startTime + durationSec - 0.02);
  gain.gain.linearRampToValueAtTime(0, startTime + durationSec);

  osc.connect(gain);
  gain.connect(context.destination);
  gainNode = gain;

  osc.start(startTime);
  osc.stop(startTime + durationSec);
}

/** Play one cycle of the alarm pattern (three ascending beeps). */
function playPattern(): void {
  if (stopRequested) return;
  const context = getContext();
  const now = context.currentTime;

  // Three urgent ascending beeps: 880 Hz, 1046 Hz, 1318 Hz
  beep(880, 0.18, now + 0.0);
  beep(1046, 0.18, now + 0.22);
  beep(1318, 0.28, now + 0.44);

  // Schedule next cycle after 1.8 s total
  alarmLoopId = setTimeout(() => {
    if (!stopRequested) playPattern();
  }, 1800);
}

/** Start the alarm. Safe to call multiple times — won't double-play. */
export async function playAlarm(): Promise<void> {
  if (alarmLoopId !== null) return; // already playing
  stopRequested = false;

  try {
    const context = getContext();
    if (context.state === 'suspended') {
      await context.resume();
    }
    playPattern();
  } catch {
    // AudioContext unavailable (e.g., server-side render) — silent fail
  }
}

/** Stop the alarm immediately. */
export function stopAlarm(): void {
  stopRequested = true;
  if (alarmLoopId !== null) {
    clearTimeout(alarmLoopId);
    alarmLoopId = null;
  }
  // Fade out any currently playing gain node
  if (gainNode && ctx) {
    try {
      gainNode.gain.cancelScheduledValues(ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.05);
    } catch {
      // ignore
    }
    gainNode = null;
  }
}

/** True if the alarm is currently playing. */
export function isAlarmPlaying(): boolean {
  return alarmLoopId !== null && !stopRequested;
}
