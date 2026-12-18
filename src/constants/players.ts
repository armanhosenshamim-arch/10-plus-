import { Player, PlayerColorTheme } from '../types/game';

/**
 * Controlled 10-color Party Game Palette:
 * 1. Red, 2. Yellow, 3. Green, 4. Blue, 5. Purple,
 * 6. Orange, 7. Pink, 8. Cyan, 9. Lime, 10. Magenta
 */
export const PLAYER_COLORS: PlayerColorTheme[] = [
  {
    id: 'red',
    label: 'Red',
    hex: '#EF4444',
    lipHex: '#B91C1C',
    tintBg: '#FEF2F2',
    border: '#FCA5A5',
    glow: 'rgba(239, 68, 68, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#991B1B',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    hex: '#FACC15',
    lipHex: '#CA8A04',
    tintBg: '#FEFCE8',
    border: '#FDE047',
    glow: 'rgba(250, 204, 21, 0.30)',
    textOnAccent: '#0F172A',
    textOnTint: '#854D0E',
  },
  {
    id: 'green',
    label: 'Green',
    hex: '#22C55E',
    lipHex: '#15803D',
    tintBg: '#F0FDF4',
    border: '#86EFAC',
    glow: 'rgba(34, 197, 94, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#166534',
  },
  {
    id: 'blue',
    label: 'Blue',
    hex: '#3B82F6',
    lipHex: '#1D4ED8',
    tintBg: '#EFF6FF',
    border: '#93C5FD',
    glow: 'rgba(59, 130, 246, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#1E40AF',
  },
  {
    id: 'purple',
    label: 'Purple',
    hex: '#A855F7',
    lipHex: '#7E22CE',
    tintBg: '#FAF5FF',
    border: '#D8B4FE',
    glow: 'rgba(168, 85, 247, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#6B21A8',
  },
  {
    id: 'orange',
    label: 'Orange',
    hex: '#F97316',
    lipHex: '#C2410C',
    tintBg: '#FFF7ED',
    border: '#FDBA74',
    glow: 'rgba(249, 115, 22, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#9A3412',
  },
  {
    id: 'pink',
    label: 'Pink',
    hex: '#EC4899',
    lipHex: '#BE185D',
    tintBg: '#FDF2F8',
    border: '#F9A8D4',
    glow: 'rgba(236, 72, 153, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#9D174D',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    hex: '#06B6D4',
    lipHex: '#0E7490',
    tintBg: '#ECFEFF',
    border: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.25)',
    textOnAccent: '#0F172A',
    textOnTint: '#155E75',
  },
  {
    id: 'lime',
    label: 'Lime',
    hex: '#84CC16',
    lipHex: '#4D7C0F',
    tintBg: '#F7FEE7',
    border: '#BEF264',
    glow: 'rgba(132, 204, 22, 0.28)',
    textOnAccent: '#0F172A',
    textOnTint: '#3F6212',
  },
  {
    id: 'magenta',
    label: 'Magenta',
    hex: '#D946EF',
    lipHex: '#A21CAF',
    tintBg: '#FDF4FF',
    border: '#F0ABFC',
    glow: 'rgba(217, 70, 239, 0.25)',
    textOnAccent: '#FFFFFF',
    textOnTint: '#86198F',
  },
];

export function createInitialPlayers(count: number, existingNames: string[] = []): Player[] {
  const clamped = Math.max(1, Math.min(10, count));
  return Array.from({ length: clamped }, (_, i) => {
    const customName = existingNames[i]?.trim();
    return {
      id: `player-${i + 1}`,
      index: i + 1,
      name: customName && customName.length > 0 ? customName : `Player ${i + 1}`,
      color: PLAYER_COLORS[i],
      lives: 10,
      eliminated: false,
    };
  });
}
