import { useCallback, useEffect, useState } from 'react';
import { createInitialPlayers } from '../../constants/players';
import { CategoryId, ClueLanguage, GameSettings, GameState, ScreenId } from '../../types/game';
import { GameUIViewProps } from '../../ui/types';
import { GameViewV1 } from '../../ui/v1/GameViewV1';
import { GameViewV2 } from '../../ui/v2/GameViewV2';
import { ACTIVE_UI_VERSION } from '../../ui/version';
import {
  LIFE_PENALTY_WRONG,
  STARTING_LIVES,
  getActivePlayers,
  getFirstActiveTurnIndex,
  getNextActiveTurnIndexInRound,
  getWinners,
  pickQuestionForCategory,
  pickRandomCaptain,
} from '../../utils/gameLogic';
import {
  playCaptainSound,
  playCorrectSound,
  playEliminatedSound,
  playRevealSound,
  playTapSound,
  playWinnerSound,
  playWrongSound,
  triggerHaptic,
} from '../../utils/sound';
import {
  INITIAL_GAME_STATE,
  clearGameState,
  loadGameState,
  loadSettings,
  saveGameState,
  saveSettings,
} from '../../utils/storage';

const ACTIVE_GAME_SCREENS: ScreenId[] = ['ROUND_START', 'CAPTAIN_TURN'];

interface PartyGuessGameProps {
  onBackToHub: () => void;
}

/**
 * Game 1 — Pass & Guess (Existing Party Guessing & Elimination Game).
 * Preserves all existing game logic, storage, and UI_VERSION_1 intact.
 */
export function PartyGuessGame({ onBackToHub }: PartyGuessGameProps) {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [game, setGame] = useState<GameState>(() => loadGameState());
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveGameState(game);
  }, [game]);

  const feedbackTap = () => {
    playTapSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 12);
  };

  const activePlayers = getActivePlayers(game.players);
  const activePlayer = game.players[game.currentTurnIndex] ?? null;
  const captainPlayer = game.players.find((p) => p.id === game.captainId) ?? null;
  const isInActivePlayScreen = ACTIVE_GAME_SCREENS.includes(game.screen);

  const shouldWinNow =
    (game.players.length > 1 && activePlayers.length <= 1) ||
    (game.players.length === 1 && activePlayers.length === 0);

  const ambientColorHex =
    game.screen === 'CAPTAIN_TURN' && activePlayer
      ? activePlayer.color.hex
      : game.screen === 'FINAL_SCORE'
      ? getWinners(game.players)[0]?.color.hex ?? '#3B82F6'
      : game.screen === 'ROUND_START'
      ? '#F59E0B'
      : '#3B82F6';

  const handleStartSetup = () => {
    feedbackTap();
    const count = game.playerCount || 4;
    setGame({
      ...INITIAL_GAME_STATE,
      screen: 'PLAYER_COUNT',
      playerCount: count,
      players: createInitialPlayers(count),
    });
  };

  const handleResumeGame = () => {
    feedbackTap();
    setGame((prev) => {
      const target =
        prev.resumeScreen && ACTIVE_GAME_SCREENS.includes(prev.resumeScreen)
          ? prev.resumeScreen
          : 'CAPTAIN_TURN';
      return {
        ...prev,
        screen: target,
        resumeScreen: null,
      };
    });
  };

  const handleSelectPlayerCount = (count: number) => {
    feedbackTap();
    setGame((prev) => {
      const existingNames = prev.players.map((p) =>
        p.name === `Player ${p.index}` ? '' : p.name
      );
      return {
        ...prev,
        playerCount: count,
        players: createInitialPlayers(count, existingNames),
      };
    });
  };

  const handleContinueToNames = () => {
    feedbackTap();
    setGame((prev) => ({
      ...prev,
      players:
        prev.players.length === prev.playerCount
          ? prev.players
          : createInitialPlayers(prev.playerCount),
      screen: 'PLAYER_NAMES',
    }));
  };

  const handleChangePlayerName = (index: number, name: string) => {
    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p, idx) => (idx === index ? { ...p, name } : p)),
    }));
  };

  const handleStartGame = () => {
    const finalizedPlayers = game.players.map((p) => ({
      ...p,
      name: p.name.trim() || `Player ${p.index}`,
      lives: STARTING_LIVES,
      eliminated: false,
      eliminatedRound: undefined,
    }));
    const captain = pickRandomCaptain(finalizedPlayers);

    playCaptainSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, [20, 30, 20]);

    setGame((prev) => ({
      ...prev,
      players: finalizedPlayers,
      currentRound: 1,
      currentTurnIndex: getFirstActiveTurnIndex(finalizedPlayers),
      captainId: captain?.id ?? null,
      turnStage: 'CATEGORY',
      selectedCategory: null,
      currentQuestion: null,
      usedQuestionIds: [],
      lastTurnOutcome: null,
      hasActiveGame: true,
      resumeScreen: null,
      screen: 'ROUND_START',
    }));
  };

  const handleBeginRoundTurns = () => {
    feedbackTap();
    setGame((prev) => ({
      ...prev,
      currentTurnIndex: getFirstActiveTurnIndex(prev.players),
      turnStage: 'CATEGORY',
      selectedCategory: null,
      currentQuestion: null,
      lastTurnOutcome: null,
      screen: 'CAPTAIN_TURN',
    }));
  };

  const handleSelectCategory = (category: CategoryId) => {
    playRevealSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 16);

    const question = pickQuestionForCategory(category, game.usedQuestionIds);
    setGame((prev) => ({
      ...prev,
      selectedCategory: category,
      currentQuestion: question,
      turnStage: 'LOTTERY',
      usedQuestionIds: prev.usedQuestionIds.includes(question.id)
        ? prev.usedQuestionIds
        : [...prev.usedQuestionIds, question.id],
    }));
  };

  const handleFinishLottery = useCallback(() => {
    setGame((prev) => {
      if (prev.turnStage !== 'LOTTERY') return prev;
      return {
        ...prev,
        turnStage: 'CLUES',
      };
    });
  }, []);

  const handleChangeLanguage = (lang: ClueLanguage) => {
    feedbackTap();
    setSettings((prev) => ({
      ...prev,
      clueLanguage: lang,
    }));
  };

  const handleJudgeTurn = (isCorrect: boolean) => {
    if (!activePlayer || !game.currentQuestion) return;

    const previousLives = activePlayer.lives;
    const newLives = isCorrect
      ? previousLives
      : Math.max(0, previousLives - LIFE_PENALTY_WRONG);
    const wasEliminated = !isCorrect && newLives === 0;

    if (isCorrect) {
      playCorrectSound(settings.soundEnabled);
      triggerHaptic(settings.vibrationEnabled, [25, 40, 25]);
    } else if (wasEliminated) {
      playEliminatedSound(settings.soundEnabled);
      triggerHaptic(settings.vibrationEnabled, [60, 40, 90]);
    } else {
      playWrongSound(settings.soundEnabled);
      triggerHaptic(settings.vibrationEnabled, 45);
    }

    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === activePlayer.id
          ? {
              ...p,
              lives: newLives,
              eliminated: newLives === 0,
              eliminatedRound: newLives === 0 ? prev.currentRound : p.eliminatedRound,
            }
          : p
      ),
      lastTurnOutcome: {
        playerId: activePlayer.id,
        category: prev.currentQuestion!.category,
        questionId: prev.currentQuestion!.id,
        secretAnswer: prev.currentQuestion!.secretAnswer,
        badge: prev.currentQuestion!.badge,
        isCorrect,
        previousLives,
        newLives,
        wasEliminated,
      },
      turnStage: 'RESULT',
    }));
  };

  const handleAdvanceTurn = useCallback(() => {
    setGame((prev) => {
      if (prev.screen !== 'CAPTAIN_TURN' || prev.turnStage !== 'RESULT') return prev;

      const remaining = getActivePlayers(prev.players);
      const gameEnded =
        (prev.players.length > 1 && remaining.length <= 1) ||
        (prev.players.length === 1 && remaining.length === 0);

      if (gameEnded) {
        playWinnerSound(settings.soundEnabled);
        triggerHaptic(settings.vibrationEnabled, [30, 40, 30, 40, 50]);
        return {
          ...prev,
          hasActiveGame: false,
          resumeScreen: null,
          screen: 'FINAL_SCORE',
        };
      }

      const nextInRound = getNextActiveTurnIndexInRound(
        prev.players,
        prev.currentTurnIndex
      );

      if (nextInRound !== -1) {
        playTapSound(settings.soundEnabled);
        triggerHaptic(settings.vibrationEnabled, 12);
        return {
          ...prev,
          currentTurnIndex: nextInRound,
          turnStage: 'CATEGORY',
          selectedCategory: null,
          currentQuestion: null,
          lastTurnOutcome: null,
          screen: 'CAPTAIN_TURN',
        };
      }

      const nextCaptain = pickRandomCaptain(prev.players, prev.captainId);
      playCaptainSound(settings.soundEnabled);
      triggerHaptic(settings.vibrationEnabled, [20, 30, 20]);

      return {
        ...prev,
        currentRound: prev.currentRound + 1,
        currentTurnIndex: getFirstActiveTurnIndex(prev.players),
        captainId: nextCaptain?.id ?? null,
        turnStage: 'CATEGORY',
        selectedCategory: null,
        currentQuestion: null,
        lastTurnOutcome: null,
        screen: 'ROUND_START',
      };
    });
  }, [settings.soundEnabled, settings.vibrationEnabled]);

  const handlePlayAgain = () => {
    const resetPlayers = game.players.map((p) => ({
      ...p,
      lives: STARTING_LIVES,
      eliminated: false,
      eliminatedRound: undefined,
    }));
    const captain = pickRandomCaptain(resetPlayers);
    playCaptainSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, [20, 30, 20]);

    setGame((prev) => ({
      ...prev,
      players: resetPlayers,
      currentRound: 1,
      currentTurnIndex: getFirstActiveTurnIndex(resetPlayers),
      captainId: captain?.id ?? null,
      turnStage: 'CATEGORY',
      selectedCategory: null,
      currentQuestion: null,
      usedQuestionIds: [],
      lastTurnOutcome: null,
      hasActiveGame: true,
      resumeScreen: null,
      screen: 'ROUND_START',
    }));
  };

  const handleExitToHomeFromGame = () => {
    feedbackTap();
    setIsScoreboardOpen(false);
    setGame((prev) => ({
      ...prev,
      resumeScreen: ACTIVE_GAME_SCREENS.includes(prev.screen)
        ? prev.screen
        : prev.resumeScreen,
      screen: 'HOME',
    }));
  };

  const handleGoHome = () => {
    feedbackTap();
    setGame((prev) => ({
      ...prev,
      screen: 'HOME',
    }));
  };

  const handleNavigateScreen = (
    screen: 'HOME' | 'HOW_TO_PLAY' | 'SETTINGS' | 'PLAYER_COUNT'
  ) => {
    feedbackTap();
    setGame((prev) => ({ ...prev, screen }));
  };

  const handleToggleSound = () => {
    const nextSound = !settings.soundEnabled;
    setSettings((prev) => ({ ...prev, soundEnabled: nextSound }));
    playTapSound(nextSound);
    triggerHaptic(settings.vibrationEnabled, 12);
  };

  const handleToggleVibration = () => {
    const nextVib = !settings.vibrationEnabled;
    setSettings((prev) => ({ ...prev, vibrationEnabled: nextVib }));
    playTapSound(settings.soundEnabled);
    triggerHaptic(nextVib, 20);
  };

  const handleFinishGameEarly = () => {
    setIsScoreboardOpen(false);
    playWinnerSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, [30, 40, 30, 40, 50]);
    setGame((prev) => ({
      ...prev,
      hasActiveGame: false,
      resumeScreen: null,
      screen: 'FINAL_SCORE',
    }));
  };

  const handleResetAllGameData = () => {
    feedbackTap();
    clearGameState();
    setGame(INITIAL_GAME_STATE);
  };

  const viewProps: GameUIViewProps = {
    game,
    settings,
    activePlayers,
    activePlayer,
    captainPlayer,
    isInActivePlayScreen,
    shouldWinNow,
    ambientColorHex,
    isScoreboardOpen,
    onOpenScoreboard: () => {
      feedbackTap();
      setIsScoreboardOpen(true);
    },
    onCloseScoreboard: () => setIsScoreboardOpen(false),
    onStartSetup: handleStartSetup,
    onResumeGame: handleResumeGame,
    onSelectPlayerCount: handleSelectPlayerCount,
    onContinueToNames: handleContinueToNames,
    onChangePlayerName: handleChangePlayerName,
    onStartGame: handleStartGame,
    onBeginRoundTurns: handleBeginRoundTurns,
    onSelectCategory: handleSelectCategory,
    onFinishLottery: handleFinishLottery,
    onChangeLanguage: handleChangeLanguage,
    onJudgeTurn: handleJudgeTurn,
    onAdvanceTurn: handleAdvanceTurn,
    onPlayAgain: handlePlayAgain,
    onExitToHomeFromGame: handleExitToHomeFromGame,
    onGoHome: handleGoHome,
    onNavigateScreen: handleNavigateScreen,
    onToggleSound: handleToggleSound,
    onToggleVibration: handleToggleVibration,
    onResetAllGameData: handleResetAllGameData,
    onFinishGameEarly: handleFinishGameEarly,
    onBackToHub: () => {
      feedbackTap();
      onBackToHub();
    },
  };

  return ACTIVE_UI_VERSION === 'UI_VERSION_1' ? (
    <GameViewV1 {...viewProps} />
  ) : (
    <GameViewV2 {...viewProps} />
  );
}
