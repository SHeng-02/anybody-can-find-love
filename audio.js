/* =========================================================
   SoundEngine — Procedural Web Audio + VHS Voice Broadcast
   ========================================================= */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientTimer = null;
    this.ambientStep = 0;
    this.ambientStarted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      this.stopAmbient();
    } else {
      this.ensureContext();
      this.startAmbient();
    }
    return this.muted;
  }

  /* Melancholic lo-fi VHS synth progression */
  startAmbient() {
    if (this.ambientStarted || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ambientStarted = true;

    // Nostalgic minor-major7 arpeggio chords (Dm9 -> Bbmaj7 -> Gm7 -> A7sus4)
    const chords = [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 293.66, 349.23, 466.16],
      [220.0, 293.66, 329.63, 440.0],
    ];

    const playChord = () => {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = chords[this.ambientStep % chords.length];
      this.ambientStep++;

      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = idx === 0 ? 'triangle' : 'sine';
        // Slight analog VHS tape pitch wobble
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * (1 + (idx % 2 === 0 ? 0.003 : -0.003)), now + 2.4);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(720, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.018, now + 0.5 + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + 3.2);
      });
    };

    playChord();
    this.ambientTimer = setInterval(playChord, 3200);
  }

  stopAmbient() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    this.ambientStarted = false;
  }

  tone(freq, duration = 0.1, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(680, 0.04, 'square', 0.035);
  }

  typingTick() {
    const jitter = 420 + Math.random() * 180;
    this.tone(jitter, 0.028, 'triangle', 0.03);
  }

  messagePop() {
    this.tone(540, 0.06, 'sine', 0.06, 0);
    this.tone(760, 0.09, 'sine', 0.06, 0.055);
  }

  heartbeat() {
    this.tone(82, 0.13, 'sine', 0.14, 0);
    this.tone(68, 0.16, 'sine', 0.11, 0.16);
  }

  heartToggle(litRatio = 0.5) {
    const freq = 320 + litRatio * 340;
    this.tone(freq, 0.09, 'triangle', 0.065);
  }

  tuneClick(isRed = false) {
    if (isRed) {
      this.tone(523.25, 0.18, 'sine', 0.09, 0);
      this.tone(659.25, 0.22, 'sine', 0.08, 0.06);
      this.tone(783.99, 0.28, 'triangle', 0.07, 0.12);
    } else {
      this.tone(240 + Math.random() * 60, 0.03, 'sawtooth', 0.022);
    }
  }

  shadowPulse(intensity = 0.5) {
    const freq = 58 + intensity * 45;
    this.tone(freq, 0.18, 'sawtooth', 0.03 + intensity * 0.05);
  }

  errorChime() {
    this.tone(240, 0.18, 'sawtooth', 0.08, 0);
    this.tone(185, 0.28, 'sawtooth', 0.09, 0.14);
  }

  winChime() {
    this.tone(440, 0.14, 'triangle', 0.08, 0);
    this.tone(554.37, 0.18, 'triangle', 0.08, 0.11);
    this.tone(659.25, 0.28, 'sine', 0.09, 0.22);
  }

  perfectChime() {
    this.tone(523.25, 0.14, 'triangle', 0.09, 0);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.1);
    this.tone(783.99, 0.18, 'sine', 0.09, 0.2);
    this.tone(1046.5, 0.36, 'sine', 0.1, 0.3);
  }

  staticBurst(durationSec = 0.35) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  /* Stage 8 Radio Broadcast (Web Speech API + harmonic bed + reliable fallback) */
  broadcastVoice(text, isRed, onComplete) {
    // Background radio chord
    if (!this.muted) {
      this.staticBurst(0.22);
      if (isRed) {
        this.tone(261.63, 1.8, 'sine', 0.055, 0.08);
        this.tone(329.63, 1.8, 'sine', 0.05, 0.12);
        this.tone(392.0, 2.0, 'triangle', 0.045, 0.16);
      } else {
        this.tone(196.0, 1.8, 'sawtooth', 0.025, 0.08);
        this.tone(233.08, 1.8, 'sine', 0.04, 0.12);
      }
    }

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (typeof onComplete === 'function') onComplete();
    };

    if (!this.muted && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = isRed ? 0.88 : 0.82;
        utter.pitch = isRed ? 1.04 : 0.78;
        utter.volume = 0.95;

        const voices = window.speechSynthesis.getVoices();
        const enVoice = voices.find(v => /^en/i.test(v.lang));
        if (enVoice) utter.voice = enVoice;

        utter.onend = finishOnce;
        utter.onerror = finishOnce;
        window.speechSynthesis.speak(utter);
        // Safety fallback timer in case browser speechSynthesis stalls
        setTimeout(finishOnce, 3200);
        return;
      } catch (_) {}
    }

    setTimeout(finishOnce, 1800);
  }
}

window.soundEngine = new SoundEngine();
