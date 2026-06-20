class SoundSynthesizer {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = false;
    this.bgmInterval = null;
    this.bgmStep = 0;
    
    // Synthwave bassline notes (frequencies in Hz)
    // A minor / F major / G major progression
    // We use lower octaves for a driving retro synth-bass
    this.progression = [
      // Am
      55.00, 55.00, 110.00, 55.00, 110.00, 55.00, 82.41, 110.00, // A1, A1, A2, A1, A2, A1, E2, A2
      // F
      43.65, 43.65, 87.31, 43.65, 87.31, 43.65, 65.41, 87.31,   // F1, F1, F2, F1, F2, F1, C2, F2
      // G
      49.00, 49.00, 98.00, 49.00, 98.00, 49.00, 73.42, 98.00,   // G1, G1, G2, G1, G2, G1, D2, G2
      // Em or E
      41.20, 41.20, 82.41, 41.20, 82.41, 41.20, 65.41, 82.41    // E1, E1, E2, E1, E2, E1, C2/B1, E2
    ];
    
    // Subtle synth lead melody notes (pentatonic A minor)
    this.melody = [
      220.00, 0, 261.63, 293.66, 0, 329.63, 392.00, 440.00,
      0, 440.00, 392.00, 329.63, 0, 293.66, 261.63, 220.00,
      349.23, 0, 392.00, 440.00, 0, 523.25, 440.00, 392.00,
      392.00, 0, 329.63, 293.66, 0, 261.63, 246.94, 220.00
    ];
  }

  init() {
    if (this.ctx) return;
    // Create audio context (compatible with Safari)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Resume context if suspended (common browser security constraint)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Helper to create a basic synth envelope
  createOscillator(type, freq, duration, gainStart, gainEnd = 0.001) {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    // Exponential ramp down to sound organic
    gainNode.gain.exponentialRampToValueAtTime(gainEnd, this.ctx.currentTime + duration);
    
    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    return { osc, gainNode };
  }

  playMove() {
    if (!this.sfxEnabled) return;
    try {
      // Short low click/pop sound
      const { osc, gainNode } = this.createOscillator('triangle', 150, 0.08, 0.15);
      osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.08);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playRotate() {
    if (!this.sfxEnabled) return;
    try {
      // Upward frequency sweep
      const { osc, gainNode } = this.createOscillator('sine', 300, 0.12, 0.15);
      osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.12);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.12);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playDrop() {
    if (!this.sfxEnabled) return;
    try {
      // Low punchy impact
      const { osc, gainNode } = this.createOscillator('triangle', 90, 0.2, 0.3);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.2);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.2);
      
      // Add a bit of synthesized noise click for texture
      const bufferSize = this.ctx.sampleRate * 0.02; // 20ms of noise
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.02);
      noise.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start();
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playLineClear(linesCount) {
    if (!this.sfxEnabled) return;
    try {
      const now = this.ctx.currentTime;
      // Play a beautiful chord arpeggio based on lines cleared
      const baseFreq = 440; // A4
      // Chord intervals: minor 7th / major 9th depending on depth
      const chords = {
        1: [523.25, 659.25], // C5, E5 (Single)
        2: [523.25, 659.25, 783.99], // C5, E5, G5 (Double)
        3: [523.25, 659.25, 783.99, 987.77], // C5, E5, G5, B5 (Triple)
        4: [523.25, 659.25, 783.99, 987.77, 1318.51] // C5, E5, G5, B5, E6 (Tetris!)
      };
      
      const notes = chords[linesCount] || chords[1];
      
      notes.forEach((freq, idx) => {
        // Stagger note triggers for arpeggio effect
        setTimeout(() => {
          if (!this.sfxEnabled) return;
          const { osc, gainNode } = this.createOscillator('sine', freq, 0.4, 0.12);
          
          // Add a subtle vibrato LFO
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          lfo.frequency.value = 8; // 8Hz vibrato
          lfoGain.gain.value = 5; // pitch shift deviation in Hz
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          
          lfo.start();
          osc.start();
          
          lfo.stop(this.ctx.currentTime + 0.4);
          osc.stop(this.ctx.currentTime + 0.4);
        }, idx * 70); // 70ms step delay
      });
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playLevelUp() {
    if (!this.sfxEnabled) return;
    try {
      // A dramatic ascending scale arpeggio
      const scale = [220.00, 277.18, 329.63, 440.00, 554.37, 659.25, 880.00];
      scale.forEach((freq, idx) => {
        setTimeout(() => {
          if (!this.sfxEnabled) return;
          const { osc, gainNode } = this.createOscillator('square', freq, 0.25, 0.08);
          
          // Lowpass filter sweep to make it sound squelchy
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.Q.value = 8;
          filter.frequency.setValueAtTime(300, this.ctx.currentTime);
          filter.frequency.exponentialRampToValueAtTime(3000, this.ctx.currentTime + 0.2);
          
          osc.disconnect();
          osc.connect(filter);
          filter.connect(gainNode);
          
          osc.start();
          osc.stop(this.ctx.currentTime + 0.25);
        }, idx * 60);
      });
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  playGameOver() {
    if (!this.sfxEnabled) return;
    try {
      // Descending sad synth note with filter sweep
      const now = this.ctx.currentTime;
      const { osc, gainNode } = this.createOscillator('sawtooth', 150, 1.5, 0.25, 0.0001);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(80, now + 1.4);
      
      osc.frequency.linearRampToValueAtTime(45, now + 1.2);
      
      osc.disconnect();
      osc.connect(filter);
      filter.connect(gainNode);
      
      osc.start();
      osc.stop(now + 1.5);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // --- Procedural Synthwave BGM Loops ---
  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.init();
      this.startBGM();
    } else {
      this.stopBGM();
    }
    return this.bgmEnabled;
  }

  startBGM() {
    this.stopBGM(); // Safety check
    
    // Play a note every 180ms (corresponds to ~83 BPM at 8th notes)
    this.bgmInterval = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx) return;
      try {
        const time = this.ctx.currentTime;
        
        // 1. Play driving synth bass note
        const bassFreq = this.progression[this.bgmStep % this.progression.length];
        const bassDur = 0.16;
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        const bassFilter = this.ctx.createBiquadFilter();
        
        // Classic raw sawtooth bass
        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bassFreq, time);
        
        // Quick decay envelope
        bassGain.gain.setValueAtTime(0.07, time);
        bassGain.gain.exponentialRampToValueAtTime(0.001, time + bassDur);
        
        // Dynamic low-pass filter sweep on bass
        bassFilter.type = 'lowpass';
        bassFilter.Q.value = 3;
        bassFilter.frequency.setValueAtTime(200, time);
        bassFilter.frequency.exponentialRampToValueAtTime(100, time + bassDur);
        
        bassOsc.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(this.ctx.destination);
        
        bassOsc.start(time);
        bassOsc.stop(time + bassDur);
        
        // 2. Play subtle ambient melody note on specific beats
        // Only trigger on every second tick (odd/even beats) and when the melody defines a note (>0)
        const melodyIdx = Math.floor(this.bgmStep / 2) % this.melody.length;
        const melFreq = this.melody[melodyIdx];
        
        if (this.bgmStep % 2 === 0 && melFreq > 0 && Math.random() > 0.1) {
          const melDur = 0.35;
          const melOsc = this.ctx.createOscillator();
          const melGain = this.ctx.createGain();
          const delayNode = this.ctx.createDelay();
          const feedbackNode = this.ctx.createGain();
          
          melOsc.type = 'sine'; // Pure spacey sound
          melOsc.frequency.setValueAtTime(melFreq, time);
          
          // Soft envelope
          melGain.gain.setValueAtTime(0.04, time);
          melGain.gain.exponentialRampToValueAtTime(0.001, time + melDur);
          
          // Simple synthesized echo / space delay effect
          delayNode.delayTime.value = 0.27; // Echo spacing
          feedbackNode.gain.value = 0.4; // 40% feedback decay
          
          melOsc.connect(melGain);
          melGain.connect(this.ctx.destination); // Dry signal
          
          // Connect wet signal with echo delay loop
          melGain.connect(delayNode);
          delayNode.connect(feedbackNode);
          feedbackNode.connect(delayNode); // feedback loop
          delayNode.connect(this.ctx.destination); // Echo output
          
          melOsc.start(time);
          melOsc.stop(time + melDur);
        }
        
        this.bgmStep++;
      } catch (e) {
        console.warn("BGM Synthesis Error:", e);
      }
    }, 180);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

// Instantiate globally so app.js can invoke it
const sound = new SoundSynthesizer();
