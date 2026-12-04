let audioCtx = null;
let bgAudio = null;

export function startBackgroundMusic(enabled = true) {
  if (typeof window === 'undefined') return;
  if (!bgAudio) {
    bgAudio = new Audio('/audio/background-music.mp3');
    bgAudio.loop = true;
    bgAudio.volume = 0.35;
  }
  bgAudio.muted = !enabled;
  if (enabled && bgAudio.paused) {
    bgAudio.play().catch(() => {});
  }
}

export function stopBackgroundMusic() {
  if (!bgAudio) return;
  bgAudio.pause();
  bgAudio.currentTime = 0;
}

export function syncBackgroundMusic(enabled) {
  if (!bgAudio) return;
  bgAudio.muted = !enabled;
  if (enabled && bgAudio.paused) {
    bgAudio.play().catch(() => {});
  }
}

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSpellRevealSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [293.66, 369.99, 440.0, 587.33]; // D major mystical arpeggio
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.09);

    gain.gain.setValueAtTime(0.001, now + idx * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.09 + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.75);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.8);
  });
}

export function playMischiefManagedSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [587.33, 440.0, 329.63, 220.0];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.07);

    gain.gain.setValueAtTime(0.001, now + idx * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.05, now + idx * 0.07 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.55);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.07);
    osc.stop(now + idx * 0.07 + 0.6);
  });
}

let bgAudio = null;

export function startBackgroundMusic(enabled = true) {
  if (typeof window === 'undefined') return;
  if (!bgAudio) {
    bgAudio = new Audio('/audio/background-music.mp3');
    bgAudio.loop = true;
    bgAudio.volume = 0.35;
  }
  bgAudio.muted = !enabled;
  if (enabled && bgAudio.paused) {
    bgAudio.play().catch(() => {});
  }
}

export function stopBackgroundMusic() {
  if (!bgAudio) return;
  bgAudio.pause();
  bgAudio.currentTime = 0;
}

export function syncBackgroundMusic(enabled) {
  if (!bgAudio) return;
  bgAudio.muted = !enabled;
  if (enabled && bgAudio.paused) {
    bgAudio.play().catch(() => {});
  }
}
