import {
  EqPreset,
  HiResSettings,
} from '../types/music';

export const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_FREQ_LABELS = [
  '31Hz',
  '62Hz',
  '125Hz',
  '250Hz',
  '500Hz',
  '1kHz',
  '2kHz',
  '4kHz',
  '8kHz',
  '16kHz',
] as const;

export const DEFAULT_EQ_PRESETS: EqPreset[] = [
  {
    id: 'flat',
    name: '플랫 (원음 기준)',
    description: '모든 주파수 대역을 0.0 dB로 유지하는 스튜디오 원음 설정',
    preamp: 0,
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bassBoost: 0,
    trebleClarity: 0,
  },
  {
    id: 'studio-ref',
    name: '스튜디오 레퍼런스',
    description: '중역대 해상도를 정밀하게 다듬고 초저역과 에어감을 균형 있게 보정',
    preamp: -0.5,
    bands: [1.5, 1.0, 0.5, -0.5, 0, 0.5, 1.5, 2.0, 2.5, 2.0],
    bassBoost: 15,
    trebleClarity: 25,
  },
  {
    id: 'deep-bass',
    name: '딥 베이스',
    description: '31Hz~125Hz 서브 베이스의 펀치감과 타격감을 강화한 저음 중심 튜닝',
    preamp: -2.0,
    bands: [6.0, 5.5, 4.0, 2.0, 0, -0.5, 0.5, 1.5, 2.0, 1.5],
    bassBoost: 65,
    trebleClarity: 15,
  },
  {
    id: 'vocal-clarity',
    name: '보컬 클라리티',
    description: '1kHz~4kHz 대역의 선명도를 높여 보컬과 어쿠스틱 뉘앙스를 전면에 배치',
    preamp: -1.0,
    bands: [-1.5, -1.0, 0, 1.5, 2.5, 3.5, 4.0, 3.0, 2.0, 1.0],
    bassBoost: 10,
    trebleClarity: 40,
  },
  {
    id: 'acoustic-warmth',
    name: '어쿠스틱 웜스',
    description: '따뜻한 중저역 바디감과 자연스러운 현악기 배음을 살린 감상용 세팅',
    preamp: -0.5,
    bands: [2.0, 2.5, 3.0, 2.0, 1.0, 0.5, 1.0, 2.0, 1.5, 1.0],
    bassBoost: 30,
    trebleClarity: 20,
  },
  {
    id: 'electronic-v',
    name: '일렉트로닉 펀치',
    description: '단단한 저역과 크리스피한 고역이 대비되는 V자형 모던 튜닝',
    preamp: -2.0,
    bands: [5.0, 4.5, 2.5, -1.0, -2.0, -1.0, 1.5, 3.5, 5.0, 4.5],
    bassBoost: 50,
    trebleClarity: 55,
  },
  {
    id: 'late-night',
    name: '심야 저음량 밸런스',
    description: '작은 볼륨에서도 저음과 고음이 묻히지 않도록 보정하는 라우드니스 튜닝',
    preamp: 0,
    bands: [3.5, 3.0, 1.5, 0, -1.0, 0, 1.5, 2.5, 3.0, 2.0],
    bassBoost: 35,
    trebleClarity: 30,
  },
];

export const DEFAULT_HIRES_SETTINGS: HiResSettings = {
  driverMode: 'wasapi',
  targetSampleRate: '96.0 kHz',
  bitDepth: '24-bit',
  replayGain: 'album',
  dithering: 'tpdf',
  crossfadeSeconds: 2,
  stereoWidth: 35,
  stereoExpandEnabled: true,
  autoScrollLyrics: true,
  showSpectrum: true,
};
