import {
  StudioAspectRatio,
  StudioBlendMode,
  StudioBrandkitId,
} from '../types';

export type BrandkitSurfaceStyle =
  | 'chamfer'
  | 'editorial-hairline'
  | 'broadcast-bar'
  | 'arena-brutalist';

export type BrandkitTextureKind =
  | 'scanlines'
  | 'film-grain-grid'
  | 'broadcast-dots'
  | 'halftone-grunge';

export interface BrandkitPalette {
  canvas: string;
  canvasSecondary: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  primary: string;
  secondary: string;
  tertiary: string;
  ink: string;
  mutedInk: string;
  onPrimaryInk: string;
  onSecondaryInk: string;
  rank1Bg: string;
  rank1Text: string;
  rank2Bg: string;
  rank2Text: string;
  rank3Bg: string;
  rank3Text: string;
  trackBg: string;
  fallbackGradient: string;
}

export interface BrandkitDefinition {
  id: StudioBrandkitId;
  name: string;
  subtitle: string;
  surfaceStyle: BrandkitSurfaceStyle;
  textureKind: BrandkitTextureKind;
  defaultBlendMode: StudioBlendMode;
  defaultScrimOpacity: number;
  defaultTextureIntensity: number;
  defaultBlendIntensity: number;
  defaultSaturation: number;
  defaultTone: number;
  displayFontClass: string;
  bodyFontClass: string;
  monoFontClass: string;
  titleTracking: string;
  palette: BrandkitPalette;
}

export interface AspectRatioSpec {
  id: StudioAspectRatio;
  label: string;
  useCase: string;
  width: number;
  height: number;
  isPortrait: boolean;
  isSquare: boolean;
}

export const ASPECT_RATIO_SPECS: Record<StudioAspectRatio, AspectRatioSpec> = {
  '16:9': {
    id: '16:9',
    label: '16:9',
    useCase: 'Broadcast / YT',
    width: 1920,
    height: 1080,
    isPortrait: false,
    isSquare: false,
  },
  '4:5': {
    id: '4:5',
    label: '4:5',
    useCase: 'IG / X Feed',
    width: 1080,
    height: 1350,
    isPortrait: true,
    isSquare: false,
  },
  '1:1': {
    id: '1:1',
    label: '1:1',
    useCase: 'Discord Post',
    width: 1080,
    height: 1080,
    isPortrait: false,
    isSquare: true,
  },
  '9:16': {
    id: '9:16',
    label: '9:16',
    useCase: 'Stories / Reels',
    width: 1080,
    height: 1920,
    isPortrait: true,
    isSquare: false,
  },
};

export const ASPECT_RATIO_LIST: AspectRatioSpec[] = [
  ASPECT_RATIO_SPECS['16:9'],
  ASPECT_RATIO_SPECS['4:5'],
  ASPECT_RATIO_SPECS['1:1'],
  ASPECT_RATIO_SPECS['9:16'],
];

const encodeSvg = (svg: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;

export const TEXTURE_PATTERNS: Record<
  BrandkitTextureKind,
  { backgroundImage: string; backgroundSize: string; label: string }
> = {
  scanlines: {
    label: 'Print Screen + Diagonal Speed Grid',
    backgroundImage: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
        <path d="M0 4h64M0 12h64M0 20h64M0 28h64M0 36h64M0 44h64M0 52h64M0 60h64" stroke="#0D0D0D" stroke-opacity="0.08" stroke-width="1"/>
        <path d="M0 0v64M64 0v64M0 0h64" stroke="#0D0D0D" stroke-opacity="0.12" stroke-width="0.8" fill="none"/>
        <path d="M29 32h6M32 29v6" stroke="#FF2E00" stroke-opacity="0.32" stroke-width="1.2"/>
      </svg>
    `),
    backgroundSize: '64px 64px',
  },
  'film-grain-grid': {
    label: 'Warm Paper Grain + Editorial Grid',
    backgroundImage: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140">
        <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/></filter>
        <rect width="140" height="140" filter="url(#n)" opacity="0.18"/>
        <path d="M0 0h140M0 0v140" stroke="#141413" stroke-opacity="0.11" stroke-width="0.8" fill="none"/>
        <circle cx="0" cy="0" r="1.5" fill="#D91E2A" fill-opacity="0.28"/>
      </svg>
    `),
    backgroundSize: '140px 140px',
  },
  'broadcast-dots': {
    label: 'Daylight Sport Matrix',
    backgroundImage: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <circle cx="2" cy="2" r="1.1" fill="#0047FF" fill-opacity="0.18"/>
        <circle cx="14" cy="14" r="0.9" fill="#FF8A00" fill-opacity="0.22"/>
        <path d="M0 24L24 0" stroke="#0047FF" stroke-opacity="0.06" stroke-width="0.75"/>
      </svg>
    `),
    backgroundSize: '24px 24px',
  },
  'halftone-grunge': {
    label: 'Poster Halftone + Paper Texture',
    backgroundImage: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" stitchTiles="stitch"/></filter>
        <rect width="96" height="96" filter="url(#g)" opacity="0.18"/>
        <circle cx="12" cy="12" r="2" fill="#E61624" fill-opacity="0.24"/>
        <circle cx="36" cy="12" r="1.4" fill="#111111" fill-opacity="0.16"/>
        <circle cx="60" cy="12" r="2" fill="#E61624" fill-opacity="0.20"/>
        <circle cx="24" cy="36" r="1.6" fill="#111111" fill-opacity="0.14"/>
        <circle cx="72" cy="60" r="2.2" fill="#E61624" fill-opacity="0.22"/>
      </svg>
    `),
    backgroundSize: '96px 96px',
  },
};

export const BRANDKITS: Record<StudioBrandkitId, BrandkitDefinition> = {
  'neo-tokyo': {
    id: 'neo-tokyo',
    name: 'Chroma 01 · Solar',
    subtitle: 'Yellow Field · Vermilion & Emerald',
    surfaceStyle: 'chamfer',
    textureKind: 'scanlines',
    defaultBlendMode: 'multiply',
    defaultScrimOpacity: 88,
    defaultTextureIntensity: 38,
    defaultBlendIntensity: 52,
    defaultSaturation: 108,
    defaultTone: 100,
    displayFontClass: 'font-condensed',
    bodyFontClass: 'font-sans',
    monoFontClass: 'font-mono',
    titleTracking: 'tracking-tight',
    palette: {
      canvas: '#FFDE00',
      canvasSecondary: '#FFF49C',
      surface: '#FFFFFF',
      surfaceAlt: '#FFF8CC',
      surfaceElevated: '#111111',
      border: '#0D0D0D',
      borderStrong: '#FF2E00',
      primary: '#FF2E00',
      secondary: '#00B86B',
      tertiary: '#0066FF',
      ink: '#0D0D0D',
      mutedInk: '#403D2E',
      onPrimaryInk: '#FFFFFF',
      onSecondaryInk: '#FFFFFF',
      rank1Bg: '#FF2E00',
      rank1Text: '#FFFFFF',
      rank2Bg: '#0D0D0D',
      rank2Text: '#FFDE00',
      rank3Bg: '#00B86B',
      rank3Text: '#FFFFFF',
      trackBg: 'rgba(13, 13, 13, 0.14)',
      fallbackGradient:
        'linear-gradient(135deg, #FFDE00 0%, #FFE94D 52%, #FFF394 100%)',
    },
  },
  invitational: {
    id: 'invitational',
    name: 'Chroma 02 · Chalk',
    subtitle: 'Warm Ivory · Crimson & Ochre',
    surfaceStyle: 'chamfer',
    textureKind: 'film-grain-grid',
    defaultBlendMode: 'multiply',
    defaultScrimOpacity: 86,
    defaultTextureIntensity: 42,
    defaultBlendIntensity: 44,
    defaultSaturation: 104,
    defaultTone: 100,
    displayFontClass: 'font-condensed',
    bodyFontClass: 'font-sans',
    monoFontClass: 'font-mono',
    titleTracking: 'tracking-tight',
    palette: {
      canvas: '#F6F1E6',
      canvasSecondary: '#EAE0CD',
      surface: '#FFFDF8',
      surfaceAlt: '#EFE8D8',
      surfaceElevated: '#181715',
      border: '#141413',
      borderStrong: '#D91E2A',
      primary: '#D91E2A',
      secondary: '#E59A1A',
      tertiary: '#0F766E',
      ink: '#141413',
      mutedInk: '#5B564D',
      onPrimaryInk: '#FFFFFF',
      onSecondaryInk: '#141413',
      rank1Bg: '#D91E2A',
      rank1Text: '#FFFFFF',
      rank2Bg: '#E59A1A',
      rank2Text: '#141413',
      rank3Bg: '#141413',
      rank3Text: '#F6F1E6',
      trackBg: 'rgba(20, 20, 19, 0.12)',
      fallbackGradient:
        'linear-gradient(145deg, #F8F4EA 0%, #EFE7D6 60%, #E7DCC6 100%)',
    },
  },
  'national-broadcast': {
    id: 'national-broadcast',
    name: 'Chroma 03 · Azure',
    subtitle: 'Daylight Ice · Cobalt & Tangerine',
    surfaceStyle: 'chamfer',
    textureKind: 'broadcast-dots',
    defaultBlendMode: 'multiply',
    defaultScrimOpacity: 88,
    defaultTextureIntensity: 36,
    defaultBlendIntensity: 48,
    defaultSaturation: 110,
    defaultTone: 100,
    displayFontClass: 'font-condensed',
    bodyFontClass: 'font-sans',
    monoFontClass: 'font-mono',
    titleTracking: 'tracking-tight',
    palette: {
      canvas: '#F3F7FD',
      canvasSecondary: '#DCE7FA',
      surface: '#FFFFFF',
      surfaceAlt: '#E7EFFC',
      surfaceElevated: '#071636',
      border: '#09142B',
      borderStrong: '#0047FF',
      primary: '#0047FF',
      secondary: '#FF7A00',
      tertiary: '#00A3C4',
      ink: '#09142B',
      mutedInk: '#44587A',
      onPrimaryInk: '#FFFFFF',
      onSecondaryInk: '#FFFFFF',
      rank1Bg: '#FF7A00',
      rank1Text: '#FFFFFF',
      rank2Bg: '#0047FF',
      rank2Text: '#FFFFFF',
      rank3Bg: '#00A3C4',
      rank3Text: '#FFFFFF',
      trackBg: 'rgba(9, 20, 43, 0.12)',
      fallbackGradient:
        'linear-gradient(155deg, #F7FAFF 0%, #E8F0FC 58%, #DCE7FA 100%)',
    },
  },
  'arena-crimson': {
    id: 'arena-crimson',
    name: 'Chroma 04 · Signal',
    subtitle: 'Stark White · Crimson & Amber',
    surfaceStyle: 'chamfer',
    textureKind: 'halftone-grunge',
    defaultBlendMode: 'multiply',
    defaultScrimOpacity: 90,
    defaultTextureIntensity: 42,
    defaultBlendIntensity: 48,
    defaultSaturation: 112,
    defaultTone: 100,
    displayFontClass: 'font-condensed',
    bodyFontClass: 'font-sans',
    monoFontClass: 'font-mono',
    titleTracking: 'tracking-tight',
    palette: {
      canvas: '#FFFFFF',
      canvasSecondary: '#F1F1EE',
      surface: '#FFFFFF',
      surfaceAlt: '#F4F4F1',
      surfaceElevated: '#111111',
      border: '#111111',
      borderStrong: '#E61624',
      primary: '#E61624',
      secondary: '#FFB800',
      tertiary: '#111111',
      ink: '#111111',
      mutedInk: '#525252',
      onPrimaryInk: '#FFFFFF',
      onSecondaryInk: '#111111',
      rank1Bg: '#E61624',
      rank1Text: '#FFFFFF',
      rank2Bg: '#111111',
      rank2Text: '#FFFFFF',
      rank3Bg: '#FFB800',
      rank3Text: '#111111',
      trackBg: 'rgba(17, 17, 17, 0.14)',
      fallbackGradient:
        'linear-gradient(145deg, #FFFFFF 0%, #F5F5F2 65%, #EBEBE6 100%)',
    },
  },
};

export const BRANDKIT_LIST: BrandkitDefinition[] = [
  BRANDKITS['neo-tokyo'],
  BRANDKITS.invitational,
  BRANDKITS['national-broadcast'],
  BRANDKITS['arena-crimson'],
];

export const getSurfaceClipPath = (
  style: BrandkitSurfaceStyle,
  size: 'sm' | 'md' | 'lg' = 'md'
): string | undefined => {
  if (style === 'chamfer') {
    const px = size === 'sm' ? 10 : size === 'lg' ? 22 : 14;
    return `polygon(0 0, calc(100% - ${px}px) 0, 100% ${px}px, 100% 100%, ${px}px 100%, 0 calc(100% - ${px}px))`;
  }
  if (style === 'broadcast-bar') {
    const px = size === 'sm' ? 6 : size === 'lg' ? 14 : 10;
    return `polygon(${px}px 0, 100% 0, calc(100% - ${px}px) 100%, 0 100%)`;
  }
  return undefined;
};

export const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return `rgba(230, 22, 36, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(230, 22, 36, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const getContrastInk = (hex: string): string => {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0D0D0D' : '#FFFFFF';
};

export const getBlendLightingGradient = (
  kitId: StudioBrandkitId,
  accentHex: string,
  secondaryHex: string
): string => {
  switch (kitId) {
    case 'neo-tokyo':
      return `radial-gradient(ellipse 68% 58% at 10% 12%, ${hexToRgba(accentHex, 0.22)} 0%, transparent 62%), radial-gradient(ellipse 64% 56% at 92% 88%, ${hexToRgba(secondaryHex, 0.24)} 0%, transparent 64%)`;
    case 'invitational':
      return `radial-gradient(ellipse 80% 44% at 50% 0%, ${hexToRgba(secondaryHex, 0.26)} 0%, transparent 68%), radial-gradient(ellipse 50% 40% at 12% 100%, ${hexToRgba(accentHex, 0.14)} 0%, transparent 65%)`;
    case 'national-broadcast':
      return `linear-gradient(125deg, ${hexToRgba(accentHex, 0.18)} 0%, transparent 42%, transparent 64%, ${hexToRgba(secondaryHex, 0.20)} 100%)`;
    case 'arena-crimson':
      return `linear-gradient(138deg, transparent 22%, ${hexToRgba(accentHex, 0.18)} 48%, transparent 72%)`;
  }
};
