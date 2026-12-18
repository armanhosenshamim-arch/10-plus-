import { BookOpen, Crown, Download, Play, RotateCcw, Settings } from 'lucide-react';
import { useState } from 'react';
import { PLAYER_COLORS } from '../../constants/players';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface HomeScreenV2Props {
  hasSavedGame: boolean;
  savedRound: number;
  savedActiveCount: number;
  savedPlayersCount: number;
  onPlayNew: () => void;
  onResumeGame: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
}

export function HomeScreenV2({
  hasSavedGame,
  savedRound,
  savedActiveCount,
  savedPlayersCount,
  onPlayNew,
  onResumeGame,
  onHowToPlay,
  onSettings,
}: HomeScreenV2Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-8 animate-panel-enter">
      <div className="w-full max-w-md flex flex-col items-center text-center">
        {/* Faceted 10-color gem ribbon */}
        <div className="mb-6 flex items-center gap-2" aria-hidden="true">
          {PLAYER_COLORS.map((c) => (
            <span
              key={c.id}
              className="w-2.5 h-2.5 rotate-45 rounded-[2px]"
              style={{
                backgroundColor: c.hex,
                boxShadow: `0 0 10px ${c.glow}`,
              }}
            />
          ))}
        </div>

        {/* Floating Luminous Diamond Crown Emblem */}
        <div className="relative mb-6 flex items-center justify-center w-24 h-24">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-cyan-400/25 blur-xl"
          />
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rotate-45 rounded-3xl bg-gradient-to-br from-amber-300 via-orange-400 to-pink-500 shadow-xl"
            style={{
              boxShadow:
                'inset 0 2px 0 rgba(255,255,255,0.6), 0 16px 32px -8px rgba(249, 115, 22, 0.55)',
            }}
          />
          <Crown className="relative w-11 h-11 text-white drop-shadow-md" />
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white text-balance drop-shadow-sm">
          Pass &amp; Guess
        </h1>
        <p className="mt-2.5 text-base font-medium text-indigo-100/85 max-w-xs">
          1–10 players · Captain controls · Bengali &amp; English clues
        </p>

        <div className="mt-8 w-full space-y-3.5">
          {hasSavedGame && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onResumeGame}
                className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 px-6 py-3.5 text-lg font-extrabold text-white v2-btn-3d flex items-center justify-center gap-2.5"
              >
                <RotateCcw className="w-5 h-5" />
                <span>RESUME GAME</span>
              </button>
              <p className="text-xs font-semibold text-indigo-200/80 tabular-nums">
                Round {savedRound} · {savedActiveCount} of {savedPlayersCount} active
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onPlayNew}
            className="w-full min-h-[62px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white px-6 py-3.5 text-xl font-extrabold v2-btn-3d flex items-center justify-center gap-2.5"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>PLAY</span>
          </button>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onHowToPlay}
              className="min-h-[52px] rounded-2xl v2-glass-bar px-4 py-3 text-sm sm:text-base font-bold text-white hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>HOW TO PLAY</span>
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="min-h-[52px] rounded-2xl v2-glass-bar px-4 py-3 text-sm sm:text-base font-bold text-white hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4 text-pink-300 shrink-0" />
              <span>SETTINGS</span>
            </button>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => install()}
              className="w-full min-h-[48px] rounded-2xl v2-glass-bar px-5 py-2.5 text-sm font-bold text-white/95 hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-cyan-300" />
              <span>Install Offline App</span>
            </button>
          )}

          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-indigo-200 hover:text-white transition-colors"
            >
              Install on iPhone / iPad
            </button>
          )}
        </div>

        <p className="mt-8 text-xs font-medium text-indigo-200/70">
          Offline Party Game · 10 Lives Each
        </p>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl v2-stage-panel p-6 border border-white text-left">
            <h2 className="text-lg font-bold text-slate-900">Install Offline App</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm v2-btn-3d"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
