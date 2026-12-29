export interface BgmPreset {
  id: string;
  name: string;
  vibe: string;
  frequencies: number[];
  waveform: OscillatorType;
  filterHz: number;
  pulseSeconds: number;
}

export const BGM_PRESETS: BgmPreset[] = [
  {
    id: 'white-void',
    name: 'White Void Ethereal',
    vibe: 'Luminous crystalline pad & weightless chimes',
    frequencies: [261.63, 329.63, 392.0, 523.25], // C major 9 shimmer
    waveform: 'sine',
    filterHz: 1100,
    pulseSeconds: 6,
  },
  {
    id: 'tranquil-academy',
    name: 'Sunlit Academy Courtyard',
    vibe: 'Warm pastel piano-pad & gentle spring breeze',
    frequencies: [293.66, 369.99, 440.0, 554.37], // D major 7
    waveform: 'triangle',
    filterHz: 850,
    pulseSeconds: 5,
  },
  {
    id: 'battle-tension',
    name: 'Boss Aura & Overclock',
    vibe: 'Deep pulse drone & taut anime duel strings',
    frequencies: [146.83, 220.0, 261.63, 329.63], // D minor 9 tension
    waveform: 'sawtooth',
    filterHz: 480,
    pulseSeconds: 2.2,
  },
  {
    id: 'midnight-rain',
    name: 'Twilight Sanctuary',
    vibe: 'Soft wistful anime ending-theme warmth',
    frequencies: [220.0, 261.63, 329.63, 392.0], // A minor 7
    waveform: 'sine',
    filterHz: 700,
    pulseSeconds: 7,
  },
];

class AmbientBgmSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activePresetId: string | null = null;
  private volume = 0.16;

  getCurrentPresetId(): string | null {
    return this.activePresetId;
  }

  start(presetId: string): void {
    const preset = BGM_PRESETS.find((p) => p.id === presetId) ?? BGM_PRESETS[0];
    this.stop();

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.001, this.ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, this.volume), this.ctx.currentTime + 1.2);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(preset.filterHz, this.ctx.currentTime);

    filter.connect(master);
    master.connect(this.ctx.destination);

    // Subtle breathing LFO on filter cutoff
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 1 / preset.pulseSeconds;
    lfoGain.gain.value = preset.filterHz * 0.22;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    preset.frequencies.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = preset.waveform;
      osc.frequency.value = freq;
      osc.detune.value = (i - 1.5) * 4;
      oscGain.gain.value = 0.18 / preset.frequencies.length;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
    });

    this.masterGain = master;
    this.activePresetId = preset.id;
  }

  setVolume(val: number): void {
    this.volume = Math.max(0.01, Math.min(0.45, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.15);
    }
  }

  stop(): void {
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // ignore
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.activePresetId = null;
  }
}

export const bgmSynth = new AmbientBgmSynth();
