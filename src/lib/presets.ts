export const PRESETS: Record<string, string[]> = {
  'Team standup': [
    'Alex Morgan',
    'Riley Chen',
    'Jordan Patel',
    'Sam Rivera',
    'Taylor Brooks',
    'Casey Nguyen',
    'Avery Johnson',
    'Quinn Davies',
    'Morgan Lee',
    'Skylar Thomas',
    'Reese Anderson',
  ],
  Classroom: [
    'Avery', 'Brooke', 'Cleo', 'Dev', 'Eden', 'Finn',
    'Gigi', 'Harvey', 'Indie', 'Jaz', 'Koa', 'Luna',
    'Mads', 'Nico', 'Oli', 'Poppy',
  ],
  Giveaway: [
    '@bird.dev', '@mae', '@tom_w', '@harlow', '@quinn.85',
    '@ros', '@sam.k', '@ty', '@val',
  ],
};

export const PALETTES = {
  Orange: { accent: '#E04B00', hover: '#AD3A00', bright: '#FF5500', soft: '#FFF4EE', tint: '#FFD7C2' },
  Emerald: { accent: '#0F6D1F', hover: '#0A5418', bright: '#00A31B', soft: '#EDF9F3', tint: '#BFE0C8' },
  Night: { accent: '#3C3C6D', hover: '#232354', bright: '#5B688C', soft: '#ECF4FF', tint: '#C8C8E5' },
  Ruby: { accent: '#A71D1D', hover: '#7A0F0F', bright: '#DD0000', soft: '#FFECEC', tint: '#F5BFBF' },
} as const;

export type PaletteName = keyof typeof PALETTES;

export function applyPalette(name: PaletteName) {
  const p = PALETTES[name] ?? PALETTES.Orange;
  const root = document.documentElement;
  root.style.setProperty('--brand', p.accent);
  root.style.setProperty('--brand-hover', p.hover);
  root.style.setProperty('--brand-bright', p.bright);
  root.style.setProperty('--brand-soft', p.soft);
  root.style.setProperty('--brand-tint', p.tint);
}
