import { GameUIViewProps } from '../types';
import { AmbientBackground } from './AmbientBackground';
import { CaptainScreen } from './CaptainScreen';
import { FinalScoreScreen } from './FinalScoreScreen';
import { HomeScreen } from './HomeScreen';
import { HowToPlayScreen } from './HowToPlayScreen';
import { PlayerCountScreen } from './PlayerCountScreen';
import { PlayerNamesScreen } from './PlayerNamesScreen';
import { RoundStartScreen } from './RoundStartScreen';
import { ScoreboardModal } from './ScoreboardModal';
import { SettingsScreen } from './SettingsScreen';
import { TopBar } from './TopBar';

/**
 * UI_VERSION_1 — Preserved Stable UI
 */
export function GameViewV1({
  game,
  settings,
  activePlayers,
  activePlayer,
  captainPlayer,
  isInActivePlayScreen,
  shouldWinNow,
  ambientColorHex,
  isScoreboardOpen,
  onOpenScoreboard,
  onCloseScoreboard,
  onStartSetup,
  onResumeGame,
  onSelectPlayerCount,
  onContinueToNames,
  onChangePlayerName,
  onStartGame,
  onBeginRoundTurns,
  onSelectCategory,
  onFinishLottery,
  onChangeLanguage,
  onJudgeTurn,
  onAdvanceTurn,
  onPlayAgain,
  onExitToHomeFromGame,
  onGoHome,
  onNavigateScreen,
  onToggleSound,
  onToggleVibration,
  onResetAllGameData,
  onFinishGameEarly,
  onBackToHub,
}: GameUIViewProps) {
  return (
    <div className="relative min-h-dvh flex flex-col text-slate-900">
      <AmbientBackground accentHex={ambientColorHex} />

      {isInActivePlayScreen && (
        <TopBar
          currentRound={game.currentRound}
          captain={game.screen === 'ROUND_START' ? null : captainPlayer}
          onOpenOptions={onOpenScoreboard}
          onExitToHome={onExitToHomeFromGame}
        />
      )}

      {game.screen === 'HOME' && (
        <HomeScreen
          hasSavedGame={game.hasActiveGame && game.players.length > 0}
          savedRound={game.currentRound}
          savedActiveCount={activePlayers.length}
          savedPlayersCount={game.players.length}
          onPlayNew={onStartSetup}
          onResumeGame={onResumeGame}
          onHowToPlay={() => onNavigateScreen('HOW_TO_PLAY')}
          onSettings={() => onNavigateScreen('SETTINGS')}
          onBackToHub={onBackToHub}
        />
      )}

      {game.screen === 'HOW_TO_PLAY' && <HowToPlayScreen onBack={onGoHome} />}

      {game.screen === 'SETTINGS' && (
        <SettingsScreen
          settings={settings}
          hasActiveGame={game.hasActiveGame}
          onToggleSound={onToggleSound}
          onToggleVibration={onToggleVibration}
          onResetGame={onResetAllGameData}
          onBack={onGoHome}
        />
      )}

      {game.screen === 'PLAYER_COUNT' && (
        <PlayerCountScreen
          selectedCount={game.playerCount}
          onSelectCount={onSelectPlayerCount}
          onContinue={onContinueToNames}
          onBack={onGoHome}
        />
      )}

      {game.screen === 'PLAYER_NAMES' && (
        <PlayerNamesScreen
          players={game.players}
          onChangeName={onChangePlayerName}
          onStartGame={onStartGame}
          onBack={() => onNavigateScreen('PLAYER_COUNT')}
        />
      )}

      {game.screen === 'ROUND_START' && (
        <RoundStartScreen
          currentRound={game.currentRound}
          captain={captainPlayer}
          players={game.players}
          onContinue={onBeginRoundTurns}
        />
      )}

      {game.screen === 'CAPTAIN_TURN' && activePlayer && (
        <CaptainScreen
          captain={captainPlayer}
          activePlayer={activePlayer}
          currentRound={game.currentRound}
          turnStage={game.turnStage}
          selectedCategory={game.selectedCategory}
          currentQuestion={game.currentQuestion}
          lastOutcome={game.lastTurnOutcome}
          clueLanguage={settings.clueLanguage}
          soundEnabled={settings.soundEnabled}
          willEndGame={shouldWinNow}
          paused={isScoreboardOpen}
          onSelectCategory={onSelectCategory}
          onFinishLottery={onFinishLottery}
          onChangeLanguage={onChangeLanguage}
          onJudgeTurn={onJudgeTurn}
          onAdvanceTurn={onAdvanceTurn}
        />
      )}

      {game.screen === 'FINAL_SCORE' && (
        <FinalScoreScreen
          players={game.players}
          currentRound={game.currentRound}
          onPlayAgain={onPlayAgain}
          onHome={onGoHome}
        />
      )}

      <ScoreboardModal
        isOpen={isScoreboardOpen}
        players={game.players}
        captainId={game.captainId}
        activePlayerId={activePlayer?.id}
        currentRound={game.currentRound}
        onClose={onCloseScoreboard}
        onFinishGameEarly={onFinishGameEarly}
      />
    </div>
  );
}
