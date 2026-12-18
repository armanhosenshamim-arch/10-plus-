import { GameSettings, GameState, Player, ScreenId } from '../types/game';

const GAME_STATE_KEY = 'pass_and_guess_state_v4';
const SETTINGS_KEY = 'pass_and_guess_settings_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  vibrationEnabled: true,
  clueLanguage: 'bn',
};

export const INITIAL_GAME_STATE: GameState = {
  screen: 'HOME',
  playerCount: 4,
  players: [],
  currentRound: 1,
  currentTurnIndex: 0,
  captainId: null,
  turnStage: 'CATEGORY',
  selectedCategory: null,
  currentQuestion: null,
  usedQuestionIds: [],
  lastTurnOutcome: null,
  hasActiveGame: false,
  resumeScreen: null,
};

const VALID_SCREENS: ScreenId[] = [
  'HOME',
  'HOW_TO_PLAY',
  'SETTINGS',
  'PLAYER_COUNT',
  'PLAYER_NAMES',
  'ROUND_START',
  'CAPTAIN_TURN',
  'FINAL_SCORE',
];

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      vibrationEnabled: typeof parsed.vibrationEnabled === 'boolean' ? parsed.vibrationEnabled : true,
      clueLanguage: parsed.clueLanguage === 'en' ? 'en' : 'bn',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (!raw) return INITIAL_GAME_STATE;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed.screen !== 'string') return INITIAL_GAME_STATE;

    const screen = VALID_SCREENS.includes(parsed.screen as ScreenId)
      ? (parsed.screen as ScreenId)
      : 'HOME';

    const validPlayers = Array.isArray(parsed.players)
      ? parsed.players.map((p) => {
          const player = p as Partial<Player>;
          const lives = typeof player.lives === 'number' ? player.lives : 10;
          return {
            ...player,
            lives,
            eliminated: typeof player.eliminated === 'boolean' ? player.eliminated : lives <= 0,
          } as Player;
        })
      : [];

    const turnStage =
      parsed.turnStage === 'LOTTERY' ||
      parsed.turnStage === 'CLUES' ||
      parsed.turnStage === 'RESULT'
        ? parsed.turnStage
        : 'CATEGORY';

    return {
      ...INITIAL_GAME_STATE,
      ...parsed,
      screen,
      turnStage,
      players: validPlayers,
      usedQuestionIds: Array.isArray(parsed.usedQuestionIds) ? parsed.usedQuestionIds : [],
    };
  } catch {
    return INITIAL_GAME_STATE;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGameState(): void {
  try {
    localStorage.removeItem(GAME_STATE_KEY);
  } catch {
    // Ignore storage errors
  }
}
