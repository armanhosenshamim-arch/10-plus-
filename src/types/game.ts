export type ScreenId =
  | 'HOME'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'PLAYER_COUNT'
  | 'PLAYER_NAMES'
  | 'ROUND_START'
  | 'CAPTAIN_TURN'
  | 'FINAL_SCORE';

export type CategoryId = 'places' | 'animals' | 'food' | 'objects' | 'people';

export type ClueLanguage = 'bn' | 'en';

export interface PlayerColorTheme {
  id: string;
  label: string;
  hex: string;
  lipHex: string;
  tintBg: string;
  border: string;
  glow: string;
  textOnAccent: string;
  textOnTint: string;
}

export interface Player {
  id: string;
  index: number;
  name: string;
  color: PlayerColorTheme;
  lives: number;
  eliminated: boolean;
  eliminatedRound?: number;
}

export interface QuestionItem {
  id: string;
  category: CategoryId;
  badge: string;
  secretAnswer: string;
  clues: {
    bn: string[];
    en: string[];
  };
}

export interface TurnOutcome {
  playerId: string;
  category: CategoryId;
  questionId: string;
  secretAnswer: string;
  badge: string;
  isCorrect: boolean;
  previousLives: number;
  newLives: number;
  wasEliminated: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  clueLanguage: ClueLanguage;
}

export type CaptainTurnStage = 'CATEGORY' | 'LOTTERY' | 'CLUES' | 'RESULT';

export interface GameState {
  screen: ScreenId;
  playerCount: number;
  players: Player[];
  currentRound: number;
  currentTurnIndex: number;
  captainId: string | null;
  turnStage: CaptainTurnStage;
  selectedCategory: CategoryId | null;
  currentQuestion: QuestionItem | null;
  usedQuestionIds: string[];
  lastTurnOutcome: TurnOutcome | null;
  hasActiveGame: boolean;
  resumeScreen?: ScreenId | null;
}
