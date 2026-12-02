// Synthesized sound for Paper Starfall. Every effect is a short oscillator
// sweep made in code with WebAudio; the game ships no audio files. The audio
// context starts on the first user gesture, as browsers require.

export function createAudioEngine() {
  let context = null;

  function ensureContext() {
    if (context === null) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function sweep(startHz, endHz, seconds, type, volume) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(endHz, 1), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds);
  }

  return {
    unlockAudio() {
      ensureContext();
    },
    playShot() {
      sweep(880, 320, 0.07, 'square', 0.05);
    },
    playKill() {
      sweep(240, 60, 0.16, 'sawtooth', 0.09);
    },
    playGraze() {
      sweep(1200, 1800, 0.08, 'sine', 0.07);
    },
    playShard() {
      sweep(660, 990, 0.09, 'sine', 0.08);
    },
    playHit() {
      sweep(180, 40, 0.3, 'sawtooth', 0.14);
    },
    playWaveClear() {
      sweep(523, 784, 0.18, 'triangle', 0.1);
    },
    playPowerup() {
      sweep(440, 880, 0.14, 'triangle', 0.1);
    },
    playGameOver() {
      sweep(392, 98, 0.6, 'triangle', 0.12);
    },
  };
}
