// Web Audio API synthesized chess sound effects — zero external assets required

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
  }

  getContext() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 300, endFreq = 180, duration = 0.08, type = 'triangle', volume = 0.14 }) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  move() {
    this.playTone({ freq: 260, endFreq: 140, duration: 0.075, type: 'triangle', volume: 0.16 });
  }

  capture() {
    this.playTone({ freq: 420, endFreq: 110, duration: 0.11, type: 'sawtooth', volume: 0.14 });
  }

  check() {
    this.playTone({ freq: 620, endFreq: 480, duration: 0.14, type: 'sine', volume: 0.18 });
    setTimeout(() => {
      this.playTone({ freq: 780, endFreq: 620, duration: 0.12, type: 'sine', volume: 0.14 });
    }, 65);
  }

  castle() {
    this.move();
    setTimeout(() => this.move(), 80);
  }

  gameOver(win = true) {
    if (win) {
      this.playTone({ freq: 440, endFreq: 440, duration: 0.12, type: 'triangle', volume: 0.15 });
      setTimeout(() => this.playTone({ freq: 554, endFreq: 554, duration: 0.12, type: 'triangle', volume: 0.15 }), 110);
      setTimeout(() => this.playTone({ freq: 659, endFreq: 659, duration: 0.25, type: 'triangle', volume: 0.18 }), 220);
    } else {
      this.playTone({ freq: 330, endFreq: 260, duration: 0.18, type: 'sine', volume: 0.15 });
      setTimeout(() => this.playTone({ freq: 240, endFreq: 170, duration: 0.28, type: 'sine', volume: 0.15 }), 160);
    }
  }

  notify() {
    this.playTone({ freq: 520, endFreq: 680, duration: 0.1, type: 'sine', volume: 0.1 });
  }
}

export const soundEngine = new SoundEngine();
