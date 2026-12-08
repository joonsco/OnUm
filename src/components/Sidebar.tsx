import { useI18n } from "../i18n";
import React from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Folder,
  FolderPlus,
  Heart,
  ListMusic,
  Music,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  LibrarySelection,
  Playlist,
  PlaylistGroup,
} from '../types/music';

interface SidebarProps {
  totalTracksCount: number;
  favoritesCount: number;
  recentCount: number;
  groups: PlaylistGroup[];
  playlists: Playlist[];
  selection: LibrarySelection;
  onSelect: (selection: LibrarySelection) => void;
  onToggleGroup: (groupId: string) => void;
  onOpenCreateModal: (kind: 'group' | 'playlist', defaultGroupId?: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  totalTracksCount,
  favoritesCount,
  recentCount,
  groups,
  playlists,
  selection,
  onSelect,
  onToggleGroup,
  onOpenCreateModal,
  onDeleteGroup,
  onDeletePlaylist,
}) => {
  const { t } = useI18n();
  const isSelected = (type: LibrarySelection['type'], id?: string) => {
    if (selection.type !== type) return false;
    if ('id' in selection) return selection.id === id;
    return true;
  };

  // Root-level playlists (not attached to any list group)
  const rootPlaylists = playlists.filter((pl) => !pl.groupId);

  const renderPlaylistRow = (pl: Playlist, indentLevel: number) => {
    const active = isSelected('playlist', pl.id);
    return (
      <div
        key={pl.id}
        className={`group flex items-center justify-between pr-2 rounded-md transition-colors ${
          active
            ? 'bg-[#F97316]/15 text-[#FDBA74]'
            : 'text-[#A1A7B3] hover:bg-white/[0.04] hover:text-[#F2F3F5]'
        }`}
        style={{ paddingLeft: `${10 + indentLevel * 14}px` }}
      >
        <button
          type="button"
          onClick={() => onSelect({ type: 'playlist', id: pl.id })}
          className="flex items-center gap-1.5 py-[2px] flex-1 min-w-0 text-left leading-[1.2]"
        >
          <ListMusic
            className={`w-3 h-3 shrink-0 ${
              active ? 'text-[#F97316]' : 'text-[#6E7685]'
            }`}
          />
          <span className="text-[11.5px] font-medium truncate">{pl.name}</span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] font-mono tabular-nums text-[#6E7685] group-hover:hidden">
            {pl.trackIds.length}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeletePlaylist(pl.id);
            }}
            title={t("플레이리스트 삭제")}
            className="hidden group-hover:flex p-0.5 rounded text-[#6E7685] hover:text-red-400 hover:bg-white/[0.06] transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <aside className="w-[244px] shrink-0 bg-[#16181C] border-r border-white/[0.07] flex flex-col h-full select-none">
      {/* Quick Library Section */}
      <div className="px-2 pt-2 pb-1.5 border-b border-white/[0.06]">
        <div className="px-2 pb-1 text-[10px] font-medium text-[#7B8290]">{t("음원 보관함")}</div>
        <div className="space-y-0">
          <button
            type="button"
            onClick={() => onSelect({ type: 'all' })}
            className={`w-full flex items-center justify-between px-2 py-[3px] rounded text-[11.5px] font-medium transition-colors leading-[1.2] ${
              isSelected('all')
                ? 'bg-[#F97316]/15 text-[#FDBA74]'
                : 'text-[#CBD0D9] hover:bg-white/[0.04] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Music
                className={`w-3.5 h-3.5 ${
                  isSelected('all') ? 'text-[#F97316]' : 'text-[#8C93A1]'
                }`}
              />
              <span>{t("전체 음원")}</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#7B8290]">
              {totalTracksCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelect({ type: 'recent' })}
            className={`w-full flex items-center justify-between px-2 py-[3px] rounded text-[11.5px] font-medium transition-colors leading-[1.2] ${
              isSelected('recent')
                ? 'bg-[#F97316]/15 text-[#FDBA74]'
                : 'text-[#CBD0D9] hover:bg-white/[0.04] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Clock
                className={`w-3.5 h-3.5 ${
                  isSelected('recent') ? 'text-[#F97316]' : 'text-[#8C93A1]'
                }`}
              />
              <span>{t("최근 재생")}</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#7B8290]">
              {recentCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelect({ type: 'favorites' })}
            className={`w-full flex items-center justify-between px-2 py-[3px] rounded text-[11.5px] font-medium transition-colors leading-[1.2] ${
              isSelected('favorites')
                ? 'bg-[#F97316]/15 text-[#FDBA74]'
                : 'text-[#CBD0D9] hover:bg-white/[0.04] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Heart
                className={`w-3.5 h-3.5 ${
                  isSelected('favorites') ? 'text-[#F97316]' : 'text-[#8C93A1]'
                }`}
              />
              <span>{t("즐겨찾기")}</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#7B8290]">
              {favoritesCount}
            </span>
          </button>
        </div>
      </div>

      {/* List Groups & Playlists */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-2">
        {/* Creation Action Strip */}
        <div>
          <div className="flex items-center justify-between px-2 pb-1">
            <span className="text-[10px] font-medium text-[#7B8290]">{t("리스트 그룹 · 플레이리스트")}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-0.5 mb-1.5">
            <button
              type="button"
              onClick={() => onOpenCreateModal('group')}
              className="flex items-center justify-center gap-1 py-1 px-2 rounded bg-[#1E2126] hover:bg-[#272B32] border border-white/[0.06] text-[10.5px] font-medium text-[#D1D5DB] hover:text-white transition-colors whitespace-nowrap"
              title={t("새 리스트 그룹 만들기")}
            >
              <FolderPlus className="w-3 h-3 text-[#F97316]" />
              <span>{t("리스트 그룹")}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCreateModal('playlist')}
              className="flex items-center justify-center gap-1 py-1 px-2 rounded bg-[#1E2126] hover:bg-[#272B32] border border-white/[0.06] text-[10.5px] font-medium text-[#D1D5DB] hover:text-white transition-colors whitespace-nowrap"
              title={t("새 플레이리스트 만들기")}
            >
              <Plus className="w-3 h-3 text-[#F97316]" />
              <span>{t("플레이리스트")}</span>
            </button>
          </div>

          {/* 2-Tier List Groups -> Playlists */}
          <div className="space-y-1">
            {groups.map((grp) => {
              const groupSelected = isSelected('group', grp.id);
              const groupPlaylists = playlists.filter((pl) => pl.groupId === grp.id);
              const expanded = grp.isExpanded ?? true;

              return (
                <div key={grp.id} className="space-y-0">
                  <div
                    className={`group flex items-center justify-between px-1 py-[2px] rounded transition-colors ${
                      groupSelected
                        ? 'bg-[#F97316]/15 text-[#FDBA74]'
                        : 'text-[#E5E7EB] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-1 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleGroup(grp.id)}
                        className="p-0.5 text-[#7B8290] hover:text-white rounded"
                        aria-label={t("리스트 그룹 접기/펼치기")}
                      >
                        {expanded ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelect({ type: 'group', id: grp.id })}
                        className="flex items-center gap-1.5 flex-1 min-w-0 text-left py-[1px] leading-[1.2]"
                      >
                        <Folder
                          className={`w-3 h-3 shrink-0 ${
                            groupSelected ? 'text-[#F97316]' : 'text-[#F97316]/75'
                          }`}
                        />
                        <span className="text-[11.5px] font-semibold truncate">
                          {grp.name}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCreateModal('playlist', grp.id);
                        }}
                        title={t("그룹 안에 플레이리스트 추가")}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[#8C93A1] hover:text-[#F97316] hover:bg-white/[0.06]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteGroup(grp.id);
                        }}
                        title={t("리스트 그룹 삭제")}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[#8C93A1] hover:text-red-400 hover:bg-white/[0.06]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="space-y-0">
                      {groupPlaylists.map((pl) => renderPlaylistRow(pl, 1))}
                      {groupPlaylists.length === 0 && (
                        <div className="pl-7 py-0.5 text-[10.5px] text-[#6E7685]">{t("비어 있는 그룹")}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Root Playlists */}
            {rootPlaylists.length > 0 && (
              <div className="pt-1 border-t border-white/[0.05] space-y-0">
                <div className="px-2 pb-0.5 text-[10px] font-medium text-[#6E7685]">{t("개별 플레이리스트")}</div>
                {rootPlaylists.map((pl) => renderPlaylistRow(pl, 0))}
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
