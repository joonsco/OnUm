import { Track } from '../types/music';

const DB_NAME = 'klangdeck_audio_db';
const STORE_NAME = 'local_tracks';
const DB_VERSION = 1;

interface StoredAudioRecord {
  id: string;
  track: Omit<Track, 'objectUrl'>;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalTrackToDb(track: Track, file: Blob): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const { objectUrl: _omit, ...serializableTrack } = track;
    const record: StoredAudioRecord = { id: track.id, track: serializableTrack, blob: file };
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('Audio storage transaction aborted'));
      tx.objectStore(STORE_NAME).put(record);
    });
  } finally {
    db.close();
  }
}

export async function loadLocalTracksFromDb(): Promise<Track[]> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const records = await new Promise<StoredAudioRecord[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredAudioRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    return records.map((rec) => ({
      ...rec.track,
      bitDepth: rec.track.metadataRead ? rec.track.bitDepth : '미확인',
      sampleRate: rec.track.metadataRead ? rec.track.sampleRate : '미확인',
      objectUrl: URL.createObjectURL(rec.blob),
    }));
  } catch {
    return [];
  }
}

export async function deleteLocalTrackFromDb(trackId: string): Promise<void> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(trackId);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
