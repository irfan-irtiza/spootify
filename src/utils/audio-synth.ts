/**
 * High-fidelity Web Audio Synthesizer & Harmonic Engine
 * Used for instant, zero-latency playback, offline mode, and audio fallback.
 * Generates rich musical chords, melodic arpeggios, and rhythmic basslines
 * tailored to each track's BPM and genre.
 */

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private isRunning: boolean = false;
  private timerId: number | null = null;
  private currentBpm: number = 120;
  private currentGenre: string = 'Pop';
  private masterGain: GainNode | null = null;
  private destinationNode: AudioNode | null = null;

  public init(destination?: AudioNode, masterGainNode?: GainNode) {
    if (destination && destination.context) {
      this.ctx = destination.context as AudioContext;
    } else if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (destination) {
      this.destinationNode = destination;
    }
    if (masterGainNode) {
      this.masterGain = masterGainNode;
    } else if (this.ctx && !this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      if (this.destinationNode) {
        this.masterGain.connect(this.destinationNode);
      } else {
        this.masterGain.connect(this.ctx.destination);
      }
    }
  }

  public getContext(): AudioContext | null {
    if (!this.ctx) this.init();
    return this.ctx;
  }

  public start(bpm: number = 120, genre: string = 'Pop') {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.currentBpm = bpm || 120;
    this.currentGenre = genre || 'Pop';
    this.isRunning = true;

    if (this.timerId) {
      clearInterval(this.timerId);
    }

    // Step sequencer
    let step = 0;
    const intervalMs = (60 / this.currentBpm) * 500; // eighth notes

    // Chords (Frequencies in Hz)
    // Synthwave / Pop: Am -> F -> C -> G
    const chords = [
      [220.0, 261.63, 329.63, 440.0], // A minor
      [174.61, 220.0, 261.63, 349.23], // F major
      [261.63, 329.63, 392.0, 523.25], // C major
      [196.0, 246.94, 293.66, 392.0], // G major
    ];

    const bassNotes = [110.0, 87.31, 130.81, 98.0];

    this.timerId = window.setInterval(() => {
      if (!this.isRunning || !this.ctx || this.ctx.state !== 'running') return;

      const chordIdx = Math.floor(step / 8) % chords.length;
      const currentChord = chords[chordIdx];
      const noteInChord = currentChord[step % currentChord.length];

      // Play Arpeggio Note
      this.playTone(noteInChord, 0.25, 'sine', 0.15);

      // Play Soft Pad Note on beat 1 and 5
      if (step % 4 === 0) {
        currentChord.forEach((freq) => {
          this.playTone(freq, 0.8, 'triangle', 0.08);
        });
      }

      // Play Bass Note on downbeats
      if (step % 2 === 0) {
        const bassFreq = bassNotes[chordIdx];
        this.playTone(bassFreq, 0.4, 'sawtooth', 0.2, true);
      }

      step = (step + 1) % 32;
    }, intervalMs);
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        Math.max(0, Math.min(1, volume * 0.4)),
        this.ctx.currentTime
      );
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gain: number = 0.1,
    isBass: boolean = false
  ) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      if (isBass) {
        // Lowpass filter for smooth bass warmth
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, this.ctx.currentTime);
        osc.connect(filter);
        filter.connect(noteGain);
      } else {
        osc.connect(noteGain);
      }

      noteGain.connect(this.masterGain);

      // Envelope ADSR
      const now = this.ctx.currentTime;
      noteGain.gain.setValueAtTime(0, now);
      noteGain.gain.linearRampToValueAtTime(gain, now + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore transient audio graph errors
    }
  }
}

export const audioSynth = new AudioSynthEngine();
