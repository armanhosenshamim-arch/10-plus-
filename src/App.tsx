import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LifePartnerGame } from './games/lifePartner/LifePartnerGame';
import { PartyGuessGame } from './games/partyGuess/PartyGuessGame';
import { GameHubScreen } from './hub/GameHubScreen';
import {
  GAME_HUB_GAMES,
  GameMode,
  HubGameDefinition,
  HubGameId,
  getGamesByMode,
} from './hub/gameRegistry';
import { AmbientBackground } from './ui/v1/AmbientBackground';
import { playTapSound, triggerHaptic } from './utils/sound';
import { loadSettings } from './utils/storage';

/**
 * Single-APK Game Mode Shell.
 * Opens directly on the two-option Game Mode Screen (LOCAL GAME / ONLINE GAME)
 * and routes cleanly between isolated game modules.
 */
export default function App() {
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [activeGameId, setActiveGameId] = useState<HubGameId | null>(null);
  const [enteringGameId, setEnteringGameId] = useState<HubGameId | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const launchGame = (gameId: HubGameId) => {
    if (enteringGameId) return;
    const settings = loadSettings();
    playTapSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 14);

    setEnteringGameId(gameId);
    timerRef.current = window.setTimeout(() => {
      setActiveGameId(gameId);
      setEnteringGameId(null);
    }, 340);
  };

  const handleSelectMode = (mode: GameMode) => {
    const gamesInMode = getGamesByMode(mode);
    if (gamesInMode.length === 1) {
      setSelectedMode(mode);
      launchGame(gamesInMode[0].id);
      return;
    }

    const settings = loadSettings();
    playTapSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 12);
    setSelectedMode(mode);
  };

  const handleBackToModes = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setEnteringGameId(null);
    setActiveGameId(null);
    setSelectedMode(null);
  };

  if (activeGameId === 'party-guess') {
    return <PartyGuessGame onBackToHub={handleBackToModes} />;
  }

  if (activeGameId === 'life-partner') {
    return (
      <LifePartnerGame
        onBackToHub={handleBackToModes}
        onSwitchToLocalGame={() => handleSelectMode('local')}
      />
    );
  }

  // Modular sub-list shown only when a mode contains 2+ games in the future
  if (selectedMode && !enteringGameId) {
    const modeGames: HubGameDefinition[] = getGamesByMode(selectedMode);
    if (modeGames.length > 1) {
      return (
        <div className="relative min-h-dvh flex flex-col text-slate-900">
          <AmbientBackground accentHex={selectedMode === 'local' ? '#2563EB' : '#EC4899'} />
          <main className="flex-1 flex flex-col justify-center px-4 py-8 animate-panel-enter">
            <div className="mx-auto w-full max-w-2xl space-y-5">
              <button
                type="button"
                onClick={handleBackToModes}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-white/85 border border-white px-4 text-sm font-bold text-slate-700 btn-gem-soft"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Game Modes</span>
              </button>

              <h1 className="text-3xl font-extrabold text-slate-900">
                {selectedMode === 'local' ? 'Local Games' : 'Online Games'}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {modeGames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => launchGame(game.id)}
                    className="text-left rounded-[28px] gem-panel border border-white/95 p-5 flex flex-col justify-between gap-4 btn-gem-soft"
                  >
                    <div>
                      <span className="text-2xl" aria-hidden="true">
                        {game.emoji}
                      </span>
                      <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                        {game.title}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-slate-600">{game.subtitle}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-blue-600">
                      <span>Play</span>
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </main>
        </div>
      );
    }
  }

  const enteringGame =
    enteringGameId ? GAME_HUB_GAMES.find((g) => g.id === enteringGameId) ?? null : null;

  return <GameHubScreen enteringGame={enteringGame} onSelectMode={handleSelectMode} />;
}
