import React, { useMemo, useState } from 'react';
import { Power, RotateCcw, Save, Sparkles, Volume2 } from 'lucide-react';
import { EQ_FREQ_LABELS } from '../data/initialLibrary';
import { EqPreset } from '../types/music';

interface EqualizerViewProps {
  enabled: boolean;
  preamp: number;
  bands: number[];
  bassBoost: number;
  trebleClarity: number;
  stereoExpandEnabled: boolean;
  stereoWidth: number;
  crossfadeSeconds: number;
  presets: EqPreset[];
  activePresetId: string;
  onToggleEnabled: () => void;
  onChangePreamp: (val: number) => void;
  onChangeBand: (index: number, val: number) => void;
  onChangeBassBoost: (val: number) => void;
  onChangeTrebleClarity: (val: number) => void;
  onChangeStereoExpand: (enabled: boolean, width: number) => void;
  onChangeCrossfade: (seconds: number) => void;
  onSelectPreset: (preset: EqPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onResetFlat: () => void;
}

export const EqualizerView: React.FC<EqualizerViewProps> = ({
  enabled,
  preamp,
  bands,
  bassBoost,
  trebleClarity,
  stereoExpandEnabled,
  stereoWidth,
  crossfadeSeconds,
  presets,
  activePresetId,
  onToggleEnabled,
  onChangePreamp,
  onChangeBand,
  onChangeBassBoost,
  onChangeTrebleClarity,
  onChangeStereoExpand,
  onChangeCrossfade,
  onSelectPreset,
  onSaveCustomPreset,
  onResetFlat,
}) => {
  const [newPresetName, setNewPresetName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  // Build SVG smooth curve path for 10 bands (-12dB to +12dB)
  const curveData = useMemo(() => {
    const width = 900;
    const height = 160;
    const padX = 36;
    const padY = 18;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const points = bands.map((db, idx) => {
      const x = padX + (idx / (bands.length - 1)) * usableW;
      const clamped = enabled ? Math.max(-12, Math.min(12, db)) : 0;
      const y = padY + ((12 - clamped) / 24) * usableH;
      return { x, y, db: clamped };
    });

    if (points.length === 0) return { linePath: '', areaPath: '', points: [] };

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx1 = p0.x + (p1.x - p0.x) * 0.45;
      const cx2 = p0.x + (p1.x - p0.x) * 0.55;
      d += ` C ${cx1} ${p0.y}, ${cx2} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const baseY = padY + usableH / 2;
    const areaPath = `${d} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`;

    return { linePath: d, areaPath, points, width, height, padY, usableH };
  }, [bands, enabled]);

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;
    onSaveCustomPreset(newPresetName.trim());
    setNewPresetName('');
    setShowSaveInput(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#121417] px-8 py-7">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Console Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              10-Band 마스터 이퀄라이저 & 사운드 DSP
            </h1>
            <p className="text-[13px] text-[#9CA3AF] mt-1">
              실시간 Web Audio BiquadFilter 체인으로 모든 음원의 주파수 응답을 정밀하게 조율합니다. 슬라이더를 더블클릭하면 0.0 dB로 초기화됩니다.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleEnabled}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
                enabled
                  ? 'bg-[#F97316] border-[#F97316] text-white'
                  : 'bg-[#1D2025] border-white/[0.08] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{enabled ? 'EQ 활성화됨' : 'EQ 바이패스'}</span>
            </button>

            <button
              type="button"
              onClick={onResetFlat}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D2025] hover:bg-[#262A31] border border-white/[0.08] text-[13px] font-medium text-[#D1D5DB] hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>플랫 초기화</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSaveInput((prev) => !prev)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D2025] hover:bg-[#262A31] border border-white/[0.08] text-[13px] font-medium text-[#D1D5DB] hover:text-white transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-[#F97316]" />
              <span>프리셋 저장</span>
            </button>
          </div>
        </div>

        {/* Save Custom Preset Bar */}
        {showSaveInput && (
          <form
            onSubmit={handleSavePreset}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#181B20] border border-[#F97316]/30"
          >
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="새 사용자 EQ 프리셋 이름을 입력하세요 (예: 나의 재즈 세팅)"
              autoFocus
              className="flex-1 px-3.5 py-2 rounded-lg bg-[#111316] border border-white/[0.1] text-[13px] text-white placeholder-[#6E7685] focus:outline-none focus:border-[#F97316]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-semibold transition-colors"
            >
              저장
            </button>
            <button
              type="button"
              onClick={() => setShowSaveInput(false)}
              className="px-3 py-2 rounded-lg text-[13px] text-[#9CA3AF] hover:text-white"
            >
              취소
            </button>
          </form>
        )}

        {/* Preset Selector Strip */}
        <div className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#9CA3AF]">
              사운드 프리셋
            </span>
            <span className="text-[12px] text-[#7B8290]">
              {presets.find((p) => p.id === activePresetId)?.description ??
                '사용자 지정 커스텀 커브'}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {presets.map((preset) => {
              const active = preset.id === activePresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                    active
                      ? 'bg-[#F97316]/15 border-[#F97316] text-[#FDBA74]'
                      : 'bg-[#1E2127] border-white/[0.06] text-[#A1A7B3] hover:text-white hover:border-white/[0.14]'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* SVG Frequency Response Curve + 10-Band Fader Console */}
        <div className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-6">
          {/* Interactive Response Graph */}
          <div className="relative bg-[#111316] border border-white/[0.06] rounded-xl overflow-hidden px-3 py-2">
            <svg
              viewBox="0 0 900 160"
              className="w-full h-40 select-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="eqAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F97316" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal dB grid lines */}
              {[-12, -6, 0, 6, 12].map((db) => {
                const y = 18 + ((12 - db) / 24) * (160 - 36);
                return (
                  <g key={db}>
                    <line
                      x1="28"
                      x2="872"
                      y1={y}
                      y2={y}
                      stroke={db === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)'}
                      strokeDasharray={db === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x="6"
                      y={y + 3}
                      fill="#6E7685"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {db > 0 ? `+${db}` : db}
                    </text>
                  </g>
                );
              })}

              {/* Area + Curve */}
              {curveData.areaPath && (
                <path
                  d={curveData.areaPath}
                  fill="url(#eqAreaGrad)"
                  opacity={enabled ? 1 : 0.35}
                />
              )}
              {curveData.linePath && (
                <path
                  d={curveData.linePath}
                  fill="none"
                  stroke={enabled ? '#F97316' : '#6B7280'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Control nodes */}
              {curveData.points.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill="#17191D"
                  stroke={enabled ? '#F97316' : '#6B7280'}
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>

          {/* Preamp + 10 Vertical Faders */}
          <div className="grid grid-cols-11 gap-2 pt-2">
            {/* Preamp Fader */}
            <div className="flex flex-col items-center border-r border-white/[0.07] pr-2">
              <span className="text-[11px] font-mono tabular-nums text-[#FDBA74] mb-2">
                {preamp > 0 ? `+${preamp.toFixed(1)}` : preamp.toFixed(1)} dB
              </span>
              <div className="h-44 flex items-center justify-center relative w-full">
                <div className="w-1.5 h-40 rounded-full bg-[#111316] border border-white/[0.07] relative overflow-hidden pointer-events-none">
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-[#F97316]/80"
                    style={{
                      height: `${((preamp + 12) / 24) * 100}%`,
                      opacity: enabled ? 1 : 0.35,
                    }}
                  />
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={preamp}
                  onChange={(e) => onChangePreamp(parseFloat(e.target.value))}
                  onDoubleClick={() => onChangePreamp(0)}
                  aria-label="프리앰프 게인"
                  className="eq-vertical absolute inset-0 w-full h-40 opacity-0 cursor-ns-resize"
                />
              </div>
              <span className="text-[11px] font-semibold text-[#CBD0D9] mt-2">
                프리앰프
              </span>
            </div>

            {/* 10 Frequency Bands */}
            {bands.map((gain, idx) => {
              const pct = ((gain + 12) / 24) * 100;
              return (
                <div key={EQ_FREQ_LABELS[idx]} className="flex flex-col items-center">
                  <span
                    className={`text-[11px] font-mono tabular-nums mb-2 ${
                      gain !== 0 && enabled ? 'text-white font-medium' : 'text-[#7B8290]'
                    }`}
                  >
                    {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
                  </span>

                  <div className="h-44 flex items-center justify-center relative w-full group">
                    {/* Track */}
                    <div className="w-1.5 h-40 rounded-full bg-[#111316] border border-white/[0.07] relative">
                      {/* Center 0dB tick */}
                      <div className="absolute top-1/2 -left-1.5 -right-1.5 h-px bg-white/[0.15]" />
                      {/* Fill from 0dB center */}
                      <div
                        className="absolute left-0 right-0 rounded-full transition-all duration-75"
                        style={{
                          backgroundColor: enabled ? '#F97316' : '#525866',
                          bottom: gain >= 0 ? '50%' : `${pct}%`,
                          height: `${Math.abs(gain / 24) * 100}%`,
                        }}
                      />
                      {/* Thumb indicator */}
                      <div
                        className="absolute left-1/2 -translate-x-1/2 w-4 h-2.5 rounded-sm bg-[#E5E7EB] group-hover:bg-white border border-black/40 shadow pointer-events-none"
                        style={{ bottom: `calc(${pct}% - 5px)` }}
                      />
                    </div>

                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={gain}
                      onChange={(e) => onChangeBand(idx, parseFloat(e.target.value))}
                      onDoubleClick={() => onChangeBand(idx, 0)}
                      aria-label={`${EQ_FREQ_LABELS[idx]} 대역`}
                      className="eq-vertical absolute inset-0 w-full h-40 opacity-0 cursor-ns-resize"
                    />
                  </div>

                  <span className="text-[11px] font-mono text-[#9CA3AF] mt-2">
                    {EQ_FREQ_LABELS[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hi-Res Acoustic DSP Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Bass Boost */}
          <div className="bg-[#17191D] border border-white/[0.07] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#F97316]" />
                <span className="text-[13px] font-semibold text-white">
                  저음 부스트
                </span>
              </div>
              <span className="text-[12px] font-mono tabular-nums text-[#FDBA74]">
                {bassBoost}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={bassBoost}
              onChange={(e) => onChangeBassBoost(parseInt(e.target.value, 10))}
              className="w-full accent-[#F97316] cursor-pointer"
            />
            <p className="text-[11px] text-[#7B8290]">
              95Hz 이하 서브 베이스 로우쉘프 필터 강화
            </p>
          </div>

          {/* Treble Clarity */}
          <div className="bg-[#17191D] border border-white/[0.07] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#F97316]" />
                <span className="text-[13px] font-semibold text-white">
                  고음 선명도
                </span>
              </div>
              <span className="text-[12px] font-mono tabular-nums text-[#FDBA74]">
                {trebleClarity}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={trebleClarity}
              onChange={(e) => onChangeTrebleClarity(parseInt(e.target.value, 10))}
              className="w-full accent-[#F97316] cursor-pointer"
            />
            <p className="text-[11px] text-[#7B8290]">
              6.5kHz 이상 공기감 및 배음 디테일 보정
            </p>
          </div>

          {/* Stereo Width */}
          <div className="bg-[#17191D] border border-white/[0.07] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-white">
                스테레오 공간감
              </span>
              <button
                type="button"
                onClick={() => onChangeStereoExpand(!stereoExpandEnabled, stereoWidth)}
                className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  stereoExpandEnabled
                    ? 'bg-[#F97316] text-white'
                    : 'bg-[#252930] text-[#8C93A1]'
                }`}
              >
                {stereoExpandEnabled ? '켜짐' : '꺼짐'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!stereoExpandEnabled}
              value={stereoWidth}
              onChange={(e) =>
                onChangeStereoExpand(stereoExpandEnabled, parseInt(e.target.value, 10))
              }
              className="w-full accent-[#F97316] disabled:opacity-40 cursor-pointer"
            />
            <p className="text-[11px] text-[#7B8290] font-mono tabular-nums">
              음장 확장 폭: {stereoWidth}%
            </p>
          </div>

          {/* Crossfade */}
          <div className="bg-[#17191D] border border-white/[0.07] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-white">
                트랙 크로스페이드
              </span>
              <span className="text-[12px] font-mono tabular-nums text-[#FDBA74]">
                {crossfadeSeconds === 0 ? '끄기' : `${crossfadeSeconds}초`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 2, 4, 6].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChangeCrossfade(sec)}
                  className={`py-1.5 rounded-md text-[12px] font-mono transition-colors ${
                    crossfadeSeconds === sec
                      ? 'bg-[#F97316] text-white font-semibold'
                      : 'bg-[#22262C] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {sec === 0 ? 'OFF' : `${sec}s`}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#7B8290]">
              트랙 전환 시 끊김 없는 페이드 연결
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
