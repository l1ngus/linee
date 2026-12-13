export type FontFamilyName =
  | 'Montserrat'
  | 'Oswald'
  | 'Russo One'
  | 'Rubik'
  | 'JetBrains Mono';

export interface FontOption {
  id: FontFamilyName;
  label: string;
  weight: number;
  sample: string;
}

export interface ColorSwatch {
  hex: string;
  label: string;
}

export const MIN_SPEED = 1;
export const MAX_SPEED = 250;

export interface MarqueePreset {
  id: string;
  text: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: number;
  speed: number;
}

export const BUNDLED_FONTS: FontOption[] = [
  {
    id: 'Russo One',
    label: 'Russo One',
    weight: 400,
    sample: 'АБВ 123',
  },
  {
    id: 'Montserrat',
    label: 'Montserrat',
    weight: 900,
    sample: 'АБВ 123',
  },
  {
    id: 'Oswald',
    label: 'Oswald',
    weight: 700,
    sample: 'АБВ 123',
  },
  {
    id: 'Rubik',
    label: 'Rubik',
    weight: 800,
    sample: 'АБВ 123',
  },
  {
    id: 'JetBrains Mono',
    label: 'JetBrains Mono',
    weight: 800,
    sample: 'АБВ 123',
  },
];

export function getFontOption(fontFamily: string): FontOption {
  return (
    BUNDLED_FONTS.find((f) => f.id === fontFamily) ?? BUNDLED_FONTS[0]
  );
}

export const BACKGROUND_SWATCHES: ColorSwatch[] = [
  { hex: '#000000', label: 'Чёрный' },
  { hex: '#0B1630', label: 'Тёмно-синий' },
  { hex: '#7F1D1D', label: 'Бордовый' },
  { hex: '#064E3B', label: 'Изумрудный' },
  { hex: '#D97706', label: 'Янтарный' },
  { hex: '#FAFAFA', label: 'Белый' },
];

export const TEXT_SWATCHES: ColorSwatch[] = [
  { hex: '#FAFAFA', label: 'Белый' },
  { hex: '#FDE047', label: 'Жёлтый' },
  { hex: '#F59E0B', label: 'Янтарный' },
  { hex: '#34D399', label: 'Мятный' },
  { hex: '#FB7185', label: 'Коралловый' },
  { hex: '#09090B', label: 'Чёрный' },
];
