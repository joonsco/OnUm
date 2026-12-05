import { EQ_FREQUENCIES } from '../data/initialLibrary';
import { SynthProfile, Track } from '../types/music';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Real Web Audio API playback & 10-band EQ processing engine.
 * Supports both local Windows audio files (MP3/FLAC/WAV/OGG/M4A via HTMLAudioElement)
 * and built-in synthesized studio reference tracks routed through the identical EQ + Analyser chain.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private preampNode: GainNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private bassShelfNode: BiquadFilterNode | null = null;
  private trebleShelfNode: BiquadFilterNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;

  // State
  private currentTrack: Track | null = null;
  private isPlaying = false;
  private playRequest = 0;
  private volume = 0.78;
  private isMuted = false;

  // Synth playback state for built-in tracks without external file URLs
  private synthTimer: number | null = null;
  private synthTickTimer: number | null = null;
  private synthElapsed = 0;
  private synthLastTick = 0;
  private synthStep = 0;
  private activeOscillators: Set<OscillatorNode> = new Set();

  // EQ parameters
  private eqEnabled = true;
  private preampDb = 0;
  private bandGains = new Array(10).fill(0);
  private bassBoost = 0;
  private trebleClarity = 0;

  // Callbacks
  private onTimeUpdateCb: ((time: number) => void) | null = null;
  private onPlaybackErrorCb: (() => void) | null = null;
  private onEndedCb: (() => void) | null = null;

  public setCallbacks(
    onTimeUpdate: (time: number) => void,
    onEnded: () => void,
    onPlaybackError: () => void
  ) {
    this.onTimeUpdateCb = onTimeUpdate;
    this.onEndedCb = onEnded;
    this.onPlaybackErrorCb = onPlaybackError;
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.preampNode = this.ctx.createGain();
      this.eqNodes = EQ_FREQUENCIES.map((freq) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1.4;
        filter.gain.value = 0;
        return filter;
      });

      this.bassShelfNode = this.ctx.createBiquadFilter();
      this.bassShelfNode.type = 'lowshelf';
      this.bassShelfNode.frequency.value = 95;
      this.bassShelfNode.gain.value = 0;

      this.trebleShelfNode = this.ctx.createBiquadFilter();
      this.trebleShelfNode.type = 'highshelf';
      this.trebleShelfNode.frequency.value = 6500;
      this.trebleShelfNode.gain.value = 0;

      this.limiterNode = this.ctx.createDynamicsCompressor();
      this.limiterNode.threshold.value = -2;
      this.limiterNode.knee.value = 6;
      this.limiterNode.ratio.value = 4;
      this.limiterNode.attack.value = 0.003;
      this.limiterNode.release.value = 0.15;

      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.value = this.isMuted ? 0 : this.volume;

      this.analyserNode = this.ctx.createAnalyser();
      this.analyserNode.fftSize = 128;
      this.analyserNode.smoothingTimeConstant = 0.8;

      // Connect DSP chain: Preamp -> 10 EQ Bands -> BassShelf -> TrebleShelf -> Limiter -> MasterGain -> Analyser -> Destination
      let prev: AudioNode = this.preampNode;
      for (const band of this.eqNodes) {
        prev.connect(band);
        prev = band;
      }
      prev.connect(this.bassShelfNode);
      this.bassShelfNode.connect(this.trebleShelfNode);
      this.trebleShelfNode.connect(this.limiterNode);
      this.limiterNode.connect(this.masterGainNode);
      this.masterGainNode.connect(this.analyserNode);
      this.analyserNode.connect(this.ctx.destination);

      // HTMLAudioElement for local files
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.addEventListener('timeupdate', () => {
        if (this.currentTrack?.objectUrl && this.audioEl) {
          this.onTimeUpdateCb?.(this.audioEl.currentTime);
        }
      });
      this.audioEl.addEventListener('ended', () => {
        if (this.currentTrack?.objectUrl) {
          this.isPlaying = false;
          this.onEndedCb?.();
        }
      });

      this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
      this.mediaSource.connect(this.preampNode);

      this.applyEqState();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateEq(
    bands: number[],
    preampDb: number,
    enabled: boolean,
    bassBoost: number,
    trebleClarity: number
  ) {
    this.bandGains = [...bands];
    this.preampDb = preampDb;
    this.eqEnabled = enabled;
    this.bassBoost = bassBoost;
    this.trebleClarity = trebleClarity;
    this.applyEqState();
  }

  private applyEqState() {
    if (!this.ctx || !this.preampNode || !this.bassShelfNode || !this.trebleShelfNode) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!this.eqEnabled) {
      this.preampNode.gain.setTargetAtTime(1, now, 0.02);
      this.eqNodes.forEach((node) => node.gain.setTargetAtTime(0, now, 0.02));
      this.bassShelfNode.gain.setTargetAtTime(0, now, 0.02);
      this.trebleShelfNode.gain.setTargetAtTime(0, now, 0.02);
      return;
    }

    const preampLinear = Math.pow(10, this.preampDb / 20);
    this.preampNode.gain.setTargetAtTime(preampLinear, now, 0.02);
    this.eqNodes.forEach((node, idx) => {
      node.gain.setTargetAtTime(this.bandGains[idx] ?? 0, now, 0.02);
    });
    this.bassShelfNode.gain.setTargetAtTime((this.bassBoost / 100) * 8, now, 0.02);
    this.trebleShelfNode.gain.setTargetAtTime((this.trebleClarity / 100) * 7, now, 0.02);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public loadTrack(track: Track, autoPlay = false) {
    this.playRequest++;
    this.stopSynthLoops();
    const isSameTrack = this.currentTrack?.id === track.id;
    this.currentTrack = track;

    if (track.objectUrl) {
      if (this.audioEl) {
        if (!isSameTrack || this.audioEl.src !== track.objectUrl) {
          this.audioEl.src = track.objectUrl;
          this.audioEl.currentTime = 0;
        }
      }
      this.synthElapsed = 0;
    } else {
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.removeAttribute('src');
      }
      if (!isSameTrack) {
        this.synthElapsed = 0;
        this.synthStep = 0;
      }
    }

    if (autoPlay) {
      this.play();
    } else {
      this.isPlaying = false;
      this.onTimeUpdateCb?.(0);
    }
  }

  public play() {
    if (!this.currentTrack) return;
    this.ensureContext();
    this.isPlaying = true;

    if (this.currentTrack.objectUrl && this.audioEl) {
      const request = ++this.playRequest;
      void this.audioEl.play().catch(() => {
        if (request !== this.playRequest) return;
        this.isPlaying = false;
        this.onPlaybackErrorCb?.();
      });
    } else {
      this.startSynthPlayback();
    }
  }

  public pause() {
    this.playRequest++;
    this.isPlaying = false;
    if (this.currentTrack?.objectUrl && this.audioEl) {
      this.audioEl.pause();
    } else {
      this.stopSynthLoops();
    }
  }

  public stop() {
    this.playRequest++;
    this.isPlaying = false;
    if (this.currentTrack?.objectUrl && this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    this.stopSynthLoops();
    this.synthElapsed = 0;
    this.synthStep = 0;
    this.onTimeUpdateCb?.(0);
  }

  public seek(seconds: number) {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.currentTrack.duration));
    if (this.currentTrack.objectUrl && this.audioEl) {
      this.audioEl.currentTime = clamped;
    } else {
      this.synthElapsed = clamped;
      this.synthLastTick = performance.now();
    }
    this.onTimeUpdateCb?.(clamped);
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyserNode || !this.isPlaying) {
      return false;
    }
    this.analyserNode.getByteFrequencyData(target);
    return true;
  }

  private stopSynthLoops() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.synthTickTimer !== null) {
      window.clearInterval(this.synthTickTimer);
      this.synthTickTimer = null;
    }
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    });
    this.activeOscillators.clear();
  }

  private startSynthPlayback() {
    this.stopSynthLoops();
    if (!this.currentTrack || !this.ctx || !this.preampNode) return;

    const profile: SynthProfile = this.currentTrack.synthProfile ?? {
      bpm: 80,
      rootMidi: 57,
      scaleIntervals: [0, 2, 3, 5, 7, 10],
      chordProgression: [
        [0, 3, 7, 10],
        [5, 8, 12, 15],
      ],
      waveform: 'triangle',
      warmth: 0.75,
    };

    const beatMs = (60 / profile.bpm) * 1000;
    this.synthLastTick = performance.now();

    // Trigger first note immediately
    this.triggerSynthStep(profile);

    this.synthTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.triggerSynthStep(profile);
    }, beatMs);

    this.synthTickTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.currentTrack) return;
      const now = performance.now();
      const dt = (now - this.synthLastTick) / 1000;
      this.synthLastTick = now;
      this.synthElapsed += dt;

      if (this.synthElapsed >= this.currentTrack.duration) {
        this.synthElapsed = 0;
        this.isPlaying = false;
        this.stopSynthLoops();
        this.onTimeUpdateCb?.(0);
        this.onEndedCb?.();
      } else {
        this.onTimeUpdateCb?.(this.synthElapsed);
      }
    }, 100);
  }

  private triggerSynthStep(profile: SynthProfile) {
    if (!this.ctx || !this.preampNode) return;
    const now = this.ctx.currentTime;
    const stepDuration = 60 / profile.bpm;
    const chordIdx = Math.floor(this.synthStep / 4) % profile.chordProgression.length;
    const chord = profile.chordProgression[chordIdx];

    // On downbeat of each 4-beat bar, trigger warm pad chord + bass root
    if (this.synthStep % 4 === 0) {
      // Sub-bass root
      this.playVoice(
        midiToFreq(profile.rootMidi + chord[0] - 12),
        'sine',
        0.18,
        now,
        stepDuration * 3.8,
        900
      );

      // Warm chord voices
      chord.forEach((interval, i) => {
        this.playVoice(
          midiToFreq(profile.rootMidi + interval),
          profile.waveform,
          0.055 / Math.sqrt(i + 1),
          now + i * 0.03,
          stepDuration * 3.6,
          1200 + profile.warmth * 1600
        );
      });
    }

    // Gentle melodic arpeggio note each beat
    const scaleNote =
      profile.scaleIntervals[(this.synthStep * 2 + chordIdx) % profile.scaleIntervals.length];
    const melodyMidi = profile.rootMidi + 12 + scaleNote;
    this.playVoice(
      midiToFreq(melodyMidi),
      'triangle',
      0.06,
      now,
      stepDuration * 1.4,
      2600
    );

    this.synthStep += 1;
  }

  private playVoice(
    freq: number,
    type: OscillatorType,
    peakGain: number,
    startTime: number,
    duration: number,
    cutoffHz: number
  ) {
    if (!this.ctx || !this.preampNode) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);
    filter.Q.setValueAtTime(0.7, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.preampNode);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      filter.disconnect();
      env.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}

export const audioEngine = new AudioEngine();
