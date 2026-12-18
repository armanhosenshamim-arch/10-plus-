import {
  CategoryId,
  ClueLanguage,
  GameSettings,
  GameState,
  Player,
} from '../types/game';

export interface GameUIViewProps {
  game: GameState;
  settings: GameSettings;
  activePlayers: Player[];
  activePlayer: Player | null;
  captainPlayer: Player | null;
  isInActivePlayScreen: boolean;
  shouldWinNow: boolean;
  ambientColorHex: string;
  isScoreboardOpen: boolean;
  onOpenScoreboard: () => void;
  onCloseScoreboard: () => void;
  onStartSetup: () => void;
  onResumeGame: () => void;
  onSelectPlayerCount: (count: number) => void;
  onContinueToNames: () => void;
  onChangePlayerName: (index: number, name: string) => void;
  onStartGame: () => void;
  onBeginRoundTurns: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onFinishLottery: () => void;
  onChangeLanguage: (lang: ClueLanguage) => void;
  onJudgeTurn: (isCorrect: boolean) => void;
  onAdvanceTurn: () => void;
  onPlayAgain: () => void;
  onExitToHomeFromGame: () => void;
  onGoHome: () => void;
  onNavigateScreen: (screen: 'HOME' | 'HOW_TO_PLAY' | 'SETTINGS' | 'PLAYER_COUNT') => void;
  onToggleSound: () => void;
  onToggleVibration: () => void;
  onResetAllGameData: () => void;
  onFinishGameEarly: () => void;
  onBackToHub?: () => void;
}
