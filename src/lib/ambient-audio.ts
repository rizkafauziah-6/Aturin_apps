/**
 * Generator audio ambient berbasis Web Audio API (tanpa dependency & 100% jalan offline).
 */

export type AmbientTrackId = "none" | "rain" | "waves" | "brown" | "warm_pad";

export interface AmbientTrack {
  id: AmbientTrackId;
  label: string;
  desc: string;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  { id: "rain", label: "Hujan", desc: "Rintik hujan tenang" },
  { id: "waves", label: "Ombak", desc: "Deburan ombak pelan" },
  { id: "brown", label: "Brown Noise", desc: "Fokus dalam & redam bising" },
  { id: "warm_pad", label: "Nada Hangat", desc: "Akord lembut relaksasi" },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupFns: (() => void)[] = [];
  private activeTrack: AmbientTrackId = "none";
  private volume = 0.45;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public stop() {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    this.activeTrack = "none";
  }

  public play(track: AmbientTrackId) {
    this.stop();
    if (track === "none") return;

    this.ensureContext();
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    this.activeTrack = track;

    if (track === "warm_pad") {
      // Akord lembut Fmaj7 dengan osilator sine berlapis
      const freqs = [174.61, 220.0, 261.63, 329.63];
      const padGain = ctx.createGain();
      padGain.gain.value = 0.08;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 620;
      padGain.connect(filter);
      filter.connect(master);

      const oscs = freqs.map((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = (i - 1.5) * 4;
        osc.connect(padGain);
        osc.start();
        return osc;
      });

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      this.cleanupFns.push(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {}
        });
        try {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
          filter.disconnect();
          padGain.disconnect();
        } catch {}
      });
      return;
    }

    // Buffer noise 4 detik untuk rain / waves / brown
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (track === "brown" || track === "waves") {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      } else {
        // Pink-ish rain noise
        data[i] = (lastOut + 0.08 * white) / 1.08;
        lastOut = data[i];
        data[i] *= 1.8;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";

    const trackGain = ctx.createGain();

    if (track === "rain") {
      filter.frequency.value = 1200;
      trackGain.gain.value = 0.35;
    } else if (track === "brown") {
      filter.frequency.value = 420;
      trackGain.gain.value = 0.55;
    } else {
      // waves: modulasi lambat seperti ombak datang & surut
      filter.frequency.value = 500;
      trackGain.gain.value = 0.38;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 0.24;
      lfo.connect(lfoGain);
      lfoGain.connect(trackGain.gain);
      lfo.start();
      this.cleanupFns.push(() => {
        try {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
        } catch {}
      });
    }

    source.connect(filter);
    filter.connect(trackGain);
    trackGain.connect(master);
    source.start();

    this.cleanupFns.push(() => {
      try {
        source.stop();
        source.disconnect();
        filter.disconnect();
        trackGain.disconnect();
      } catch {}
    });
  }

  public getActiveTrack(): AmbientTrackId {
    return this.activeTrack;
  }
}

export const ambientAudio = new AmbientAudioEngine();
