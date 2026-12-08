import { useI18n } from "../i18n";
import React from 'react';
import {
  Heart,
  Minimize2,
  PanelRight,
  Pause,
  PictureInPicture2,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlaybackStatus, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/formatters';
import { AlbumArtwork } from './AlbumArtwork';

interface PlayerBarProps {
  track: Track | null;
  playbackStatus: PlaybackStatus;
  currentTime: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  eqEnabled: boolean;
  showInspector: boolean;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenNowPlaying: () => void;
  onOpenEq: () => void;
  onToggleInspector: () => void;
  onOpenMiniWindow: () => void;
  onMinimizeToTray: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  track,
  playbackStatus,
  currentTime,
  volume,
  isMuted,
  isShuffle,
  repeatMode,
  eqEnabled,
  showInspector,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenNowPlaying,
  onOpenEq,
  onToggleInspector,
  onOpenMiniWindow,
  onMinimizeToTray,
}) => {
  const { t } = useI18n();
  const duration = track?.duration ?? 0;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const displayVolPct = isMuted ? 0 : Math.round(volume * 100);

  return (
    <footer className="h-[74px] shrink-0 bg-[#17191E] border-t border-white/[0.08] px-4 flex items-center justify-between gap-5 select-none z-20">
      {/* Left: Active Track Summary */}
      <div className="flex items-center gap-3 w-[270px] shrink-0 min-w-0">
        {track ? (
          <>
            <button
              type="button"
              onClick={onOpenNowPlaying}
              className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
              title={t("앨범 자켓 및 가사 크게 보기")}
            >
              <AlbumArtwork
                src={track.coverUrl}
                alt={track.album}
                sizeClass="w-11 h-11"
                roundedClass="rounded-lg"
                isPlaying={playbackStatus === 'playing'}
              />
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <button
                type="button"
                onClick={onOpenNowPlaying}
                className="block text-left text-[12px] font-semibold text-white hover:text-[#FDBA74] truncate w-full transition-colors leading-snug"
              >
                {track.title}
              </button>
              <div className="text-[11px] text-[#9CA3AF] truncate leading-snug">
                {track.artist}
              </div>
              <div className="text-[10px] font-mono tabular-nums text-[#7B8290] truncate leading-tight mt-0.5">
                {track.format} · {track.sampleRate}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              className={`p-1.5 rounded-md transition-colors shrink-0 ${
                track.isFavorite
                  ? 'text-[#F97316]'
                  : 'text-[#6E7685] hover:text-white'
              }`}
              title={t("즐겨찾기")}
            >
              <Heart
                className={`w-3.5 h-3.5 ${track.isFavorite ? 'fill-current' : ''}`}
              />
            </button>
          </>
        ) : (
          <div className="text-[11.5px] text-[#6E7685]">{t("선택된 트랙 없음")}</div>
        )}
      </div>

      {/* Center: Transport Controls + Progress Seek Bar */}
      <div className="flex-1 max-w-2xl flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleShuffle}
            title={t("셔플 재생")}
            className={`p-1.5 rounded-lg transition-colors ${
              isShuffle
                ? 'text-[#F97316] bg-[#F97316]/10'
                : 'text-[#8C93A1] hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            title={t("이전 곡")}
            className="p-1.5 rounded-lg text-[#CBD0D9] hover:text-white hover:bg-white/[0.05] transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Play / Pause Primary Button */}
          <button
            type="button"
            onClick={onTogglePlayPause}
            disabled={!track}
            title={playbackStatus === 'playing' ? t("일시정지 (멈춤)") : t("재생")}
            className="w-8 h-8 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-white flex items-center justify-center shadow-lg shadow-[#F97316]/20 transition-all active:scale-95"
          >
            {playbackStatus === 'playing' ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>

          {/* Dedicated Stop Button */}
          <button
            type="button"
            onClick={onStop}
            disabled={!track}
            title={t("정지 (재생 중단 및 처음 위치로)")}
            className="w-8 h-8 rounded-lg bg-[#23272E] hover:bg-[#2C313A] disabled:opacity-40 border border-white/[0.08] text-[#E5E7EB] hover:text-white flex items-center justify-center transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
          </button>

          <button
            type="button"
            onClick={onNext}
            title={t("다음 곡")}
            className="p-2 rounded-lg text-[#CBD0D9] hover:text-white hover:bg-white/[0.05] transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            title={
              repeatMode === 'off'
                ? t("반복 끄기")
                : repeatMode === 'all'
                ? t("전체 반복")
                : t("한 곡 반복")
            }
            className={`p-2 rounded-lg transition-colors ${
              repeatMode !== 'off'
                ? 'text-[#F97316] bg-[#F97316]/10'
                : 'text-[#8C93A1] hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Scrubbable Progress Bar */}
        <div className="w-full flex items-center gap-3">
          <span className="text-[11px] font-mono tabular-nums text-[#8C93A1] w-10 text-right">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 h-4 flex items-center group">
            <div className="w-full h-1.5 rounded-full bg-[#262A31] overflow-hidden">
              <div
                className="h-full bg-[#F97316] transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div
              className="w-3 h-3 rounded-full bg-white border-2 border-[#F97316] shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute -ml-1.5"
              style={{ left: `${progressPct}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              aria-label={t("재생 위치 탐색")}
              className="studio-slider absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="text-[11px] font-mono tabular-nums text-[#8C93A1] w-10">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Right: EQ Shortcut, Inspector Toggle, Window Modes, Volume Control */}
      <div className="flex items-center justify-end gap-2 w-[340px] shrink-0">
        <button
          type="button"
          onClick={onOpenEq}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
            eqEnabled
              ? 'bg-[#F97316]/12 border-[#F97316]/40 text-[#FDBA74]'
              : 'bg-[#202329] border-white/[0.07] text-[#8C93A1] hover:text-white'
          }`}
          title={t("이퀄라이저 콘솔 열기")}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>EQ {eqEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleInspector}
          className={`p-2 rounded-lg border transition-colors ${
            showInspector
              ? 'bg-[#252931] border-white/[0.12] text-[#F97316]'
              : 'bg-[#1E2126] border-white/[0.06] text-[#8C93A1] hover:text-white'
          }`}
          title={t("우측 가사 · 앨범 패널 접기/펼치기")}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenMiniWindow}
          className="p-2 rounded-lg bg-[#1E2126] border border-white/[0.06] text-[#8C93A1] hover:text-[#F97316] hover:border-white/[0.12] transition-colors"
          title={t("미니 윈도우 모드 전환")}
        >
          <PictureInPicture2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onMinimizeToTray}
          className="p-2 rounded-lg bg-[#1E2126] border border-white/[0.06] text-[#8C93A1] hover:text-white hover:border-white/[0.12] transition-colors"
          title={t("우측 하단 트레이로 최소화")}
        >
          <Minimize2 className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 w-28 pl-1">
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? t("음소거 해제") : t("음소거")}
            className="text-[#9CA3AF] hover:text-white transition-colors shrink-0"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#F97316]" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <div className="relative flex-1 h-4 flex items-center group">
            <div className="w-full h-1.5 rounded-full bg-[#262A31] overflow-hidden">
              <div
                className="h-full bg-[#F97316]"
                style={{ width: `${displayVolPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label={t("마스터 볼륨")}
              className="studio-slider absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>

          <span className="text-[11px] font-mono tabular-nums text-[#8C93A1] w-8 text-right">
            {displayVolPct}%
          </span>
        </div>
      </div>
    </footer>
  );
};
