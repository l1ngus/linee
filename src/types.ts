import { DEFAULT_SPEED } from './utils/speed'

export const FONT_OPTIONS = [
  { id: 'montserrat', label: 'Монсеррат', family: 'Montserrat', weight: 800 },
  { id: 'oswald', label: 'Освальд', family: 'Oswald', weight: 700 },
  { id: 'russo-one', label: 'Руссо', family: 'Russo One', weight: 400 },
  { id: 'rubik', label: 'Рубик', family: 'Rubik', weight: 800 },
  { id: 'jetbrains-mono', label: 'ДжетБрейнс', family: 'JetBrains Mono', weight: 800 },
] as const

export type FontId = (typeof FONT_OPTIONS)[number]['id']

export type MarqueePreset = {
  id: string
  text: string
  backgroundColor: string
  textColor: string
  fontFamily: FontId
  fontSize: number
  speed: number
}

export type PresetDraft = Omit<MarqueePreset, 'id'> & { id?: string }

export const DEFAULT_DRAFT: PresetDraft = {
  text: '',
  backgroundColor: '#08090B',
  textColor: '#C8FF48',
  fontFamily: 'montserrat',
  fontSize: 68,
  speed: DEFAULT_SPEED,
}
