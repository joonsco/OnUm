import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Heart,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sliders,
  Square,
} from 'lucide-react';
import { LyricLine, PlaybackStatus, Track } from '../types/music';
import { formatTime, parseLyricsText, serializeLyrics } from '../utils/formatters';
import { AlbumArtwork } from './AlbumArtwork';
import { SpectrumVisualizer } from './SpectrumVisualizer';

interface NowPlayingViewProps {
  track: Track | null;
  currentTime: number;
  playbackStatus: PlaybackStatus;
  autoScrollLyrics: boolean;
  showSpectrum: boolean;
  compact?: boolean;
  onSeek: (time: number) => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: (trackId: string) => void;
  onUpdateLyrics: (trackId: string, lyrics: LyricLine[]) => void;
  onOpenEq?: () => void;
}

export const NowPlayingView: React.FC<NowPlayingViewProps> = ({
  track,
  currentTime,
  playbackStatus,
  autoScrollLyrics,
  showSpectrum,
  compact = false,
  onSeek,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onToggleFavorite,
  onUpdateLyrics,
  onOpenEq,
}) => {
  const [isEditingLyrics, setIsEditingLyrics] = useState(false);
  const [draftLyrics, setDraftLyrics] = useState('');
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setIsEditingLyrics(false);
    if (track) {
      setDraftLyrics(serializeLyrics(track.lyrics));
    }
  }, [track?.id]);

  const activeLyricIndex = useMemo(() => {
    if (!track || track.lyrics.length === 0) return -1;
    let found = -1;
    for (let i = 0; i < track.lyrics.length; i++) {
      if (currentTime >= track.lyrics[i].time) {
        found = i;
      } else {
        break;
      }
    }
    return found;
  }, [track, currentTime]);

  useEffect(() => {
    if (autoScrollLyrics && !isEditingLyrics && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIndex, autoScrollLyrics, isEditingLyrics]);

  if (!track) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#121417] text-[#7B8290] text-[14px] p-6 text-center">
        재생 중인 음원이 없습니다. 라이브러리에서 곡을 선택해 주세요.
      </div>
    );
  }

  const handleSaveLyrics = () => {
    const parsed = parseLyricsText(draftLyrics, track.duration);
    onUpdateLyrics(track.id, parsed);
    setIsEditingLyrics(false);
  };

  if (compact) {
    return (
      <aside className="w-[290px] shrink-0 bg-[#15171B] border-l border-white/[0.07] flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#8C93A1]">
              현재 재생 중
            </span>
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              className={`p-1 rounded transition-colors ${
                track.isFavorite
                  ? 'text-[#F97316]'
                  : 'text-[#6E7685] hover:text-white'
              }`}
              title="즐겨찾기"
            >
              <Heart
                className={`w-3.5 h-3.5 ${track.isFavorite ? 'fill-current' : ''}`}
              />
            </button>
          </div>

          <AlbumArtwork
            src={track.coverUrl}
            alt={track.album}
            sizeClass="w-full aspect-square"
            roundedClass="rounded-lg"
            isPlaying={playbackStatus === 'playing'}
          />

          <div className="space-y-0.5">
            <h2 className="text-[14px] font-bold text-white truncate leading-snug">
              {track.title}
            </h2>
            <p className="text-[12px] text-[#A1A7B3] truncate leading-snug">
              {track.artist}
            </p>
            <div className="text-[10.5px] font-mono tabular-nums text-[#7B8290] pt-0.5 truncate">
              {track.format} · {track.bitDepth} / {track.sampleRate} · {track.bitrate}
            </div>
          </div>

          {showSpectrum && (
            <div className="pt-0.5">
              <SpectrumVisualizer
                isPlaying={playbackStatus === 'playing'}
                height={32}
                barCount={26}
              />
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 py-2 border-b border-white/[0.05] flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#9CA3AF]">
              실시간 가사
            </span>
            <button
              type="button"
              onClick={() => {
                setDraftLyrics(serializeLyrics(track.lyrics));
                setIsEditingLyrics((prev) => !prev);
              }}
              className="text-[11px] text-[#8C93A1] hover:text-[#F97316] flex items-center gap-1 transition-colors"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isEditingLyrics ? '취소' : '편집'}</span>
            </button>
          </div>

          {isEditingLyrics ? (
            <div className="flex-1 p-4 flex flex-col gap-2.5">
              <textarea
                value={draftLyrics}
                onChange={(e) => setDraftLyrics(e.target.value)}
                placeholder="[00:12] 가사를 입력하거나 LRC 포맷을 붙여넣으세요..."
                className="flex-1 w-full p-3 rounded-lg bg-[#101214] border border-white/[0.1] text-[12px] text-[#E5E7EB] leading-relaxed resize-none focus:outline-none focus:border-[#F97316]"
              />
              <button
                type="button"
                onClick={handleSaveLyrics}
                className="w-full py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>가사 저장</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1.5">
              {track.lyrics.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-6">
                  <p className="text-[11.5px] text-[#6E7685] mb-2">
                    등록된 가사가 없습니다
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsEditingLyrics(true)}
                    className="text-[11.5px] font-medium text-[#F97316] hover:underline"
                  >
                    직접 가사 추가하기
                  </button>
                </div>
              ) : (
                track.lyrics.map((line, i) => {
                  const isActive = i === activeLyricIndex;
                  const isPast = i < activeLyricIndex;
                  return (
                    <button
                      key={`${line.time}-${i}`}
                      ref={isActive ? activeLineRef : null}
                      type="button"
                      onClick={() => onSeek(line.time)}
                      className={`block w-full text-left transition-all duration-150 leading-snug py-0.5 ${
                        isActive
                          ? 'text-[12.5px] font-semibold text-[#F97316]'
                          : isPast
                          ? 'text-[11.5px] text-[#6E7685] hover:text-[#CBD0D9]'
                          : 'text-[11.5px] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {line.text}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    );
  }

  // Full Studio View ('가사 · 앨범' tab)
  return (
    <div className="flex-1 overflow-y-auto bg-[#121417] px-8 py-7">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Album Jacket & Precision Deck */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-[#17191D] border border-white/[0.07] rounded-2xl p-6">
          <div className="space-y-5">
            <AlbumArtwork
              src={track.coverUrl}
              alt={track.album}
              sizeClass="w-full aspect-square"
              roundedClass="rounded-xl"
              isPlaying={playbackStatus === 'playing'}
            />

            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-white truncate">
                    {track.title}
                  </h2>
                  <p className="text-[14px] text-[#A1A7B3] truncate mt-0.5">
                    {track.artist} · {track.album}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.id)}
                  className={`p-2 rounded-lg border border-white/[0.07] transition-colors shrink-0 ${
                    track.isFavorite
                      ? 'text-[#F97316] bg-[#F97316]/10 border-[#F97316]/30'
                      : 'text-[#8C93A1] hover:text-white bg-[#1E2126]'
                  }`}
                  title="즐겨찾기"
                >
                  <Heart
                    className={`w-4 h-4 ${track.isFavorite ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              <div className="flex items-center flex-wrap gap-2 text-[12px] font-mono tabular-nums text-[#8C93A1] pt-1">
                <span className="text-[#F97316] font-medium">{track.format}</span>
                <span aria-hidden="true">·</span>
                <span>{track.bitDepth}</span>
                <span aria-hidden="true">·</span>
                <span>{track.sampleRate}</span>
                <span aria-hidden="true">·</span>
                <span>{track.bitrate}</span>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-white/[0.06] space-y-4">
            {showSpectrum && (
              <SpectrumVisualizer
                isPlaying={playbackStatus === 'playing'}
                height={52}
                barCount={40}
              />
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrev}
                  className="p-2.5 rounded-lg bg-[#202329] hover:bg-[#2A2E36] text-[#D1D5DB] hover:text-white transition-colors"
                  title="이전 곡"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  className="px-5 py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-[13px] flex items-center gap-2 transition-colors"
                >
                  {playbackStatus === 'playing' ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>일시정지</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>재생</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onStop}
                  className="p-2.5 rounded-lg bg-[#202329] hover:bg-[#2A2E36] text-[#D1D5DB] hover:text-white transition-colors"
                  title="정지 (0:00으로 되돌리기)"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="p-2.5 rounded-lg bg-[#202329] hover:bg-[#2A2E36] text-[#D1D5DB] hover:text-white transition-colors"
                  title="다음 곡"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {onOpenEq && (
                <button
                  type="button"
                  onClick={onOpenEq}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#202329] hover:bg-[#2A2E36] border border-white/[0.07] text-[12px] font-medium text-[#CBD0D9] hover:text-white transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>EQ 조절</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Synchronized Lyrics Stage */}
        <div className="lg:col-span-7 bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 flex flex-col min-h-[540px] max-h-[680px]">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
            <div>
              <h3 className="text-[16px] font-semibold text-white">
                싱크 가사 (Lyrics)
              </h3>
              <p className="text-[12px] text-[#8C93A1] mt-0.5">
                가사 줄을 클릭하면 해당 재생 구간으로 바로 이동합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftLyrics(serializeLyrics(track.lyrics));
                setIsEditingLyrics((prev) => !prev);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#202329] hover:bg-[#2A2E36] border border-white/[0.07] text-[12px] font-medium text-[#D1D5DB] hover:text-white transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#F97316]" />
              <span>{isEditingLyrics ? '편집 닫기' : '가사 / LRC 편집'}</span>
            </button>
          </div>

          {isEditingLyrics ? (
            <div className="flex-1 flex flex-col gap-3 pt-4">
              <textarea
                value={draftLyrics}
                onChange={(e) => setDraftLyrics(e.target.value)}
                placeholder="[00:10] 첫 번째 가사 줄&#10;[00:18] 두 번째 가사 줄"
                className="flex-1 w-full p-4 rounded-xl bg-[#111316] border border-white/[0.1] text-[14px] font-mono text-[#E5E7EB] leading-relaxed resize-none focus:outline-none focus:border-[#F97316]"
              />
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#7B8290]">
                  [mm:ss] LRC 타임스탬프 또는 일반 텍스트를 모두 지원합니다.
                </span>
                <button
                  type="button"
                  onClick={handleSaveLyrics}
                  className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>가사 저장</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-4 pr-2 space-y-1.5">
              {track.lyrics.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <p className="text-[13px] text-[#8C93A1] mb-3">
                    이 음원에 등록된 가사가 아직 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsEditingLyrics(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#22262C] hover:bg-[#2B3038] border border-white/[0.08] text-[12px] font-medium text-[#F97316] transition-colors"
                  >
                    가사 입력하기
                  </button>
                </div>
              ) : (
                track.lyrics.map((line, idx) => {
                  const isActive = idx === activeLyricIndex;
                  const isPast = idx < activeLyricIndex;
                  return (
                    <button
                      key={`${line.time}-${idx}`}
                      ref={isActive ? activeLineRef : null}
                      type="button"
                      onClick={() => onSeek(line.time)}
                      className={`group w-full flex items-baseline gap-3 text-left py-1 px-2.5 rounded-lg transition-all duration-150 ${
                        isActive
                          ? 'bg-[#F97316]/10'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-mono tabular-nums shrink-0 ${
                          isActive
                            ? 'text-[#F97316]'
                            : 'text-[#5E6573] group-hover:text-[#8C93A1]'
                        }`}
                      >
                        {formatTime(line.time)}
                      </span>
                      <span
                        className={`leading-snug transition-colors ${
                          isActive
                            ? 'text-[15px] font-bold text-white'
                            : isPast
                            ? 'text-[13px] font-medium text-[#6B7280] group-hover:text-[#CBD0D9]'
                            : 'text-[13px] font-medium text-[#9CA3AF] group-hover:text-white'
                        }`}
                      >
                        {line.text}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
