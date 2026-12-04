// Quiet instrument tones, synthesized at the moment of play. No audio assets or requests.
export function createSound() {
  let context = null, muted = false, lastHit = -10;
  function enable() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) context = new Audio();
    }
    if (context?.state === 'suspended') context.resume().catch(() => {});
  }
  function tone(frequency, time, duration, volume = 0.045, type = 'sine', end = frequency) {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), time + duration);
    gain.gain.setValueAtTime(0.001, time); gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(time); oscillator.stop(time + duration + 0.02);
  }
  function play(event) {
    if (!context || muted || context.state !== 'running') return;
    const now = context.currentTime;
    if (event === 'select') tone(700, now, 0.08, 0.02, 'sine', 920);
    if (event === 'start') [220, 330, 440].forEach((n, i) => tone(n, now + i * 0.12, 0.3, 0.035));
    if (event === 'discovery') [392, 493.88, 587.33, 783.99].forEach((n, i) => tone(n, now + i * 0.13, 0.72, 0.035));
    if (event === 'harvest') tone(180, now, 0.3, 0.025, 'triangle', 290);
    if (event === 'dock') [440, 660].forEach((n, i) => tone(n, now + i * 0.12, 0.3, 0.03));
    if (event === 'hit' && now - lastHit > 0.4) { tone(110, now, 0.2, 0.045, 'triangle', 48); lastHit = now; }
    if (event === 'complete') [261.63, 329.63, 392, 523.25, 659.25].forEach((n, i) => tone(n, now + i * 0.17, 1.3, 0.035));
    if (event === 'lost') [220, 174.61, 130.81].forEach((n, i) => tone(n, now + i * 0.25, 0.8, 0.035));
  }
  return { enable, play, setMuted(value) { muted = value; } };
}
