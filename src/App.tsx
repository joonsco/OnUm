import { LANGUAGES, useI18n } from "./i18n";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FolderUp } from 'lucide-react';
import { audioEngine } from './audio/AudioEngine';
import { CreateCollectionModal } from './components/CreateCollectionModal';
import { EqualizerView } from './components/EqualizerView';
import { LibraryView } from './components/LibraryView';
import { MiniPlayerWindow } from './components/MiniPlayerWindow';
import { NowPlayingView } from './components/NowPlayingView';
import { PlayerBar } from './components/PlayerBar';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SystemTrayDock } from './components/SystemTrayDock';
import {
  DEFAULT_EQ_PRESETS,
  DEFAULT_HIRES_SETTINGS,
} from './data/initialLibrary';
import {
  ActiveView,
  EqPreset,
  HiResSettings,
  LibrarySelection,
  LyricLine,
  PlaybackStatus,
  Playlist,
  PlaylistGroup,
  RepeatMode,
  Track,
  WindowMode,
} from './types/music';
import { createTrackFromFile } from './utils/formatters';
import { removeSampleGroups, removeSamplePlaylists } from './utils/sampleLibraryMigration';
import {
  deleteLocalTrackFromDb,
  loadLocalTracksFromDb,
  saveLocalTrackToDb,
} from './utils/localFileStore';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const { t, locale, setLocale } = useI18n();
  const desktop = (window as Window & {
    klangdeckDesktop?: {
      platform?: string;
      updateTrayPlayback?: (state: { title: string; playing: boolean }) => void;
      onTrayCommand?: (callback: (command: string) => void) => () => void;
    };
  }).klangdeckDesktop;
  const desktopPlatform = desktop?.platform;
  const nativeMiniWindow = desktopPlatform === 'win32' || desktopPlatform === 'darwin';
  const showHiResSettings = desktopPlatform !== 'darwin';

  // Library & Collections State
  const [savedLyrics, setSavedLyrics] = useState(() =>
    loadStored<Record<string, LyricLine[]>>('klangdeck_lyrics', {})
  );
  const [libraryTracks, setTracks] = useState<Track[]>([]);
  const tracks = useMemo(() => libraryTracks.map((track) => {
    const lyrics = savedLyrics[track.id];
    if (!track.isLocal) return lyrics ? { ...track, lyrics } : track;
    const sourcePath = track.sourcePath?.startsWith('브라우저 IndexedDB · ')
      ? t("브라우저 IndexedDB · {0}", track.fileName ?? '')
      : track.sourcePath;
    return {
      ...track,
      artist: track.artist === '로컬 음원' ? t("로컬 음원") : track.artist,
      album: track.album === '내 컴퓨터 음원 폴더' ? t("내 컴퓨터 음원 폴더") : track.album,
      bitDepth: track.bitDepth === '미확인' ? t("미확인") : track.bitDepth,
      sampleRate: track.sampleRate === '미확인' ? t("미확인") : track.sampleRate,
      sourcePath,
      lyrics: lyrics ?? track.lyrics,
    };
  }), [libraryTracks, savedLyrics, t]);
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    removeSamplePlaylists(loadStored('klangdeck_playlists', []))
  );
  const [groups, setGroups] = useState<PlaylistGroup[]>(() =>
    removeSampleGroups(loadStored('klangdeck_groups', []), playlists)
  );

  // Navigation & View State
  const [activeView, setActiveView] = useState<ActiveView>('library');
  const [selection, setSelection] = useState<LibrarySelection>({ type: 'all' });
  const [showInspector, setShowInspector] = useState(true);
  const [windowMode, setWindowMode] = useState<WindowMode>('full');

  // Playback State
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>('stopped');
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(0.78);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  // EQ & DSP State
  const [eqEnabled, setEqEnabled] = useState(true);
  const [eqPresets, setEqPresets] = useState<EqPreset[]>(() =>
    loadStored('klangdeck_eq_presets', DEFAULT_EQ_PRESETS)
  );
  const [activePresetId, setActivePresetId] = useState<string>('studio-ref');
  const [preamp, setPreamp] = useState<number>(DEFAULT_EQ_PRESETS[1].preamp);
  const [bands, setBands] = useState<number[]>(DEFAULT_EQ_PRESETS[1].bands);
  const [bassBoost, setBassBoost] = useState<number>(DEFAULT_EQ_PRESETS[1].bassBoost);
  const [trebleClarity, setTrebleClarity] = useState<number>(
    DEFAULT_EQ_PRESETS[1].trebleClarity
  );

  // Hi-Res Audio Settings
  const [hiResSettings, setHiResSettings] = useState<HiResSettings>(() =>
    loadStored('klangdeck_hires_settings', DEFAULT_HIRES_SETTINGS)
  );

  // Modal & File Drag State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    kind: 'group' | 'playlist';
    defaultGroupId?: string;
  }>({ isOpen: false, kind: 'playlist' });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Persist user collections & presets
  useEffect(() => {
    try {
      localStorage.setItem('klangdeck_groups', JSON.stringify(groups));
      localStorage.setItem('klangdeck_playlists', JSON.stringify(playlists));
    } catch {
      // ignore storage quota errors
    }
  }, [groups, playlists]);

  useEffect(() => {
    try {
      localStorage.setItem('klangdeck_eq_presets', JSON.stringify(eqPresets));
      localStorage.setItem('klangdeck_hires_settings', JSON.stringify(hiResSettings));
    } catch {
      // ignore storage quota errors
    }
  }, [eqPresets, hiResSettings]);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId]
  );

  // Restore the local library and subscribe to Electron window changes.
  useEffect(() => {
    void loadLocalTracksFromDb().then((storedTracks) => {
      if (storedTracks.length > 0) {
        setTracks((prev) => {
          const existingIds = new Set(prev.map((t) => t.id));
          const unique = storedTracks.filter((t) => !existingIds.has(t.id));
          return unique.length > 0 ? [...unique, ...prev] : prev;
        });
        setQueueIds((prev) => {
          const existing = new Set(prev);
          const newIds = storedTracks
            .map((t) => t.id)
            .filter((id) => !existing.has(id));
          return [...newIds, ...prev];
        });
      }
    });

    const desktopBridge = (
      window as unknown as {
        klangdeckDesktop?: {
          setWindowMode: (mode: WindowMode) => void;
          onWindowModeChanged?: (cb: (mode: WindowMode) => void) => () => void;
        };
      }
    ).klangdeckDesktop;

    if (desktopBridge?.onWindowModeChanged) {
      return desktopBridge.onWindowModeChanged((mode) => {
        setWindowMode(mode);
      });
    }
  }, []);

  const changeWindowMode = useCallback((mode: WindowMode) => {
    setWindowMode(mode);
    const desktopBridge = (
      window as unknown as {
        klangdeckDesktop?: {
          setWindowMode: (m: WindowMode) => void;
        };
      }
    ).klangdeckDesktop;
    desktopBridge?.setWindowMode(mode);
  }, []);

  // Sync EQ chain with AudioEngine
  useEffect(() => {
    audioEngine.updateEq(bands, preamp, eqEnabled, bassBoost, trebleClarity);
  }, [bands, preamp, eqEnabled, bassBoost, trebleClarity]);

  // Sync Volume / Mute
  useEffect(() => {
    audioEngine.setVolume(volume);
    audioEngine.setMuted(isMuted);
  }, [volume, isMuted]);

  const playTrackById = useCallback(
    (trackId: string, customQueue?: Track[]) => {
      const target = tracks.find((t) => t.id === trackId);
      if (!target) return;
      if (customQueue) {
        setQueueIds(customQueue.map((t) => t.id));
      }
      setCurrentTrackId(target.id);
      setCurrentTime(0);
      setPlaybackStatus('playing');
      audioEngine.loadTrack(target, true);
    },
    [tracks]
  );

  const handleNext = useCallback(() => {
    if (queueIds.length === 0) return;
    if (repeatMode === 'one' && currentTrackId) {
      audioEngine.seek(0);
      audioEngine.play();
      setPlaybackStatus('playing');
      return;
    }

    const currentIdx = currentTrackId ? queueIds.indexOf(currentTrackId) : -1;
    let nextIdx = 0;

    if (isShuffle && queueIds.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queueIds.length);
      } while (nextIdx === currentIdx);
    } else {
      nextIdx = currentIdx + 1;
      if (nextIdx >= queueIds.length) {
        if (repeatMode === 'all') {
          nextIdx = 0;
        } else {
          audioEngine.stop();
          setPlaybackStatus('stopped');
          setCurrentTime(0);
          return;
        }
      }
    }

    const nextId = queueIds[nextIdx];
    const nextTrack = tracks.find((t) => t.id === nextId);
    if (nextTrack) {
      setCurrentTrackId(nextTrack.id);
      setCurrentTime(0);
      setPlaybackStatus('playing');
      audioEngine.loadTrack(nextTrack, true);
    }
  }, [queueIds, currentTrackId, repeatMode, isShuffle, tracks]);

  const handlePrev = useCallback(() => {
    if (queueIds.length === 0) return;
    if (currentTime > 3) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const currentIdx = currentTrackId ? queueIds.indexOf(currentTrackId) : 0;
    const prevIdx = (currentIdx - 1 + queueIds.length) % queueIds.length;
    const prevTrack = tracks.find((t) => t.id === queueIds[prevIdx]);
    if (prevTrack) {
      setCurrentTrackId(prevTrack.id);
      setCurrentTime(0);
      setPlaybackStatus('playing');
      audioEngine.loadTrack(prevTrack, true);
    }
  }, [queueIds, currentTrackId, currentTime, tracks]);

  // Bind AudioEngine timeupdate and ended callbacks
  useEffect(() => {
    audioEngine.setCallbacks(
      (time) => setCurrentTime(time),
      () => handleNext(),
      () => {
        setPlaybackStatus('paused');
        showToast(t("음원을 재생할 수 없습니다."));
      }
    );
  }, [handleNext, showToast, t]);

  const handleTogglePlayPause = useCallback(() => {
    if (!currentTrack) {
      const firstTrack = tracks[0];
      if (firstTrack) playTrackById(firstTrack.id, tracks);
      return;
    }
    if (playbackStatus === 'playing') {
      audioEngine.pause();
      setPlaybackStatus('paused');
    } else {
      audioEngine.play();
      setPlaybackStatus('playing');
    }
  }, [currentTrack, playbackStatus, playTrackById, tracks]);

  const handleStop = useCallback(() => {
    audioEngine.stop();
    setPlaybackStatus('stopped');
    setCurrentTime(0);
  }, []);

  useEffect(() => {
    if (desktopPlatform !== 'darwin') return;
    desktop?.updateTrayPlayback?.({
      title: currentTrack?.title ?? '',
      playing: playbackStatus === 'playing',
    });
  }, [currentTrack?.title, desktop, desktopPlatform, playbackStatus]);

  useEffect(() => {
    if (desktopPlatform !== 'darwin') return;
    return desktop?.onTrayCommand?.((command) => {
      switch (command) {
        case 'previous': handlePrev(); break;
        case 'toggle': handleTogglePlayPause(); break;
        case 'next': handleNext(); break;
        case 'stop': handleStop(); break;
      }
    });
  }, [desktop, desktopPlatform, handlePrev, handleTogglePlayPause, handleNext, handleStop]);

  const handleSeek = useCallback((time: number) => {
    audioEngine.seek(time);
    setCurrentTime(time);
  }, []);

  // Spacebar Play/Pause shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlayPause]);

  // Import local Windows audio files
  const importAudioFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|flac|wav|ogg|m4a|aac|opus)$/i.test(f.name)
    );
    if (files.length === 0) {
      showToast(t("지원되는 오디오 파일(MP3, FLAC, WAV, M4A, OGG)을 선택해주세요."));
      return;
    }

    const results = await Promise.allSettled(
      files.map(async (file) => {
        const track = await createTrackFromFile(file);
        try {
          await saveLocalTrackToDb(track, file);
          return track;
        } catch (error) {
          if (track.objectUrl) URL.revokeObjectURL(track.objectUrl);
          throw error;
        }
      })
    );
    const imported = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
    const failed = files.length - imported.length;
    if (imported.length === 0) {
      showToast(t("음원을 저장하지 못했습니다. 저장 공간을 확인하고 다시 시도해주세요."));
      return;
    }
    setTracks((prev) => [...imported, ...prev]);

    // If currently viewing a specific playlist, automatically add imported tracks to it
    if (selection.type === 'playlist') {
      const newIds = imported.map((t) => t.id);
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === selection.id
            ? { ...pl, trackIds: [...newIds, ...pl.trackIds] }
            : pl
        )
      );
    }

    // Load & play the first imported file immediately
    const first = imported[0];
    if (first) {
      setQueueIds((prev) => [...imported.map((t) => t.id), ...prev]);
      setCurrentTrackId(first.id);
      setCurrentTime(0);
      setPlaybackStatus('playing');
      audioEngine.loadTrack(first, true);
    }
    showToast(failed > 0
      ? t("{0}곡을 가져왔으며 {1}곡은 저장하지 못했습니다.", imported.length, failed)
      : t("{0}개의 로컬 음원 파일을 불러왔습니다.", imported.length));
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    if (e.dataTransfer.files?.length) {
      await importAudioFiles(e.dataTransfer.files);
    }
  };

  // Collection Management Handlers
  const handleCreateCollection = (payload: {
    kind: 'group' | 'playlist';
    name: string;
    description: string;
    groupId?: string | null;
  }) => {
    const now = Date.now();
    if (payload.kind === 'group') {
      const newGrp: PlaylistGroup = {
        id: `grp-${now}`,
        name: payload.name,
        description: payload.description,
        isExpanded: true,
        createdAt: now,
      };
      setGroups((prev) => [...prev, newGrp]);
      setSelection({ type: 'group', id: newGrp.id });
      showToast(t("'{0}' 리스트 그룹이 생성되었습니다.", newGrp.name));
    } else {
      const newPl: Playlist = {
        id: `pl-${now}`,
        name: payload.name,
        description: payload.description,
        trackIds: [],
        groupId: payload.groupId ?? null,
        createdAt: now,
      };
      setPlaylists((prev) => [...prev, newPl]);
      setSelection({ type: 'playlist', id: newPl.id });
      showToast(t("'{0}' 플레이리스트가 생성되었습니다.", newPl.name));
    }
    setActiveView('library');
  };

  const handleDeleteGroup = (groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
    setPlaylists((prev) =>
      prev.map((pl) => (pl.groupId === groupId ? { ...pl, groupId: null } : pl))
    );
    if (selection.type === 'group' && selection.id === groupId) {
      setSelection({ type: 'all' });
    }
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (selection.type === 'playlist' && selection.id === playlistId) {
      setSelection({ type: 'all' });
    }
  };

  const handleToggleFavorite = (trackId: string) => {
    setTracks((prev) =>
      prev.map((t) =>
        t.id === trackId ? { ...t, isFavorite: !t.isFavorite } : t
      )
    );
  };

  const handleAddTrackToPlaylist = (trackId: string, playlistId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (pl.trackIds.includes(trackId)) return pl;
        return { ...pl, trackIds: [...pl.trackIds, trackId] };
      })
    );
    const targetPl = playlists.find((p) => p.id === playlistId);
    if (targetPl) {
      showToast(t("'{0}'에 곡을 추가했습니다.", targetPl.name));
    }
  };

  const handleRemoveTrackFromPlaylist = (trackId: string, playlistId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : pl
      )
    );
    showToast(t("플레이리스트에서 음원을 제거했습니다."));
  };

  const handleDeleteTrack = (trackId: string) => {
    const target = tracks.find((t) => t.id === trackId);
    if (target?.objectUrl) {
      URL.revokeObjectURL(target.objectUrl);
    }
    if (target?.isLocal) {
      void deleteLocalTrackFromDb(trackId);
    }

    const remainingTracks = tracks.filter((t) => t.id !== trackId);
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
    setPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      }))
    );

    if (currentTrackId === trackId) {
      audioEngine.stop();
      setPlaybackStatus('stopped');
      setCurrentTime(0);
      const nextTrack = remainingTracks[0] ?? null;
      setCurrentTrackId(nextTrack?.id ?? null);
      if (nextTrack) {
        audioEngine.loadTrack(nextTrack, false);
      }
    }

    showToast(
      target ? t("'{0}' 음원을 삭제했습니다.", target.title) : t("음원을 삭제했습니다.")
    );
  };

  const handleUpdateLyrics = (trackId: string, lyrics: LyricLine[]) => {
    const updated = { ...savedLyrics, [trackId]: lyrics };
    try {
      localStorage.setItem('klangdeck_lyrics', JSON.stringify(updated));
      setSavedLyrics(updated);
      showToast(t("가사가 저장되었습니다."));
    } catch {
      showToast(t("가사를 저장하지 못했습니다."));
    }
  };

  // EQ Handlers
  const handleSelectPreset = (preset: EqPreset) => {
    setActivePresetId(preset.id);
    setPreamp(preset.preamp);
    setBands([...preset.bands]);
    setBassBoost(preset.bassBoost);
    setTrebleClarity(preset.trebleClarity);
    if (!eqEnabled) setEqEnabled(true);
  };

  const handleSaveCustomPreset = (name: string) => {
    const newPreset: EqPreset = {
      id: `custom-${Date.now()}`,
      name,
      description: t("사용자가 직접 튜닝하여 저장한 EQ 커브"),
      preamp,
      bands: [...bands],
      bassBoost,
      trebleClarity,
      isCustom: true,
    };
    setEqPresets((prev) => [...prev, newPreset]);
    setActivePresetId(newPreset.id);
    showToast(t("'{0}' EQ 프리셋을 저장했습니다.", name));
  };

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'library', label: t("라이브러리") },
    { id: 'now-playing', label: t("가사 · 앨범") },
    { id: 'equalizer', label: t("이퀄라이저") },
  ];
  if (showHiResSettings) {
    navItems.push({ id: 'settings', label: t("설정") });
  }

  return (
    <div
      className="h-screen w-screen flex flex-col bg-[#111214] text-[#F2F3F5] overflow-hidden relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFiles(false);
      }}
      onDrop={handleDrop}
    >
      {/* Hidden Windows Audio File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.flac,.wav,.mp3,.m4a,.ogg,.aac"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void importAudioFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="min-h-11 shrink-0 px-3 sm:px-5 py-1 bg-[#15171B] border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 select-none">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveView('library')}
          className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none"
        >
          <span className="w-2 h-2 rounded-xs bg-[#F97316] inline-block" />
          <span>{t("온음")}</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-3 sm:gap-5 min-h-8">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`h-full relative flex items-center text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-[#8C93A1] hover:text-[#E5E7EB]'
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F97316]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex shrink-0 items-center gap-2">
          <select
            aria-label={t("언어")}
            title={t("언어")}
            value={locale}
            onChange={(event) => setLocale(event.target.value as typeof locale)}
            className="rounded-lg border border-white/[0.09] bg-[#22262C] px-2 py-1.5 text-xs text-white"
          >
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code} lang={code}>{name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#22262C] hover:bg-[#2A2F37] border border-white/[0.09] text-[11.5px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <FolderUp className="w-3.5 h-3.5 text-[#F97316]" />
            <span>{t("음원 파일 불러오기")}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          totalTracksCount={tracks.length}
          favoritesCount={tracks.filter((t) => t.isFavorite).length}
          recentCount={tracks.length}
          groups={groups}
          playlists={playlists}
          selection={selection}
          onSelect={(sel) => {
            setSelection(sel);
            setActiveView('library');
          }}
          onToggleGroup={(groupId) =>
            setGroups((prev) =>
              prev.map((g) =>
                g.id === groupId ? { ...g, isExpanded: !(g.isExpanded ?? true) } : g
              )
            )
          }
          onOpenCreateModal={(kind, defaultGroupId) =>
            setModalState({
              isOpen: true,
              kind,
              defaultGroupId,
            })
          }
          onDeleteGroup={handleDeleteGroup}
          onDeletePlaylist={handleDeletePlaylist}
        />

        {/* Center Viewport */}
        {activeView === 'library' && (
          <LibraryView
            tracks={tracks}
            allPlaylists={playlists}
            groups={groups}
            selection={selection}
            currentTrackId={currentTrackId}
            playbackStatus={playbackStatus}
            onPlayTrack={(track, queue) => playTrackById(track.id, queue)}
            onTogglePlayPause={handleTogglePlayPause}
            onPlayAll={(queue, shuffleMode) => {
              if (queue.length === 0) return;
              setIsShuffle(Boolean(shuffleMode));
              const startTrack = shuffleMode
                ? queue[Math.floor(Math.random() * queue.length)]
                : queue[0];
              playTrackById(startTrack.id, queue);
            }}
            onToggleFavorite={handleToggleFavorite}
            onAddTrackToPlaylist={handleAddTrackToPlaylist}
            onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
            onDeleteTrack={handleDeleteTrack}
            onSelectCollection={(sel) => setSelection(sel)}
            onTriggerFileUpload={() => fileInputRef.current?.click()}
            onOpenCreateModal={(kind, defaultGroupId) =>
              setModalState({
                isOpen: true,
                kind,
                defaultGroupId,
              })
            }
          />
        )}

        {activeView === 'now-playing' && (
          <NowPlayingView
            track={currentTrack}
            currentTime={currentTime}
            playbackStatus={playbackStatus}
            autoScrollLyrics={hiResSettings.autoScrollLyrics}
            showSpectrum={hiResSettings.showSpectrum}
            onSeek={handleSeek}
            onTogglePlayPause={handleTogglePlayPause}
            onStop={handleStop}
            onPrev={handlePrev}
            onNext={handleNext}
            onToggleFavorite={handleToggleFavorite}
            onUpdateLyrics={handleUpdateLyrics}
            onOpenEq={() => setActiveView('equalizer')}
          />
        )}

        {activeView === 'equalizer' && (
          <EqualizerView
            enabled={eqEnabled}
            preamp={preamp}
            bands={bands}
            bassBoost={bassBoost}
            trebleClarity={trebleClarity}
            stereoExpandEnabled={hiResSettings.stereoExpandEnabled}
            stereoWidth={hiResSettings.stereoWidth}
            crossfadeSeconds={hiResSettings.crossfadeSeconds}
            presets={eqPresets}
            activePresetId={activePresetId}
            onToggleEnabled={() => setEqEnabled((prev) => !prev)}
            onChangePreamp={(val) => {
              setPreamp(val);
              setActivePresetId('custom');
            }}
            onChangeBand={(idx, val) => {
              setBands((prev) => prev.map((b, i) => (i === idx ? val : b)));
              setActivePresetId('custom');
            }}
            onChangeBassBoost={(val) => {
              setBassBoost(val);
              setActivePresetId('custom');
            }}
            onChangeTrebleClarity={(val) => {
              setTrebleClarity(val);
              setActivePresetId('custom');
            }}
            onChangeStereoExpand={(enabled, width) =>
              setHiResSettings((prev) => ({
                ...prev,
                stereoExpandEnabled: enabled,
                stereoWidth: width,
              }))
            }
            onChangeCrossfade={(sec) =>
              setHiResSettings((prev) => ({ ...prev, crossfadeSeconds: sec }))
            }
            onSelectPreset={handleSelectPreset}
            onSaveCustomPreset={handleSaveCustomPreset}
            onResetFlat={() => handleSelectPreset(DEFAULT_EQ_PRESETS[0])}
          />
        )}

        {showHiResSettings && activeView === 'settings' && (
          <SettingsView
            settings={hiResSettings}
            windowMode={windowMode}
            onUpdate={(patch) =>
              setHiResSettings((prev) => ({ ...prev, ...patch }))
            }
            onChangeWindowMode={changeWindowMode}
          />
        )}

        {/* Right Docked Album & Lyrics Inspector (visible on Library view when toggled) */}
        {activeView === 'library' && showInspector && (
          <div className="hidden lg:flex h-full">
            <NowPlayingView
              compact
              track={currentTrack}
              currentTime={currentTime}
              playbackStatus={playbackStatus}
              autoScrollLyrics={hiResSettings.autoScrollLyrics}
              showSpectrum={hiResSettings.showSpectrum}
              onSeek={handleSeek}
              onTogglePlayPause={handleTogglePlayPause}
              onStop={handleStop}
              onPrev={handlePrev}
              onNext={handleNext}
              onToggleFavorite={handleToggleFavorite}
              onUpdateLyrics={handleUpdateLyrics}
            />
          </div>
        )}
      </main>

      {/* Bottom Transport & Playback Control Deck */}
      <PlayerBar
        track={currentTrack}
        playbackStatus={playbackStatus}
        currentTime={currentTime}
        volume={volume}
        isMuted={isMuted}
        isShuffle={isShuffle}
        repeatMode={repeatMode}
        eqEnabled={eqEnabled}
        showInspector={showInspector}
        onTogglePlayPause={handleTogglePlayPause}
        onStop={handleStop}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={(val) => {
          setVolume(val);
          if (isMuted && val > 0) setIsMuted(false);
        }}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        onToggleShuffle={() => setIsShuffle((prev) => !prev)}
        onCycleRepeat={() =>
          setRepeatMode((prev) =>
            prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'
          )
        }
        onToggleFavorite={handleToggleFavorite}
        onOpenNowPlaying={() => setActiveView('now-playing')}
        onOpenEq={() => setActiveView('equalizer')}
        onToggleInspector={() => {
          if (activeView !== 'library') {
            setActiveView('library');
            setShowInspector(true);
          } else {
            setShowInspector((prev) => !prev);
          }
        }}
        onOpenMiniWindow={() => changeWindowMode('mini')}
        onMinimizeToTray={() => changeWindowMode('tray')}
      />

      {/* Floating Draggable Mini Window Mode */}
      {windowMode === 'mini' && (
        <>
          {!nativeMiniWindow && (
            <div
              className="fixed inset-0 z-30 bg-[#0B0C0E]/75 backdrop-blur-xs"
              onClick={() => changeWindowMode('full')}
              title={t("클릭하여 전체 창으로 복원")}
            />
          )}
          <MiniPlayerWindow
            fillWindow={nativeMiniWindow}
            track={currentTrack}
            playbackStatus={playbackStatus}
            currentTime={currentTime}
            volume={volume}
            isMuted={isMuted}
            onTogglePlayPause={handleTogglePlayPause}
            onStop={handleStop}
            onPrev={handlePrev}
            onNext={handleNext}
            onSeek={handleSeek}
            onVolumeChange={(val) => {
              setVolume(val);
              if (isMuted && val > 0) setIsMuted(false);
            }}
            onToggleMute={() => setIsMuted((prev) => !prev)}
            onRestoreFull={() => changeWindowMode('full')}
            onMinimizeToTray={() => changeWindowMode('tray')}
          />
        </>
      )}

      {/* Bottom-Right Windows Taskbar Tray Minimized Mode */}
      {windowMode === 'tray' && !nativeMiniWindow && (
        <SystemTrayDock
          track={currentTrack}
          playbackStatus={playbackStatus}
          currentTime={currentTime}
          onTogglePlayPause={handleTogglePlayPause}
          onStop={handleStop}
          onPrev={handlePrev}
          onNext={handleNext}
          onRestoreFull={() => changeWindowMode('full')}
          onOpenMini={() => changeWindowMode('mini')}
        />
      )}

      {/* List Group / Playlist Creation Modal */}
      <CreateCollectionModal
        isOpen={modalState.isOpen}
        kind={modalState.kind}
        groups={groups}
        defaultGroupId={modalState.defaultGroupId}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSubmit={handleCreateCollection}
      />

      {/* Drag & Drop File Import Overlay */}
      {isDraggingFiles && (
        <div
          className="fixed inset-0 z-50 bg-[#111214]/85 backdrop-blur-sm flex items-center justify-center p-8"
          onDragLeave={() => setIsDraggingFiles(false)}
        >
          <div className="w-full max-w-lg border-2 border-dashed border-[#F97316] rounded-2xl bg-[#181A1F] p-10 text-center space-y-3 pointer-events-none">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F97316]/15 flex items-center justify-center">
              <FolderUp className="w-7 h-7 text-[#F97316]" />
            </div>
            <h3 className="text-lg font-bold text-white">{t("여기에 음악 파일을 놓아 추가하세요")}</h3>
            <p className="text-[13px] text-[#9CA3AF]">{t("FLAC, WAV, MP3, M4A, OGG 오디오 파일을 즉시 재생 목록에 등록합니다.")}</p>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-6 z-40 px-4 py-2.5 rounded-lg bg-[#1F2329] border border-[#F97316]/40 text-[13px] text-white shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
