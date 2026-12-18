import { GameUIViewProps } from '../types';
import { AmbientBackdropV2 } from './AmbientBackdropV2';
import { CaptainScreenV2 } from './CaptainScreenV2';
import { FinalScoreScreenV2 } from './FinalScoreScreenV2';
import { HomeScreenV2 } from './HomeScreenV2';
import { HowToPlayScreenV2 } from './HowToPlayScreenV2';
import { PlayerCountScreenV2 } from './PlayerCountScreenV2';
import { PlayerNamesScreenV2 } from './PlayerNamesScreenV2';
import { RoundStartScreenV2 } from './RoundStartScreenV2';
import { ScoreboardModalV2 } from './ScoreboardModalV2';
import { SettingsScreenV2 } from './SettingsScreenV2';
import { TopBarV2 } from './TopBarV2';

/**
 * UI_VERSION_2 — Rich Luminous Gem-Party Design (Current Default)
 */
export function GameViewV2({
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
}: GameUIViewProps) {
  return (
    <div className="relative min-h-dvh flex flex-col text-slate-900">
      <AmbientBackdropV2 accentHex={ambientColorHex} />

      {isInActivePlayScreen && (
        <TopBarV2
          currentRound={game.currentRound}
          captain={game.screen === 'ROUND_START' ? null : captainPlayer}
          onOpenOptions={onOpenScoreboard}
          onExitToHome={onExitToHomeFromGame}
        />
      )}

      {game.screen === 'HOME' && (
        <HomeScreenV2
          hasSavedGame={game.hasActiveGame && game.players.length > 0}
          savedRound={game.currentRound}
          savedActiveCount={activePlayers.length}
          savedPlayersCount={game.players.length}
          onPlayNew={onStartSetup}
          onResumeGame={onResumeGame}
          onHowToPlay={() => onNavigateScreen('HOW_TO_PLAY')}
          onSettings={() => onNavigateScreen('SETTINGS')}
        />
      )}

      {game.screen === 'HOW_TO_PLAY' && <HowToPlayScreenV2 onBack={onGoHome} />}

      {game.screen === 'SETTINGS' && (
        <SettingsScreenV2
          settings={settings}
          hasActiveGame={game.hasActiveGame}
          onToggleSound={onToggleSound}
          onToggleVibration={onToggleVibration}
          onResetGame={onResetAllGameData}
          onBack={onGoHome}
        />
      )}

      {game.screen === 'PLAYER_COUNT' && (
        <PlayerCountScreenV2
          selectedCount={game.playerCount}
          onSelectCount={onSelectPlayerCount}
          onContinue={onContinueToNames}
          onBack={onGoHome}
        />
      )}

      {game.screen === 'PLAYER_NAMES' && (
        <PlayerNamesScreenV2
          players={game.players}
          onChangeName={onChangePlayerName}
          onStartGame={onStartGame}
          onBack={() => onNavigateScreen('PLAYER_COUNT')}
        />
      )}

      {game.screen === 'ROUND_START' && (
        <RoundStartScreenV2
          currentRound={game.currentRound}
          captain={captainPlayer}
          players={game.players}
          onContinue={onBeginRoundTurns}
        />
      )}

      {game.screen === 'CAPTAIN_TURN' && activePlayer && (
        <CaptainScreenV2
          captain={captainPlayer}
          activePlayer={activePlayer}
          currentRound={game.currentRound}
          turnStage={game.turnStage}
          selectedCategory={game.selectedCategory}
          currentQuestion={game.currentQuestion}
          lastOutcome={game.lastTurnOutcome}
          clueLanguage={settings.clueLanguage}
          soundEnabled={settings.soundEnabled}
          vibrationEnabled={settings.vibrationEnabled}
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
        <FinalScoreScreenV2
          players={game.players}
          currentRound={game.currentRound}
          onPlayAgain={onPlayAgain}
          onHome={onGoHome}
        />
      )}

      <ScoreboardModalV2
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
