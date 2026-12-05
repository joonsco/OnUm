export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface SynthProfile {
  bpm: number;
  rootMidi: number;
  scaleIntervals: number[];
  chordProgression: number[][];
  waveform: OscillatorType;
  warmth: number; // 0..1
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  format: 'FLAC' | 'WAV' | 'MP3' | 'AAC' | 'OGG' | 'M4A';
  bitDepth: string; // e.g., '24-bit' or '16-bit'
  metadataRead?: boolean;
  sampleRate: string; // e.g., '96 kHz' or '44.1 kHz'
  bitrate: string; // e.g., '2,840 kbps'
  coverUrl?: string;
  objectUrl?: string; // for real imported Windows audio files
  fileName?: string;
  sourcePath?: string; // Windows path in Electron or browser IndexedDB/memory label
  isLocal?: boolean;
  isFavorite?: boolean;
  addedAt: number;
  lyrics: LyricLine[];
  synthProfile?: SynthProfile;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  groupId?: string | null;
  createdAt: number;
}

export interface PlaylistGroup {
  id: string;
  name: string;
  description?: string;
  isExpanded?: boolean;
  createdAt: number;
}

export interface EqPreset {
  id: string;
  name: string;
  description: string;
  preamp: number; // -12 to +12 dB
  bands: number[]; // 10 bands, -12 to +12 dB
  bassBoost: number; // 0 to 100
  trebleClarity: number; // 0 to 100
  isCustom?: boolean;
}

export type OutputDriverMode = 'wasapi' | 'asio' | 'directsound' | 'webaudio';
export type ReplayGainMode = 'off' | 'track' | 'album';
export type DitherMode = 'tpdf' | 'noise-shaping' | 'off';

export interface HiResSettings {
  driverMode: OutputDriverMode;
  targetSampleRate: '44.1 kHz' | '48.0 kHz' | '96.0 kHz' | '192.0 kHz';
  bitDepth: '16-bit' | '24-bit' | '32-bit Float';
  replayGain: ReplayGainMode;
  dithering: DitherMode;
  crossfadeSeconds: number; // 0, 2, 4, 6
  stereoWidth: number; // 0 to 100
  stereoExpandEnabled: boolean;
  autoScrollLyrics: boolean;
  showSpectrum: boolean;
}

export type PlaybackStatus = 'stopped' | 'playing' | 'paused';
export type RepeatMode = 'off' | 'all' | 'one';
export type ActiveView = 'library' | 'now-playing' | 'equalizer' | 'settings';
export type WindowMode = 'full' | 'mini' | 'tray';

export type LibrarySelection =
  | { type: 'all' }
  | { type: 'recent' }
  | { type: 'favorites' }
  | { type: 'group'; id: string }
  | { type: 'playlist'; id: string };
