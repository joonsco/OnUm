import type { Translate } from '../i18n';
import { LyricLine, Track } from '../types/music';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(seconds: number, t: Translate): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return t("0분");
  const totalMins = Math.floor(seconds / 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0) {
    return t("{0}시간 {1}분", hours, mins);
  }
  return t("{0}분 {1}초", totalMins, Math.floor(seconds % 60));
}

export function parseLyricsText(raw: string, fallbackDuration = 180): LyricLine[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const lrcRegex = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/;
  const hasTimestamps = lines.some((line) => lrcRegex.test(line));

  if (hasTimestamps) {
    const parsed: LyricLine[] = [];
    for (const line of lines) {
      const match = line.match(lrcRegex);
      if (match) {
        const min = parseInt(match[1], 10);
        const sec = parseInt(match[2], 10);
        const text = match[4].trim();
        if (text) {
          parsed.push({ time: min * 60 + sec, text });
        }
      }
    }
    return parsed.sort((a, b) => a.time - b.time);
  }

  // Distribute plain lines evenly across duration
  const interval = Math.max(4, Math.floor((fallbackDuration * 0.85) / lines.length));
  return lines.map((text, idx) => ({
    time: idx * interval,
    text,
  }));
}

export function serializeLyrics(lyrics: LyricLine[]): string {
  return lyrics
    .map((line) => {
      const mins = Math.floor(line.time / 60)
        .toString()
        .padStart(2, '0');
      const secs = Math.floor(line.time % 60)
        .toString()
        .padStart(2, '0');
      return `[${mins}:${secs}] ${line.text}`;
    })
    .join('\n');
}

async function readAudioQuality(file: File, format: Track['format']) {
  const unknown = { bitDepth: '미확인', sampleRate: '미확인' };
  if (format !== 'WAV' && format !== 'FLAC') return unknown;

  const header = new DataView(await file.slice(0, 65536).arrayBuffer());
  let rate = 0;
  let bits = 0;

  if (format === 'FLAC' && header.byteLength >= 42 &&
      header.getUint32(0) === 0x664c6143 &&
      (header.getUint32(4) & 0x7fffffff) === 34) {
    const streamInfo = header.getUint32(18);
    rate = streamInfo >>> 12;
    bits = ((streamInfo >>> 4) & 31) + 1;
  }

  if (format === 'WAV' && header.byteLength >= 12 &&
      header.getUint32(0) === 0x52494646 && header.getUint32(8) === 0x57415645) {
    for (let offset = 12; offset + 8 <= header.byteLength;) {
      const size = header.getUint32(offset + 4, true);
      if (header.getUint32(offset) === 0x666d7420 && size >= 16 &&
          offset + 24 <= header.byteLength && offset + 8 + size <= file.size) {
        const encoding = header.getUint16(offset + 8, true);
        rate = header.getUint32(offset + 12, true);
        if (encoding === 1 || encoding === 3) {
          bits = header.getUint16(offset + 22, true);
        }
        break;
      }
      offset += 8 + size + (size % 2);
    }
  }

  return {
    bitDepth: bits > 0 ? `${bits}-bit` : unknown.bitDepth,
    sampleRate: rate > 0 ? `${rate / 1000} kHz` : unknown.sampleRate,
  };
}

export async function createTrackFromFile(file: File): Promise<Track> {
  const ext = file.name.split('.').pop()?.toUpperCase() ?? 'MP3';
  const format = (['FLAC', 'WAV', 'MP3', 'AAC', 'OGG', 'M4A'].includes(ext)
    ? ext
    : 'MP3') as Track['format'];
  const quality = await readAudioQuality(file, format);
  const objectUrl = URL.createObjectURL(file);

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  let artist = '로컬 음원';
  let title = baseName;

  if (baseName.includes(' - ')) {
    const parts = baseName.split(' - ');
    artist = parts[0].trim() || '로컬 음원';
    title = parts.slice(1).join(' - ').trim() || baseName;
  }

  const duration = await new Promise<number>((resolve) => {
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = objectUrl;
    const timeout = window.setTimeout(() => resolve(180), 2500);
    probe.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      resolve(Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 180);
    };
    probe.onerror = () => {
      window.clearTimeout(timeout);
      resolve(180);
    };
  });

  const isLossless = format === 'FLAC' || format === 'WAV';
  const estimatedKbps =
    duration > 0 ? Math.round((file.size * 8) / duration / 1000) : isLossless ? 2400 : 320;

  const desktopBridge = (
    window as unknown as {
      klangdeckDesktop?: { getPathForFile?: (f: File) => string };
    }
  ).klangdeckDesktop;
  const nativePath = desktopBridge?.getPathForFile?.(file) || '';

  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    artist,
    album: '내 컴퓨터 음원 폴더',
    duration,
    format,
    ...quality,
    metadataRead: true,
    bitrate: `${estimatedKbps.toLocaleString()} kbps`,
    objectUrl,
    fileName: file.name,
    sourcePath: nativePath || `브라우저 IndexedDB · ${file.name}`,
    isLocal: true,
    isFavorite: false,
    addedAt: Date.now(),
    lyrics: [],
  };
}
