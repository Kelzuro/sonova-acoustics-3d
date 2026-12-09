export interface FinishOption {
  id: string;
  name: string;
  code: string;
  swatch: string;
  bodyColor: string;
  baffleColor: string;
  accentColor: string;
  roughness: number;
  metalness: number;
  priceDelta: number;
}

export interface HotspotInfo {
  id: string;
  index: string;
  label: string;
  metric: string;
  description: string;
  position: [number, number, number];
  cameraAngle: { yaw: number; pitch: number; distance: number };
}

export interface RoomPreset {
  id: string;
  name: string;
  dimensions: string;
  reverbRt60: string;
  absorption: number;
  wallsColor: string;
  description: string;
}

export interface SpecCard {
  id: string;
  tag: string;
  value: string;
  unit: string;
  title: string;
  detail: string;
}

export const FINISHES: FinishOption[] = [
  {
    id: 'chalk',
    name: 'Ceramic Chalk',
    code: 'MAT-01',
    swatch: '#EAE6DD',
    bodyColor: '#EAE6DD',
    baffleColor: '#1B1D22',
    accentColor: '#1A4BFF',
    roughness: 0.42,
    metalness: 0.08,
    priceDelta: 0,
  },
  {
    id: 'cobalt',
    name: 'Anodized Cobalt',
    code: 'ANO-02',
    swatch: '#1A4BFF',
    bodyColor: '#1D46D8',
    baffleColor: '#0E121B',
    accentColor: '#FF4D28',
    roughness: 0.28,
    metalness: 0.72,
    priceDelta: 240,
  },
  {
    id: 'titanium',
    name: 'Raw Titanium',
    code: 'CNC-03',
    swatch: '#9FA4AD',
    bodyColor: '#9EA3AC',
    baffleColor: '#17191E',
    accentColor: '#1A4BFF',
    roughness: 0.24,
    metalness: 0.88,
    priceDelta: 380,
  },
  {
    id: 'terracotta',
    name: 'Kiln Terracotta',
    code: 'CLY-04',
    swatch: '#C95D3A',
    bodyColor: '#C55A38',
    baffleColor: '#1A1817',
    accentColor: '#F3F1EC',
    roughness: 0.52,
    metalness: 0.1,
    priceDelta: 190,
  },
];

export const HOTSPOTS: HotspotInfo[] = [
  {
    id: 'tweeter',
    index: '01',
    label: 'Beryllium Dome Tweeter',
    metric: '42 kHz Extension',
    description:
      'CNC-machined hyperbolic waveguide paired with a 28mm pure beryllium diaphragm for razor-sharp phase coherence.',
    position: [0, 0.82, 0.62],
    cameraAngle: { yaw: 0.35, pitch: 0.22, distance: 4.1 },
  },
  {
    id: 'woofer',
    index: '02',
    label: 'Carbon Woven Sub-Driver',
    metric: '24 Hz – 180 Hz',
    description:
      'Long-throw 7-inch carbon composite cone with dual neodymium rings and 22mm peak-to-peak linear excursion.',
    position: [0, -0.24, 0.68],
    cameraAngle: { yaw: -0.32, pitch: -0.05, distance: 4.0 },
  },
  {
    id: 'dial',
    index: '03',
    label: 'Haptic Optical Encoder',
    metric: '0.1 dB Stepping',
    description:
      'Weighted solid-aluminum top dial with magnetic detents and a 64-LED radial attenuation ring.',
    position: [0, 1.48, 0.05],
    cameraAngle: { yaw: 0.55, pitch: 0.62, distance: 4.2 },
  },
  {
    id: 'heatsink',
    index: '04',
    label: 'Class-D Monoblock Core',
    metric: '650W RMS Bi-Amp',
    description:
      'Zero-fan extruded rear fin array cooling a 32-bit / 768kHz FPGA crossover and dual GaN amplifier stages.',
    position: [0, 0.15, -0.62],
    cameraAngle: { yaw: 2.55, pitch: 0.18, distance: 4.4 },
  },
];

export const ROOM_PRESETS: RoomPreset[] = [
  {
    id: 'loft',
    name: 'Architectural Loft',
    dimensions: '9.4m × 6.2m',
    reverbRt60: '0.52s',
    absorption: 0.35,
    wallsColor: '#1A4BFF',
    description: 'High concrete ceilings with automatic boundary bass compensation.',
  },
  {
    id: 'studio',
    name: 'Mastering Room',
    dimensions: '5.8m × 4.6m',
    reverbRt60: '0.24s',
    absorption: 0.78,
    wallsColor: '#121316',
    description: 'Near-anechoic acoustic treatment tuned for flat studio reference.',
  },
  {
    id: 'gallery',
    name: 'Gallery Atrium',
    dimensions: '14.0m × 8.5m',
    reverbRt60: '0.74s',
    absorption: 0.22,
    wallsColor: '#FF4D28',
    description: 'Wide 140° dispersion beam-forming for expansive architectural halls.',
  },
  {
    id: 'study',
    name: 'Compact Study',
    dimensions: '4.1m × 3.4m',
    reverbRt60: '0.31s',
    absorption: 0.6,
    wallsColor: '#0F766E',
    description: 'Tight near-field phase lock with zero low-end corner boom.',
  },
];

export const SPEC_CARDS: SpecCard[] = [
  {
    id: 'spl',
    tag: 'ACOUSTIC OUTPUT',
    value: '114',
    unit: 'dB SPL',
    title: 'Zero-Compression Headroom',
    detail: 'Sustained peak output at 1 meter with <0.02% total harmonic distortion.',
  },
  {
    id: 'bandwidth',
    tag: 'FREQUENCY RANGE',
    value: '24–42k',
    unit: 'Hz ±1.2dB',
    title: 'Full-Spectrum Linearity',
    detail: 'Laser-calibrated anechoic response curve stored inside each unit EEPROM.',
  },
  {
    id: 'dsp',
    tag: 'SIGNAL PATH',
    value: '768',
    unit: 'kHz / 32-bit',
    title: 'FPGA Time-Alignment',
    detail: 'Sub-microsecond FIR phase alignment between beryllium tweeter and carbon sub.',
  },
];

export const EDITIONS = [
  { id: 'mono', label: 'Single Monolith', count: 1, price: 2490, watts: 650, weightKg: 14.2 },
  { id: 'stereo', label: 'Reference Stereo Pair', count: 2, price: 4690, watts: 1300, weightKg: 28.4 },
  { id: 'quad', label: 'Spatial Quad Array', count: 4, price: 8950, watts: 2600, weightKg: 56.8 },
];

export const STANDS = [
  { id: 'plinth', label: 'Machined Floor Plinth', price: 0, weightKg: 2.8 },
  { id: 'desk', label: 'Elastomer Desk Puck', price: 140, weightKg: 1.1 },
  { id: 'wall', label: 'Cantilever Wall Bracket', price: 290, weightKg: 3.4 },
];

export const DAC_MODULES = [
  { id: 'core', label: 'Core Wi-Fi / AirPlay / Optical', price: 0 },
  { id: 'studio', label: 'Studio Balanced XLR + Dante', price: 420 },
  { id: 'vinyl', label: 'Discrete MC/MM Phono Stage', price: 560 },
];

export const PRESS_QUOTES = [
  'WALLPAPER* — "A MASTERPIECE OF SWISS ACOUSTIC ARCHITECTURE"',
  'DEZEEN — "SCULPTURAL PRECISION MEETS STUDIO-GRADE PHYSICS"',
  'WHAT HI-FI? — "EFFORTLESS 24HZ AUTHORITY WITHOUT A SUBWOOFER"',
  'MONOCLE — "THE NEW BENCHMARK FOR ARCHITECTURAL SOUND"',
];
