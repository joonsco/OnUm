import React from 'react';
import {
  AudioLines,
  Cpu,
  Disc,
  Minimize2,
  Monitor,
  Package,
  PictureInPicture2,
  ShieldCheck,
} from 'lucide-react';
import {
  DitherMode,
  HiResSettings,
  OutputDriverMode,
  ReplayGainMode,
  WindowMode,
} from '../types/music';

interface SettingsViewProps {
  settings: HiResSettings;
  windowMode: WindowMode;
  onUpdate: (patch: Partial<HiResSettings>) => void;
  onChangeWindowMode: (mode: WindowMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  windowMode,
  onUpdate,
  onChangeWindowMode,
}) => {
  const drivers: { id: OutputDriverMode; label: string; desc: string }[] = [
    {
      id: 'wasapi',
      label: 'WASAPI Exclusive',
      desc: 'Windows 오디오 믹서를 우회하여 DAC에 비트 퍼펙트로 출력합니다.',
    },
    {
      id: 'asio',
      label: 'ASIO Low Latency',
      desc: '외장 오디오 인터페이스 전용 초저지연 스트림 모드입니다.',
    },
    {
      id: 'directsound',
      label: 'Windows DirectSound',
      desc: '시스템 효과음 및 타 앱과 호환되는 표준 윈도우 출력입니다.',
    },
    {
      id: 'webaudio',
      label: 'Web Audio Precision',
      desc: '브라우저 내장 32-bit 부동소수점 DSP 엔진을 사용합니다.',
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#121417] px-8 py-7">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-5 border-b border-white/[0.07]">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            고음질 사운드 출력 및 엔진 설정
          </h1>
          <p className="text-[13px] text-[#9CA3AF] mt-1">
            Windows 오디오 출력 드라이버, 샘플링 레이트, 비트 심도 및 가사/스펙트럼 표시 옵션을 설정합니다.
          </p>
        </div>

        {/* Output Driver Mode */}
        <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <AudioLines className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-[15px] font-semibold text-white">
              Windows 오디오 출력 드라이버
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drivers.map((drv) => {
              const active = settings.driverMode === drv.id;
              return (
                <button
                  key={drv.id}
                  type="button"
                  onClick={() => onUpdate({ driverMode: drv.id })}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#F97316]/10 border-[#F97316] text-white'
                      : 'bg-[#1C1F24] border-white/[0.06] text-[#CBD0D9] hover:border-white/[0.15]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[14px] font-semibold">{drv.label}</span>
                    {active && (
                      <span className="text-[11px] font-medium text-[#F97316]">
                        선택됨
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#8C93A1] leading-relaxed">
                    {drv.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Sample Rate & Bit Depth */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-4 h-4 text-[#F97316]" />
              <h2 className="text-[15px] font-semibold text-white">
                목표 샘플링 레이트
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                ['44.1 kHz', '48.0 kHz', '96.0 kHz', '192.0 kHz'] as HiResSettings['targetSampleRate'][]
              ).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onUpdate({ targetSampleRate: rate })}
                  className={`py-2.5 px-3 rounded-lg font-mono tabular-nums text-[13px] border transition-colors ${
                    settings.targetSampleRate === rate
                      ? 'bg-[#F97316] border-[#F97316] text-white font-semibold'
                      : 'bg-[#1C1F24] border-white/[0.06] text-[#A1A7B3] hover:text-white'
                  }`}
                >
                  {rate}
                </button>
              ))}
            </div>
            <p className="text-[12px] text-[#7B8290]">
              고해상도 FLAC/WAV 재생 시 리샘플링 손실을 최소화합니다.
            </p>
          </section>

          <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Disc className="w-4 h-4 text-[#F97316]" />
              <h2 className="text-[15px] font-semibold text-white">
                내부 DSP 비트 심도
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                ['16-bit', '24-bit', '32-bit Float'] as HiResSettings['bitDepth'][]
              ).map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() => onUpdate({ bitDepth: depth })}
                  className={`py-2.5 px-3 rounded-lg font-mono text-[12px] border transition-colors ${
                    settings.bitDepth === depth
                      ? 'bg-[#F97316] border-[#F97316] text-white font-semibold'
                      : 'bg-[#1C1F24] border-white/[0.06] text-[#A1A7B3] hover:text-white'
                  }`}
                >
                  {depth}
                </button>
              ))}
            </div>
            <p className="text-[12px] text-[#7B8290]">
              32-bit Float 파이프라인은 EQ 부스트 시 디지털 클리핑을 방지합니다.
            </p>
          </section>
        </div>

        {/* ReplayGain, Dithering & UI toggles */}
        <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-[15px] font-semibold text-white">
              음량 정규화 · 디더링 · 화면 옵션
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-[#CBD0D9] block">
                리플레이 게인 (음량 평준화)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'off', label: '끄기' },
                    { id: 'track', label: '트랙 기준' },
                    { id: 'album', label: '앨범 기준' },
                  ] as { id: ReplayGainMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdate({ replayGain: item.id })}
                    className={`py-2 rounded-lg text-[12px] font-medium border transition-colors ${
                      settings.replayGain === item.id
                        ? 'bg-[#F97316]/15 border-[#F97316] text-[#FDBA74]'
                        : 'bg-[#1C1F24] border-white/[0.06] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-[#CBD0D9] block">
                디더링 (Dithering)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'tpdf', label: 'TPDF' },
                    { id: 'noise-shaping', label: 'Noise Shaping' },
                    { id: 'off', label: '끄기' },
                  ] as { id: DitherMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdate({ dithering: item.id })}
                    className={`py-2 rounded-lg text-[12px] font-medium border transition-colors ${
                      settings.dithering === item.id
                        ? 'bg-[#F97316]/15 border-[#F97316] text-[#FDBA74]'
                        : 'bg-[#1C1F24] border-white/[0.06] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoScrollLyrics}
                onChange={(e) => onUpdate({ autoScrollLyrics: e.target.checked })}
                className="w-4 h-4 accent-[#F97316] rounded"
              />
              <span className="text-[13px] text-[#E5E7EB]">
                재생 위치에 맞춰 가사 자동 스크롤
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showSpectrum}
                onChange={(e) => onUpdate({ showSpectrum: e.target.checked })}
                className="w-4 h-4 accent-[#F97316] rounded"
              />
              <span className="text-[13px] text-[#E5E7EB]">
                실시간 오디오 스펙트럼 비주얼라이저 표시
              </span>
            </label>
          </div>
        </section>

        {/* Window Mode & Windows Desktop Packaging */}
        <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Package className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-[15px] font-semibold text-white">
              윈도우 창 모드 · Windows 실행 패키지 (Portable / Setup)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onChangeWindowMode('full')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                windowMode === 'full'
                  ? 'bg-[#F97316]/12 border-[#F97316] text-white'
                  : 'bg-[#1C1F24] border-white/[0.06] text-[#CBD0D9] hover:border-white/[0.15]'
              }`}
            >
              <Monitor className="w-4 h-4 text-[#F97316] shrink-0" />
              <div>
                <div className="text-[13px] font-semibold">전체 창 모드</div>
                <div className="text-[11px] text-[#8C93A1]">기본 데스크톱 레이아웃</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeWindowMode('mini')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                windowMode === 'mini'
                  ? 'bg-[#F97316]/12 border-[#F97316] text-white'
                  : 'bg-[#1C1F24] border-white/[0.06] text-[#CBD0D9] hover:border-white/[0.15]'
              }`}
            >
              <PictureInPicture2 className="w-4 h-4 text-[#F97316] shrink-0" />
              <div>
                <div className="text-[13px] font-semibold">미니 윈도우</div>
                <div className="text-[11px] text-[#8C93A1]">드래그 가능한 컴팩트 창</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeWindowMode('tray')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                windowMode === 'tray'
                  ? 'bg-[#F97316]/12 border-[#F97316] text-white'
                  : 'bg-[#1C1F24] border-white/[0.06] text-[#CBD0D9] hover:border-white/[0.15]'
              }`}
            >
              <Minimize2 className="w-4 h-4 text-[#F97316] shrink-0" />
              <div>
                <div className="text-[13px] font-semibold">우측 하단 트레이</div>
                <div className="text-[11px] text-[#8C93A1]">작업 표시줄 트레이 최소화</div>
              </div>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#121417] border border-white/[0.06] space-y-2.5 text-[12px] text-[#A1A7B3]">
            <div className="font-semibold text-white">
              Windows 네이티브 실행 파일(.exe) 빌드 구성 포함됨
            </div>
            <p className="leading-relaxed">
              프로젝트 내 <span className="font-mono text-[#E5E7EB]">electron/main.cjs</span>와{' '}
              <span className="font-mono text-[#E5E7EB]">electron-builder.yml</span>이 구성되어 있어 Windows 환경에서 바로 실행되는 무설치 포터블(.exe) 및 설치형 인스톨러(Setup.exe)를 생성할 수 있습니다.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 font-mono text-[11px]">
              <div className="p-2.5 rounded-lg bg-[#1A1D22] border border-white/[0.05]">
                <div className="text-[#F97316] mb-1">무설치 바로 실행 (Portable .exe)</div>
                <div className="text-[#E5E7EB]">npm run win:portable</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#1A1D22] border border-white/[0.05]">
                <div className="text-[#F97316] mb-1">윈도우 설치 버전 (NSIS Setup.exe)</div>
                <div className="text-[#E5E7EB]">npm run win:installer</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
