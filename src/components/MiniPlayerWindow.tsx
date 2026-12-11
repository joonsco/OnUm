import { useI18n } from "../i18n";
import React, { useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlaybackStatus, Track } from '../types/music';
import { formatTime } from '../utils/formatters';
import { AlbumArtwork } from './AlbumArtwork';

interface MiniPlayerWindowProps {
  fillWindow?: boolean;
  track: Track | null;
  playbackStatus: PlaybackStatus;
  currentTime: number;
  volume: number;
  isMuted: boolean;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onRestoreFull: () => void;
  onMinimizeToTray: () => void;
}

export const MiniPlayerWindow: React.FC<MiniPlayerWindowProps> = ({
  fillWindow = false,
  track,
  playbackStatus,
  currentTime,
  volume,
  isMuted,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onRestoreFull,
  onMinimizeToTray,
}) => {
  const { t } = useI18n();
  const [position, setPosition] = useState<{ x: number; y: number }>(() => ({
    x: Math.max(24, window.innerWidth - 404),
    y: Math.max(24, window.innerHeight - 256),
  }));
  const dragOffset = useRef<{ dx: number; dy: number } | null>(null);

  const activeLyric = useMemo(() => {
    if (!track || track.lyrics.length === 0) return null;
    let found = track.lyrics[0]?.text ?? null;
    for (let i = 0; i < track.lyrics.length; i++) {
      if (currentTime >= track.lyrics[i].time) {
        found = track.lyrics[i].text;
      } else {
        break;
      }
    }
    return found;
  }, [track, currentTime]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragOffset.current = {
      dx: e.clientX - position.x,
      dy: e.clientY - position.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffset.current) return;
    const nextX = Math.max(
      12,
      Math.min(window.innerWidth - 388, e.clientX - dragOffset.current.dx)
    );
    const nextY = Math.max(
      12,
      Math.min(window.innerHeight - 228, e.clientY - dragOffset.current.dy)
    );
    setPosition({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    dragOffset.current = null;
  };

  const duration = track?.duration ?? 0;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      style={fillWindow ? undefined : { transform: `translate3d(${position.x}px, ${position.y}px, 0)` }}
      className={`fixed z-40 bg-[#181B20] select-none ${fillWindow
        ? 'inset-0 overflow-auto'
        : 'top-0 left-0 w-[376px] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden'
      }`}
    >
      {/* Draggable Title Bar */}
      <div
        onPointerDown={fillWindow ? undefined : handlePointerDown}
        onPointerMove={fillWindow ? undefined : handlePointerMove}
        onPointerUp={fillWindow ? undefined : handlePointerUp}
        className={`h-9 px-3.5 bg-[#131519] border-b border-white/[0.07] flex items-center justify-between ${fillWindow ? "" : "cursor-move"}`}
      >
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-xs bg-[#F97316]" />
          <span className="text-[12px] font-semibold text-[#E5E7EB]">{t("온음 Mini")}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMinimizeToTray}
            title={t("우측 하단 트레이로 최소화")}
            className="p-1.5 rounded-md text-[#8C93A1] hover:text-white hover:bg-white/[0.07] transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRestoreFull}
            title={t("전체 창으로 복원")}
            className="p-1.5 rounded-md text-[#8C93A1] hover:text-[#F97316] hover:bg-white/[0.07] transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3.5">
        <div className="flex items-center gap-3.5">
          <AlbumArtwork
            src={track?.coverUrl}
            alt={track?.album ?? 'Album Cover'}
            sizeClass="w-14 h-14"
            roundedClass="rounded-lg"
            isPlaying={playbackStatus === 'playing'}
          />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold text-white truncate">
              {track?.title ?? t("재생 중인 곡 없음")}
            </div>
            <div className="text-[12px] text-[#9CA3AF] truncate">
              {track ? `${track.artist} · ${track.format}` : t("음원을 선택하세요")}
            </div>
            {activeLyric && (
              <div className="text-[11px] text-[#FDBA74] truncate mt-1">
                {activeLyric}
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono tabular-nums text-[#8C93A1] w-8">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 h-3 flex items-center">
            <div className="w-full h-1 rounded-full bg-[#262A31] overflow-hidden">
              <div
                className="h-full bg-[#F97316]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              aria-label={t("미니 플레이어 재생 위치")}
              className="studio-slider absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="text-[10px] font-mono tabular-nums text-[#8C93A1] w-8 text-right">
            {formatTime(duration)}
          </span>
        </div>

        {/* Transport + Volume Row */}
        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              title={t("이전 곡")}
              className="p-2 rounded-lg text-[#CBD0D9] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <SkipBack className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlayPause}
              disabled={!track}
              title={playbackStatus === 'playing' ? t("일시정지") : t("재생")}
              className="w-8 h-8 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-white flex items-center justify-center transition-colors"
            >
              {playbackStatus === 'playing' ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onStop}
              disabled={!track}
              title={t("정지")}
              className="p-2 rounded-lg bg-[#22262C] hover:bg-[#2B3038] text-[#D1D5DB] hover:text-white transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
            </button>
            <button
              type="button"
              onClick={onNext}
              title={t("다음 곡")}
              className="p-2 rounded-lg text-[#CBD0D9] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <SkipForward className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 w-24">
            <button
              type="button"
              onClick={onToggleMute}
              title={isMuted ? t("음소거 해제") : t("음소거")}
              className="text-[#8C93A1] hover:text-white shrink-0"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-[#F97316]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label={t("미니 플레이어 볼륨")}
              className="w-full accent-[#F97316] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
