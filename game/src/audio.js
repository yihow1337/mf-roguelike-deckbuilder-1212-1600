// A tiny WebAudio kit: every sound is synthesised here, so the game ships no audio files. The
// context only opens after the first key or click, as browsers require, and screenshot mode never
// opens one at all.

export function createAudio(enabled) {
  let context = null;
  let master = null;

  function ready() {
    if (!enabled) return false;
    if (context) return true;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
    return true;
  }

  /** One shaped oscillator note. */
  function tone(frequency, duration, type, gain, slideTo) {
    if (!ready()) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain || 0.5, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** A short burst of filtered noise: impacts and spore bursts. */
  function noise(duration, frequency, gain) {
    if (!ready()) return;
    const now = context.currentTime;
    const frames = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency || 900;
    const amp = context.createGain();
    amp.gain.value = gain === undefined ? 0.5 : gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start(now);
  }

  return {
    /** Opens the context on the first gesture, as the autoplay rules want. */
    unlock() {
      if (ready() && context.state === 'suspended') context.resume();
    },
    card(type) {
      if (type === 'attack') tone(420, 0.1, 'sawtooth', 0.4, 240);
      else if (type === 'power') tone(330, 0.26, 'sine', 0.42, 660);
      else tone(520, 0.12, 'triangle', 0.36, 700);
    },
    hit(amount) {
      noise(0.14, 700 + Math.min(900, amount * 30), 0.45);
      tone(120, 0.12, 'square', 0.22, 70);
    },
    block() {
      tone(300, 0.16, 'sine', 0.32, 520);
      noise(0.08, 1800, 0.14);
    },
    hurt() {
      tone(180, 0.2, 'sawtooth', 0.34, 90);
      noise(0.16, 420, 0.3);
    },
    death() {
      tone(220, 0.5, 'triangle', 0.3, 60);
      noise(0.3, 350, 0.25);
    },
    turn() {
      tone(600, 0.09, 'sine', 0.2, 880);
    },
    upgrade() {
      tone(520, 0.2, 'triangle', 0.3, 1040);
      tone(780, 0.3, 'sine', 0.22, 1300);
    },
    buy() {
      tone(900, 0.08, 'square', 0.22, 1200);
      tone(1200, 0.1, 'sine', 0.18);
    },
    victory() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        window.setTimeout(() => tone(frequency, 0.3, 'triangle', 0.3), index * 110);
      });
    },
    defeat() {
      [440, 370, 294, 220].forEach((frequency, index) => {
        window.setTimeout(() => tone(frequency, 0.42, 'sine', 0.28), index * 150);
      });
    },
  };
}
