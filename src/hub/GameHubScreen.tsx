import { ArrowRight, Download, Gamepad2, Globe, Shield, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { PLAYER_COLORS } from '../constants/players';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AmbientBackground } from '../ui/v1/AmbientBackground';
import { loadGameState } from '../utils/storage';
import { GameMode, HubGameDefinition, getGamesByMode } from './gameRegistry';

interface GameHubScreenProps {
  enteringGame: HubGameDefinition | null;
  onSelectMode: (mode: GameMode) => void;
}

export function GameHubScreen({ enteringGame, onSelectMode }: GameHubScreenProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const savedPartyGame = loadGameState();
  const hasSavedPartyMatch =
    savedPartyGame.hasActiveGame && savedPartyGame.players.length > 0;

  const localGames = getGamesByMode('local');
  const onlineGames = getGamesByMode('online');
  const primaryLocal = localGames[0];
  const primaryOnline = onlineGames[0];

  return (
    <div className="relative min-h-dvh flex flex-col text-slate-900">
      <AmbientBackground accentHex={enteringGame?.accentHex ?? '#3B82F6'} />

      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 py-8 sm:py-12 animate-panel-enter">
        <div className="mx-auto w-full max-w-4xl">
          {/* Main Entrance Header */}
          <div className="text-center max-w-xl mx-auto">
            <div className="mb-5 flex items-center justify-center gap-2" aria-hidden="true">
              {PLAYER_COLORS.map((c) => (
                <span
                  key={c.id}
                  className="w-2.5 h-2.5 rotate-45 rounded-[2px] shadow-xs"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="mx-auto mb-4 w-16 h-16 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-950 text-white flex items-center justify-center shadow-lg">
              <Gamepad2 className="w-8 h-8" />
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 text-balance">
              Choose Game Mode
            </h1>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-600">
              Select Local Offline Play or Online Party Mode
            </p>
          </div>

          {/* Exactly TWO Large Visually Distinct Game Mode Cards */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* 1. LOCAL GAME */}
            <button
              type="button"
              disabled={Boolean(enteringGame)}
              onClick={() => onSelectMode('local')}
              className="group text-left rounded-[32px] gem-panel border-2 border-blue-200/90 p-6 sm:p-7 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
              style={{
                boxShadow:
                  'inset 0 1.5px 0 rgba(255,255,255,0.95), 0 22px 46px -14px rgba(37, 99, 235, 0.22)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-700">
                    <WifiOff className="w-4 h-4" />
                    <span>Offline Mode</span>
                  </span>
                  <span className="text-3xl" aria-hidden="true">
                    {primaryLocal?.emoji ?? '🎯'}
                  </span>
                </div>

                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                  LOCAL GAME
                </h2>
                <p className="mt-1.5 text-sm font-bold text-blue-700">
                  {localGames.length === 1
                    ? primaryLocal.title
                    : `${localGames.length} Offline Party Games`}
                </p>

                <div className="my-4 h-px bg-slate-200/80" />

                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
                  {primaryLocal?.summary}
                </p>

                {hasSavedPartyMatch && (
                  <p className="mt-3 text-xs font-extrabold text-emerald-700 tabular-nums">
                    Saved match ready · Round {savedPartyGame.currentRound}
                  </p>
                )}
              </div>

              <div className="mt-6 w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-base btn-gem flex items-center justify-center gap-2">
                <span>Play Local Game</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* 2. ONLINE GAME */}
            <button
              type="button"
              disabled={Boolean(enteringGame)}
              onClick={() => onSelectMode('online')}
              className="group text-left rounded-[32px] gem-panel border-2 border-rose-200/90 p-6 sm:p-7 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500/30"
              style={{
                boxShadow:
                  'inset 0 1.5px 0 rgba(255,255,255,0.95), 0 22px 46px -14px rgba(236, 72, 153, 0.22)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-rose-600">
                    <Globe className="w-4 h-4" />
                    <span>Online Mode</span>
                  </span>
                  <span className="text-3xl" aria-hidden="true">
                    {primaryOnline?.emoji ?? '❤️'}
                  </span>
                </div>

                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                  ONLINE GAME
                </h2>
                <p className="mt-1.5 text-sm font-bold text-rose-600">
                  {onlineGames.length === 1
                    ? primaryOnline.title
                    : `${onlineGames.length} Online Party Games`}
                </p>

                <div className="my-4 h-px bg-slate-200/80" />

                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
                  {primaryOnline?.summary}
                </p>

                <p className="mt-3 text-xs font-semibold text-slate-500">
                  Entertainment only · Curated real photo pool
                </p>
              </div>

              <div className="mt-6 w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-base btn-gem flex items-center justify-center gap-2">
                <span>Play Online Game</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          </div>

          {/* Optional Offline App Install & Discreet Admin Panel Link */}
          <div className="mt-7 flex flex-col items-center gap-2.5">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => install()}
                className="min-h-[46px] rounded-2xl bg-white/80 border border-white px-5 py-2.5 text-sm font-bold text-slate-700 btn-gem-soft inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Install Offline App</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
              >
                Install on iPhone / iPad
              </button>
            )}

            <a
              href="/admin"
              className="min-h-[40px] rounded-xl bg-white/70 border border-slate-200/80 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Admin Panel</span>
            </a>
          </div>
        </div>
      </main>

      {/* Short Smooth Entrance Overlay when launching a mode */}
      {enteringGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 backdrop-blur-xs p-6 animate-panel-enter"
          aria-live="polite"
        >
          <div className="w-full max-w-xs rounded-[28px] gem-panel border border-white p-6 text-center animate-gem-shine">
            <p className="text-4xl mb-2" aria-hidden="true">
              {enteringGame.emoji}
            </p>
            <p
              className="text-xs font-extrabold uppercase tracking-widest"
              style={{ color: enteringGame.accentHex }}
            >
              {enteringGame.mode === 'local' ? 'LOCAL GAME' : 'ONLINE GAME'}
            </p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">
              {enteringGame.title}
            </p>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm rounded-3xl gem-panel p-6 border border-white text-left">
            <h2 className="text-lg font-bold text-slate-900">Install Offline App</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-blue-600 text-white font-bold text-sm btn-gem"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
