import { LyricLine, Track } from '../types/music';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0분';
  const totalMins = Math.floor(seconds / 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0) {
    return `${hours}시간 ${mins}분`;
  }
  return `${totalMins}분 ${Math.floor(seconds % 60)}초`;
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

export async function createTrackFromFile(file: File): Promise<Track> {
  const objectUrl = URL.createObjectURL(file);
  const ext = file.name.split('.').pop()?.toUpperCase() ?? 'MP3';
  const format = (['FLAC', 'WAV', 'MP3', 'AAC', 'OGG', 'M4A'].includes(ext)
    ? ext
    : 'MP3') as Track['format'];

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
    bitDepth: isLossless ? '24-bit' : '16-bit',
    sampleRate: isLossless ? '96 kHz' : '44.1 kHz',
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
