import { useI18n } from "../i18n";
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Columns3,
  FileAudio,
  FolderOpen,
  Heart,
  ListMusic,
  ListPlus,
  Pause,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  LibrarySelection,
  PlaybackStatus,
  Playlist,
  PlaylistGroup,
  Track,
} from '../types/music';
import { formatTime, formatTotalDuration } from '../utils/formatters';
import { AlbumArtwork } from './AlbumArtwork';

interface LibraryViewProps {
  tracks: Track[];
  allPlaylists: Playlist[];
  groups: PlaylistGroup[];
  selection: LibrarySelection;
  currentTrackId: string | null;
  playbackStatus: PlaybackStatus;
  onPlayTrack: (track: Track, queueTracks: Track[]) => void;
  onTogglePlayPause: () => void;
  onPlayAll: (queueTracks: Track[], shuffle?: boolean) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddTrackToPlaylist: (trackId: string, playlistId: string) => void;
  onRemoveTrackFromPlaylist: (trackId: string, playlistId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  onSelectCollection: (selection: LibrarySelection) => void;
  onTriggerFileUpload: () => void;
  onOpenCreateModal: (kind: 'group' | 'playlist', defaultGroupId?: string) => void;
}

type FormatFilter = 'ALL' | 'FLAC' | 'WAV' | 'MP3' | 'LOCAL';
type SortKey = 'default' | 'title' | 'artist' | 'album' | 'format' | 'source' | 'duration';
type SortDir = 'asc' | 'desc';

interface VisibleColumns {
  index: boolean;
  artist: boolean;
  album: boolean;
  format: boolean;
  source: boolean;
  duration: boolean;
}

const DEFAULT_COLUMNS: VisibleColumns = {
  index: true,
  artist: true,
  album: true,
  format: true,
  source: false,
  duration: true,
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  allPlaylists,
  groups,
  selection,
  currentTrackId,
  playbackStatus,
  onPlayTrack,
  onTogglePlayPause,
  onPlayAll,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onRemoveTrackFromPlaylist,
  onDeleteTrack,
  onSelectCollection,
  onTriggerFileUpload,
  onOpenCreateModal,
}) => {
  const { t, locale } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const [sortKey, setSortKey] = useState<SortKey>(() => {
    try {
      return (localStorage.getItem('klangdeck_sort_key') as SortKey) || 'default';
    } catch {
      return 'default';
    }
  });
  const [sortDir, setSortDir] = useState<SortDir>(() => {
    try {
      return (localStorage.getItem('klangdeck_sort_dir') as SortDir) || 'asc';
    } catch {
      return 'asc';
    }
  });
  const [visibleColumns, setVisibleColumns] = useState<VisibleColumns>(() => {
    try {
      const raw = localStorage.getItem('klangdeck_columns');
      return raw ? { ...DEFAULT_COLUMNS, ...JSON.parse(raw) } : DEFAULT_COLUMNS;
    } catch {
      return DEFAULT_COLUMNS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('klangdeck_sort_key', sortKey);
      localStorage.setItem('klangdeck_sort_dir', sortDir);
    } catch {
      // ignore
    }
  }, [sortKey, sortDir]);

  useEffect(() => {
    try {
      localStorage.setItem('klangdeck_columns', JSON.stringify(visibleColumns));
    } catch {
      // ignore
    }
  }, [visibleColumns]);

  const handleToggleSort = (key: SortKey) => {
    if (key === 'default') {
      setSortKey('default');
      setSortDir('asc');
      return;
    }
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortKey('default');
      setSortDir('asc');
    }
  };

  const toggleColumn = (col: keyof VisibleColumns) => {
    setVisibleColumns((prev) => ({ ...prev, [col]: !prev[col] }));
  };

  const trackMap = useMemo(() => {
    const map = new Map<string, Track>();
    tracks.forEach((t) => map.set(t.id, t));
    return map;
  }, [tracks]);

  const contextInfo = useMemo(() => {
    if (selection.type === 'all') {
      return {
        kicker: t("음원 보관함"),
        title: t("전체 음원"),
        description: t("Windows 로컬 폴더에서 불러온 파일과 마스터 트랙 전체 목록입니다."),
        resolvedTracks: tracks,
        childPlaylists: [] as Playlist[],
      };
    }
    if (selection.type === 'favorites') {
      return {
        kicker: t("큐레이션"),
        title: t("즐겨찾기"),
        description: t("하트로 표시한 선호 트랙 모음입니다."),
        resolvedTracks: tracks.filter((t) => t.isFavorite),
        childPlaylists: [] as Playlist[],
      };
    }
    if (selection.type === 'recent') {
      return {
        kicker: t("재생 기록"),
        title: t("최근 재생 및 추가된 음원"),
        description: t("최근 감상했거나 라이브러리에 추가된 순서대로 표시합니다."),
        resolvedTracks: [...tracks].sort((a, b) => b.addedAt - a.addedAt),
        childPlaylists: [] as Playlist[],
      };
    }
    if (selection.type === 'group') {
      const grp = groups.find((g) => g.id === selection.id);
      const childPlaylists = allPlaylists.filter((pl) => pl.groupId === selection.id);
      const uniqueIds = new Set<string>();
      childPlaylists.forEach((pl) => pl.trackIds.forEach((id) => uniqueIds.add(id)));
      const resolvedTracks = Array.from(uniqueIds)
        .map((id) => trackMap.get(id))
        .filter((t): t is Track => Boolean(t));
      return {
        kicker: t("리스트 그룹"),
        title: grp?.name ?? t("리스트 그룹"),
        description:
          grp?.description || t("이 리스트 그룹에 포함된 플레이리스트의 음원을 재생합니다."),
        resolvedTracks,
        childPlaylists,
      };
    }

    const pl = allPlaylists.find((p) => p.id === selection.id);
    const resolvedTracks = (pl?.trackIds ?? [])
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));
    return {
      kicker: t("플레이리스트"),
      title: pl?.name ?? t("플레이리스트"),
      description: pl?.description || t("선택한 플레이리스트의 음원 목록입니다."),
      resolvedTracks,
      childPlaylists: [] as Playlist[],
    };
  }, [selection, tracks, groups, allPlaylists, trackMap, t]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = contextInfo.resolvedTracks.filter((track) => {
      if (formatFilter === 'LOCAL' && !track.isLocal) return false;
      if (
        formatFilter !== 'ALL' &&
        formatFilter !== 'LOCAL' &&
        track.format !== formatFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.album.toLowerCase().includes(q) ||
        (track.sourcePath ?? '').toLowerCase().includes(q)
      );
    });

    if (sortKey === 'default') return base;

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...base].sort((a, b) => {
      if (sortKey === 'duration') {
        return (a.duration - b.duration) * dir;
      }
      const getVal = (track: Track) => {
        switch (sortKey) {
          case 'title':
            return track.title;
          case 'artist':
            return track.artist;
          case 'album':
            return track.album;
          case 'format':
            return `${track.format} ${track.sampleRate}`;
          case 'source':
            return track.sourcePath ?? t("기본 마스터 음원");
          default:
            return '';
        }
      };
      return getVal(a).localeCompare(getVal(b), locale, { numeric: true }) * dir;
    });
  }, [contextInfo.resolvedTracks, searchQuery, formatFilter, sortKey, sortDir, locale, t]);

  const totalDuration = useMemo(
    () => contextInfo.resolvedTracks.reduce((acc, t) => acc + t.duration, 0),
    [contextInfo.resolvedTracks]
  );

  const heroCover = contextInfo.resolvedTracks.find((t) => t.coverUrl)?.coverUrl;

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-[#5A6170] opacity-0 group-hover/th:opacity-100 transition-opacity" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#F97316]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#F97316]" />
    );
  };

  return (
    <div
      className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#121417]"
      onClick={() => {
        if (openMenuTrackId) setOpenMenuTrackId(null);
        if (showColumnMenu) setShowColumnMenu(false);
      }}
    >
      {/* Collection Hero Header */}
      <div className="px-5 pt-4 pb-3.5 border-b border-white/[0.07] bg-gradient-to-b from-[#1B1E23] to-[#14161A]">
        <div className="flex items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <AlbumArtwork
              src={heroCover}
              alt={contextInfo.title}
              sizeClass="w-16 h-16"
              roundedClass="rounded-lg"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-medium text-[#F97316] leading-tight">
                {contextInfo.kicker}
              </div>
              <h1 className="text-[18px] font-bold text-white tracking-tight truncate leading-snug">
                {contextInfo.title}
              </h1>
              <p className="text-[12px] text-[#9CA3AF] truncate max-w-2xl leading-snug">
                {contextInfo.description}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] text-[#7B8290] font-mono tabular-nums pt-0.5 leading-tight">
                <span>{t("{0}곡", contextInfo.resolvedTracks.length)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTotalDuration(totalDuration, t)}</span>
                {contextInfo.childPlaylists.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t("플레이리스트 {0}개", contextInfo.childPlaylists.length)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPlayAll(filteredTracks, false)}
              disabled={filteredTracks.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 disabled:pointer-events-none text-white text-[12px] font-semibold transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t("전체 재생")}</span>
            </button>
            <button
              type="button"
              onClick={() => onPlayAll(filteredTracks, true)}
              disabled={filteredTracks.length === 0}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#22262C] hover:bg-[#2A2F37] border border-white/[0.08] disabled:opacity-40 disabled:pointer-events-none text-[#E5E7EB] text-[12px] font-medium transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#F97316]" />
              <span>{t("셔플")}</span>
            </button>
            <button
              type="button"
              onClick={onTriggerFileUpload}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#22262C] hover:bg-[#2A2F37] border border-white/[0.08] text-[#E5E7EB] text-[12px] font-medium transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <span>{t("파일 추가")}</span>
            </button>
          </div>
        </div>

        {/* Sub-Collections strip when viewing a List Group */}
        {selection.type === 'group' && (
          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-2 overflow-x-auto pb-1">
            {contextInfo.childPlaylists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onSelectCollection({ type: 'playlist', id: pl.id })}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1E2127] hover:bg-[#272B33] border border-white/[0.08] text-[12px] font-medium text-[#CBD0D9] hover:text-white whitespace-nowrap shrink-0 transition-colors"
              >
                <ListMusic className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>{pl.name}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#7B8290]">
                  {pl.trackIds.length}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onOpenCreateModal('playlist', selection.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-white/[0.15] hover:border-[#F97316]/60 text-[12px] font-medium text-[#9CA3AF] hover:text-[#F97316] whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("플레이리스트 추가")}</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="px-5 py-2 border-b border-white/[0.06] flex items-center justify-between gap-4 bg-[#141619]">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#1C1F24] border border-white/[0.06]">
          {(
            [
              { key: 'ALL', label: t("전체") },
              { key: 'FLAC', label: 'FLAC' },
              { key: 'WAV', label: 'WAV' },
              { key: 'MP3', label: 'MP3' },
              { key: 'LOCAL', label: t("내 컴퓨터 파일") },
            ] as { key: FormatFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFormatFilter(tab.key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                formatFilter === tab.key
                  ? 'bg-[#282C34] text-white'
                  : 'text-[#8C93A1] hover:text-[#E5E7EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-52">
            <Search className="w-3.5 h-3.5 text-[#7B8290] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("제목, 아티스트, 앨범 검색...")}
              className="w-full pl-8 pr-3 py-1 rounded-lg bg-[#1C1F24] border border-white/[0.07] text-[12px] text-white placeholder-[#6E7685] focus:outline-none focus:border-[#F97316]/70 transition-colors"
            />
          </div>

          {/* Column Visibility Control */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowColumnMenu((prev) => !prev);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                showColumnMenu
                  ? 'bg-[#262A32] border-[#F97316]/60 text-white'
                  : 'bg-[#1C1F24] border-white/[0.07] text-[#A1A7B3] hover:text-white'
              }`}
              title={t("표시할 컬럼 선택")}
            >
              <Columns3 className="w-3.5 h-3.5 text-[#F97316]" />
              <span>{t("컬럼 표시")}</span>
            </button>

            {showColumnMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-9 z-30 w-44 py-2 px-2 rounded-lg bg-[#1E2228] border border-white/[0.12] shadow-xl space-y-1"
              >
                <div className="px-2 pb-1 text-[10.5px] font-medium text-[#7B8290] border-b border-white/[0.06]">{t("표시할 컬럼 선택")}</div>
                {(
                  [
                    { key: 'index', label: t("번호 (#)") },
                    { key: 'artist', label: t("아티스트") },
                    { key: 'album', label: t("앨범") },
                    { key: 'format', label: t("포맷 · 음질") },
                    { key: 'source', label: t("저장 경로") },
                    { key: 'duration', label: t("재생 시간") },
                  ] as { key: keyof VisibleColumns; label: string }[]
                ).map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center gap-2 px-2 py-1 rounded hover:bg-white/[0.05] cursor-pointer text-[11.5px] text-[#E5E7EB]"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[col.key]}
                      onChange={() => toggleColumn(col.key)}
                      className="w-3.5 h-3.5 accent-[#F97316] rounded"
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Track Table */}
      <div className="flex-1 overflow-y-auto px-4 py-1.5">
        {filteredTracks.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6">
            <div className="w-12 h-12 rounded-xl bg-[#1C1F24] border border-white/[0.07] flex items-center justify-center mb-3">
              <FileAudio className="w-6 h-6 text-[#F97316]" />
            </div>
            <p className="text-[15px] font-semibold text-white mb-1">{t("표시할 음원이 없습니다")}</p>
            <p className="text-[13px] text-[#8C93A1] mb-4 max-w-md">{t("Windows 탐색기에서 MP3, FLAC, WAV 파일을 이 창으로 드래그하거나 파일 추가 버튼을 눌러 바로 감상해보세요.")}</p>
            <button
              type="button"
              onClick={onTriggerFileUpload}
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-semibold transition-colors"
            >{t("음원 파일 불러오기")}</button>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] font-medium text-[#7B8290] select-none">
                {visibleColumns.index && (
                  <th className="py-1.5 pl-2 pr-1.5 w-9 text-center font-mono">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('default')}
                      title={t("기본 순서로 정렬")}
                      className={`hover:text-white transition-colors ${
                        sortKey === 'default' ? 'text-[#F97316]' : ''
                      }`}
                    >
                      #
                    </button>
                  </th>
                )}
                <th className="py-1.5 px-2">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('title')}
                    className="group/th inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <span className={sortKey === 'title' ? 'text-white' : ''}>{t("제목")}</span>
                    {renderSortIcon('title')}
                  </button>
                </th>
                {visibleColumns.artist && (
                  <th className="py-1.5 px-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('artist')}
                      className="group/th inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span className={sortKey === 'artist' ? 'text-white' : ''}>{t("아티스트")}</span>
                      {renderSortIcon('artist')}
                    </button>
                  </th>
                )}
                {visibleColumns.album && (
                  <th className="py-1.5 px-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('album')}
                      className="group/th inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span className={sortKey === 'album' ? 'text-white' : ''}>{t("앨범")}</span>
                      {renderSortIcon('album')}
                    </button>
                  </th>
                )}
                {visibleColumns.format && (
                  <th className="py-1.5 px-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('format')}
                      className="group/th inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span className={sortKey === 'format' ? 'text-white' : ''}>{t("포맷 · 음질")}</span>
                      {renderSortIcon('format')}
                    </button>
                  </th>
                )}
                {visibleColumns.source && (
                  <th className="py-1.5 px-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('source')}
                      className="group/th inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span className={sortKey === 'source' ? 'text-white' : ''}>{t("저장 경로")}</span>
                      {renderSortIcon('source')}
                    </button>
                  </th>
                )}
                {visibleColumns.duration && (
                  <th className="py-1.5 px-2 text-right w-16 font-mono">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('duration')}
                      className="group/th inline-flex items-center justify-end gap-1 hover:text-white transition-colors ml-auto"
                    >
                      {renderSortIcon('duration')}
                      <span className={sortKey === 'duration' ? 'text-white' : ''}>{t("시간")}</span>
                    </button>
                  </th>
                )}
                <th className="py-1.5 pl-2 pr-2 text-right w-24">{t("관리")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredTracks.map((track, idx) => {
                const isCurrent = currentTrackId === track.id;
                const isTrackPlaying = isCurrent && playbackStatus === 'playing';
                return (
                  <tr
                    key={track.id}
                    onDoubleClick={() => onPlayTrack(track, filteredTracks)}
                    className={`group transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#F97316]/[0.09]'
                        : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    {visibleColumns.index && (
                      <td className="py-1 pl-2 pr-1.5 text-center w-9">
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrent) {
                              onTogglePlayPause();
                            } else {
                              onPlayTrack(track, filteredTracks);
                            }
                          }}
                          className="w-6 h-6 inline-flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white"
                          aria-label={isTrackPlaying ? t("일시정지") : t("재생")}
                        >
                          {isTrackPlaying ? (
                            <Pause className="w-3 h-3 text-[#F97316] fill-current" />
                          ) : (
                            <>
                              <span
                                className={`text-[11px] font-mono tabular-nums group-hover:hidden ${
                                  isCurrent ? 'text-[#F97316] font-semibold' : ''
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <Play className="w-3 h-3 hidden group-hover:block text-[#F97316] fill-current" />
                            </>
                          )}
                        </button>
                      </td>
                    )}

                    <td
                      className="py-1 px-2"
                      onClick={() => {
                        if (!isCurrent) onPlayTrack(track, filteredTracks);
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AlbumArtwork
                          src={track.coverUrl}
                          alt={track.album}
                          sizeClass="w-7 h-7"
                          roundedClass="rounded"
                          isPlaying={isTrackPlaying}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[12px] font-medium truncate leading-tight ${
                              isCurrent ? 'text-[#FDBA74]' : 'text-[#F2F3F5]'
                            }`}
                          >
                            {track.title}
                          </div>
                        </div>
                      </div>
                    </td>

                    {visibleColumns.artist && (
                      <td className="py-1 px-2">
                        <span className="text-[11.5px] text-[#A1A7B3] truncate block max-w-[150px] leading-tight">
                          {track.artist}
                        </span>
                      </td>
                    )}

                    {visibleColumns.album && (
                      <td className="py-1 px-2">
                        <span className="text-[11px] text-[#9CA3AF] truncate block max-w-[160px] leading-tight">
                          {track.album}
                        </span>
                      </td>
                    )}

                    {visibleColumns.format && (
                      <td className="py-1 px-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#8C93A1] whitespace-nowrap leading-tight">
                          <span
                            className={
                              track.format === 'FLAC' || track.format === 'WAV'
                                ? 'text-[#F97316]/90 font-medium'
                                : 'text-[#9CA3AF]'
                            }
                          >
                            {track.format}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {track.bitDepth} / {track.sampleRate}
                          </span>
                        </div>
                      </td>
                    )}

                    {visibleColumns.source && (
                      <td className="py-1 px-2">
                        <span
                          className="text-[11px] font-mono text-[#7B8290] truncate block max-w-[200px] leading-tight"
                          title={track.sourcePath ?? t("내장 스튜디오 마스터 음원")}
                        >
                          {track.sourcePath ?? t("내장 마스터 음원")}
                        </span>
                      </td>
                    )}

                    {visibleColumns.duration && (
                      <td className="py-1 px-2 text-right font-mono tabular-nums text-[11px] text-[#9CA3AF]">
                        {formatTime(track.duration)}
                      </td>
                    )}

                    <td className="py-1 pl-2 pr-2 text-right relative">
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(track.id);
                          }}
                          title={t("즐겨찾기 토글")}
                          className={`p-1 rounded transition-colors ${
                            track.isFavorite
                              ? 'text-[#F97316]'
                              : 'text-[#6E7685] hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              track.isFavorite ? 'fill-current' : ''
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuTrackId(
                              openMenuTrackId === track.id ? null : track.id
                            );
                          }}
                          title={t("플레이리스트에 추가")}
                          className="p-1 rounded text-[#6E7685] hover:text-white hover:bg-white/[0.06] transition-colors"
                        >
                          <ListPlus className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (selection.type === 'playlist') {
                              onRemoveTrackFromPlaylist(track.id, selection.id);
                            } else {
                              onDeleteTrack(track.id);
                            }
                          }}
                          title={
                            selection.type === 'playlist'
                              ? t("이 플레이리스트에서 제거")
                              : t("음원 삭제")
                          }
                          aria-label={
                            selection.type === 'playlist'
                              ? t("이 플레이리스트에서 제거")
                              : t("음원 삭제")
                          }
                          className="p-1 rounded text-[#6E7685] hover:text-red-400 hover:bg-white/[0.06] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {openMenuTrackId === track.id && (
                        <div
                          className="absolute right-3 top-10 z-30 w-52 py-1.5 rounded-lg bg-[#1E2228] border border-white/[0.12] shadow-xl text-left"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="px-3 py-1 text-[11px] font-medium text-[#7B8290]">{t("플레이리스트에 추가")}</div>
                          {allPlaylists.length === 0 ? (
                            <div className="px-3 py-2 text-[12px] text-[#8C93A1]">{t("생성된 플레이리스트가 없습니다")}</div>
                          ) : (
                            allPlaylists.map((pl) => {
                              const exists = pl.trackIds.includes(track.id);
                              return (
                                <button
                                  key={pl.id}
                                  type="button"
                                  onClick={() => {
                                    onAddTrackToPlaylist(track.id, pl.id);
                                    setOpenMenuTrackId(null);
                                  }}
                                  className="w-full flex items-center justify-between px-3 py-1.5 text-[12px] text-[#E5E7EB] hover:bg-[#F97316]/15 hover:text-[#FDBA74] transition-colors"
                                >
                                  <span className="truncate">{pl.name}</span>
                                  {exists && (
                                    <span className="text-[10px] text-[#F97316] shrink-0 ml-2">{t("추가됨")}</span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
