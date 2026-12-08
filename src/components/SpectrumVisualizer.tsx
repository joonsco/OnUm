import { useI18n } from "../i18n";
import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/AudioEngine';

interface SpectrumVisualizerProps {
  isPlaying: boolean;
  height?: number;
  barCount?: number;
  className?: string;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  isPlaying,
  height = 56,
  barCount = 36,
  className = '',
}) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const peaksRef = useRef<number[]>(new Array(barCount).fill(0));
  const smoothedRef = useRef<number[]>(new Array(barCount).fill(0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const freqBuffer = new Uint8Array(64);

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const hasAudio = isPlaying && audioEngine.getFrequencyData(freqBuffer);
      const gap = 3 * dpr;
      const barWidth = Math.max(2 * dpr, (w - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const binIdx = Math.min(freqBuffer.length - 1, Math.floor((i / barCount) * 44));
        const raw = hasAudio ? freqBuffer[binIdx] / 255 : 0;
        const prev = smoothedRef.current[i] ?? 0;
        const next = raw > prev ? prev + (raw - prev) * 0.45 : prev * 0.86;
        smoothedRef.current[i] = next;

        if (next > (peaksRef.current[i] ?? 0)) {
          peaksRef.current[i] = next;
        } else {
          peaksRef.current[i] = Math.max(0, (peaksRef.current[i] ?? 0) - 0.012);
        }

        const x = i * (barWidth + gap);
        const barH = Math.max(2 * dpr, next * (h - 6 * dpr));
        const y = h - barH;

        // Dark charcoal base track
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(x, 0, barWidth, h);

        // Warm orange gradient bar
        const grad = ctx.createLinearGradient(0, h, 0, y);
        grad.addColorStop(0, 'rgba(234, 88, 12, 0.72)');
        grad.addColorStop(0.65, 'rgba(249, 115, 22, 0.92)');
        grad.addColorStop(1, '#FDBA74');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, barWidth, barH);

        // Peak hold cap
        const peakY = h - Math.max(2 * dpr, peaksRef.current[i] * (h - 6 * dpr)) - 2 * dpr;
        if (peaksRef.current[i] > 0.03) {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.9)';
          ctx.fillRect(x, Math.max(0, peakY), barWidth, 1.5 * dpr);
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [isPlaying, height, barCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className={`w-full block ${className}`}
      aria-label={t("실시간 주파수 스펙트럼")}
    />
  );
};
