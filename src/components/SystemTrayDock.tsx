import { useI18n } from "../i18n";
import React, { useState } from 'react';
import {
  ChevronUp,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';
import { PlaybackStatus, Track } from '../types/music';
import { formatTime } from '../utils/formatters';
import { AlbumArtwork } from './AlbumArtwork';

interface SystemTrayDockProps {
  track: Track | null;
  playbackStatus: PlaybackStatus;
  currentTime: number;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestoreFull: () => void;
  onOpenMini: () => void;
}

export const SystemTrayDock: React.FC<SystemTrayDockProps> = ({
  track,
  playbackStatus,
  currentTime,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onRestoreFull,
  onOpenMini,
}) => {
  const { t } = useI18n();
  const [flyoutOpen, setFlyoutOpen] = useState(true);

  return (
    <div className="fixed inset-0 z-40 bg-[#0D0E10] flex flex-col items-center justify-center p-6 select-none">
      {/* Subtle Desktop Minimized State Guide */}
      <div className="max-w-md w-full bg-[#16181C] border border-white/[0.08] rounded-2xl p-6 text-center space-y-4">
        <div className="w-11 h-11 mx-auto rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 flex items-center justify-center">
          <span className="w-3.5 h-3.5 rounded-sm bg-[#F97316]" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-[16px] font-bold text-white">{t("우측 하단 작업 표시줄 트레이로 최소화됨")}</h2>
          <p className="text-[13px] text-[#9CA3AF] leading-relaxed">{t("음악 재생은 백그라운드에서 계속 유지됩니다. 우측 하단 트레이 아이콘을 클릭하여 빠르게 제어하거나 창을 다시 열 수 있습니다.")}</p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenMini}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#22262C] hover:bg-[#2B3038] border border-white/[0.08] text-[13px] font-medium text-[#E5E7EB] hover:text-white transition-colors"
          >
            <PictureInPicture2 className="w-4 h-4 text-[#F97316]" />
            <span>{t("미니 윈도우 열기")}</span>
          </button>
          <button
            type="button"
            onClick={onRestoreFull}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-[13px] font-semibold text-white transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
            <span>{t("전체 창 복원")}</span>
          </button>
        </div>
      </div>

      {/* Bottom-Right Windows Taskbar Tray Area */}
      <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2.5">
        {flyoutOpen && (
          <div className="w-[312px] bg-[#181B20] border border-white/[0.12] rounded-xl shadow-2xl p-3.5 space-y-3">
            <div className="flex items-center gap-3">
              <AlbumArtwork
                src={track?.coverUrl}
                alt={track?.album ?? 'Album'}
                sizeClass="w-11 h-11"
                roundedClass="rounded-lg"
                isPlaying={playbackStatus === 'playing'}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-white truncate">
                  {track?.title ?? t("재생 중인 음원 없음")}
                </div>
                <div className="text-[11px] text-[#9CA3AF] truncate">
                  {track?.artist ?? t("온음")}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-[#7B8290]">
                  {formatTime(currentTime)} / {formatTime(track?.duration ?? 0)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onPrev}
                  title={t("이전 곡")}
                  className="p-1.5 rounded-md text-[#CBD0D9] hover:text-white hover:bg-white/[0.06]"
                >
                  <SkipBack className="w-3.5 h-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  disabled={!track}
                  title={playbackStatus === 'playing' ? t("일시정지") : t("재생")}
                  className="w-7 h-7 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center"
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
                  className="p-1.5 rounded-md text-[#CBD0D9] hover:text-white hover:bg-white/[0.06]"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  title={t("다음 곡")}
                  className="p-1.5 rounded-md text-[#CBD0D9] hover:text-white hover:bg-white/[0.06]"
                >
                  <SkipForward className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenMini}
                  title={t("미니 윈도우")}
                  className="px-2 py-1 rounded text-[11px] font-medium bg-[#22262C] hover:bg-[#2B3038] text-[#D1D5DB]"
                >{t("미니창")}</button>
                <button
                  type="button"
                  onClick={onRestoreFull}
                  title={t("전체 창 복원")}
                  className="px-2 py-1 rounded text-[11px] font-semibold bg-[#F97316]/15 hover:bg-[#F97316]/25 text-[#FDBA74]"
                >{t("복원")}</button>
              </div>
            </div>
          </div>
        )}

        {/* Simulated Windows Taskbar System Tray Pill-Free Icon Bar */}
        <div className="bg-[#181B20] border border-white/[0.12] rounded-lg px-3 py-2 shadow-xl flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFlyoutOpen((prev) => !prev)}
            className="flex items-center gap-2 text-[12px] font-medium text-[#E5E7EB] hover:text-white transition-colors"
            title={t("트레이 컨트롤 열기/닫기")}
          >
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F97316]" />
            <span>{t("온음 트레이")}</span>
            <ChevronUp
              className={`w-3.5 h-3.5 text-[#8C93A1] transition-transform ${
                flyoutOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          <span className="h-3.5 w-px bg-white/[0.1]" />
          <button
            type="button"
            onClick={onRestoreFull}
            className="text-[11px] font-medium text-[#FDBA74] hover:text-[#F97316]"
          >{t("창 열기")}</button>
        </div>
      </div>
    </div>
  );
};
