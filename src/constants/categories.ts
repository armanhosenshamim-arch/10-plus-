import { CategoryId } from '../types/game';

export interface CategoryDefinition {
  id: CategoryId;
  name: string;
  emoji: string;
  subtitle: string;
  accentHex: string;
  lipHex: string;
  tintBg: string;
  borderHex: string;
  textHex: string;
}

/**
 * Strictly the five allowed categories.
 * Do not add extra categories.
 */
export const GAME_CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: 'places',
    name: 'Places',
    emoji: '🌍',
    subtitle: 'Countries, cities & landmarks',
    accentHex: '#3B82F6',
    lipHex: '#1D4ED8',
    tintBg: '#EFF6FF',
    borderHex: '#93C5FD',
    textHex: '#1E40AF',
  },
  {
    id: 'animals',
    name: 'Animals',
    emoji: '🐯',
    subtitle: 'Wild, sea & jungle creatures',
    accentHex: '#22C55E',
    lipHex: '#15803D',
    tintBg: '#F0FDF4',
    borderHex: '#86EFAC',
    textHex: '#166534',
  },
  {
    id: 'food',
    name: 'Food',
    emoji: '🍔',
    subtitle: 'Dishes, fruits & sweet treats',
    accentHex: '#F97316',
    lipHex: '#C2410C',
    tintBg: '#FFF7ED',
    borderHex: '#FDBA74',
    textHex: '#9A3412',
  },
  {
    id: 'objects',
    name: 'Objects',
    emoji: '📱',
    subtitle: 'Everyday gadgets & items',
    accentHex: '#A855F7',
    lipHex: '#7E22CE',
    tintBg: '#FAF5FF',
    borderHex: '#D8B4FE',
    textHex: '#6B21A8',
  },
  {
    id: 'people',
    name: 'People',
    emoji: '👤',
    subtitle: 'Professions & famous figures',
    accentHex: '#EC4899',
    lipHex: '#BE185D',
    tintBg: '#FDF2F8',
    borderHex: '#F9A8D4',
    textHex: '#9D174D',
  },
] as const;

export function getCategoryById(id: CategoryId | null): CategoryDefinition | undefined {
  if (!id) return undefined;
  return GAME_CATEGORIES.find((cat) => cat.id === id);
}
