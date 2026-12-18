export type GameMode = 'local' | 'online';
export type HubGameId = 'party-guess' | 'life-partner';

export interface HubGameDefinition {
  id: HubGameId;
  mode: GameMode;
  numberLabel: string;
  emoji: string;
  title: string;
  subtitle: string;
  summary: string;
  accentHex: string;
  gradientClass: string;
  playLabel: string;
}

/**
 * Single-APK Modular Game Registry.
 * Add more local or online games here later without changing the main Game Mode screen.
 */
export const GAME_HUB_GAMES: HubGameDefinition[] = [
  {
    id: 'party-guess',
    mode: 'local',
    numberLabel: 'LOCAL GAME · OFFLINE',
    emoji: '🎯',
    title: 'Party Guess / Elimination',
    subtitle: '1–10 Players · Offline · 5 Categories',
    summary:
      'One phone, one Captain per round. Read clues out loud, track 10 lives each, and crown the last player standing.',
    accentHex: '#2563EB',
    gradientClass: 'from-blue-600 to-indigo-600',
    playLabel: 'LOCAL GAME',
  },
  {
    id: 'life-partner',
    mode: 'online',
    numberLabel: 'ONLINE GAME · JUST FOR FUN',
    emoji: '❤️',
    title: 'Life Partner Choose',
    subtitle: 'Real Photo Pool · Fictional Game Profile',
    summary:
      'Pick Player 1 or Player 2, choose Male or Female, and reveal a random real portrait with a unique fictional profile and locked secret.',
    accentHex: '#EC4899',
    gradientClass: 'from-rose-500 to-pink-600',
    playLabel: 'ONLINE GAME',
  },
];

export function getGamesByMode(mode: GameMode): HubGameDefinition[] {
  return GAME_HUB_GAMES.filter((g) => g.mode === mode);
}
