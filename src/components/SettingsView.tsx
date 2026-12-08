import { useI18n } from "../i18n";
import React from 'react';
import {
  Minimize2,
  Monitor,
  Package,
  PictureInPicture2,
  ShieldCheck,
} from 'lucide-react';
import {
  HiResSettings,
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
  const { t } = useI18n();
  return (
    <div className="flex-1 overflow-y-auto bg-[#121417] px-8 py-7">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-5 border-b border-white/[0.07]">
          <h1 className="text-2xl font-bold text-white tracking-tight">{t("설정")}</h1>
          <p className="text-[13px] text-[#9CA3AF] mt-1">{t("오디오는 Web Audio를 통해 시스템 기본 출력 장치로 재생됩니다.")}</p>
        </div>

        <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-[15px] font-semibold text-white">{t("가사 및 스펙트럼")}</h2>
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoScrollLyrics}
                onChange={(e) => onUpdate({ autoScrollLyrics: e.target.checked })}
                className="w-4 h-4 accent-[#F97316] rounded"
              />
              <span className="text-[13px] text-[#E5E7EB]">{t("재생 위치에 맞춰 가사 자동 스크롤")}</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showSpectrum}
                onChange={(e) => onUpdate({ showSpectrum: e.target.checked })}
                className="w-4 h-4 accent-[#F97316] rounded"
              />
              <span className="text-[13px] text-[#E5E7EB]">{t("실시간 오디오 스펙트럼 비주얼라이저 표시")}</span>
            </label>
          </div>
        </section>

        {/* Window Mode & Windows Desktop Packaging */}
        <section className="bg-[#17191D] border border-white/[0.07] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Package className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-[15px] font-semibold text-white">{t("윈도우 창 모드 · Windows 실행 패키지 (Portable / Setup)")}</h2>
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
                <div className="text-[13px] font-semibold">{t("전체 창 모드")}</div>
                <div className="text-[11px] text-[#8C93A1]">{t("기본 데스크톱 레이아웃")}</div>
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
                <div className="text-[13px] font-semibold">{t("미니 윈도우")}</div>
                <div className="text-[11px] text-[#8C93A1]">{t("드래그 가능한 컴팩트 창")}</div>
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
                <div className="text-[13px] font-semibold">{t("우측 하단 트레이")}</div>
                <div className="text-[11px] text-[#8C93A1]">{t("작업 표시줄 트레이 최소화")}</div>
              </div>
            </button>
          </div>

        </section>
      </div>
    </div>
  );
};
