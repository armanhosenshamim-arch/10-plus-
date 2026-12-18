import { ArrowLeft, BookOpen, Crown, Download, Play, RotateCcw, Settings } from 'lucide-react';
import { useState } from 'react';
import { PLAYER_COLORS } from '../../constants/players';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface HomeScreenProps {
  hasSavedGame: boolean;
  savedRound: number;
  savedActiveCount: number;
  savedPlayersCount: number;
  onPlayNew: () => void;
  onResumeGame: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onBackToHub?: () => void;
}

export function HomeScreen({
  hasSavedGame,
  savedRound,
  savedActiveCount,
  savedPlayersCount,
  onPlayNew,
  onResumeGame,
  onHowToPlay,
  onSettings,
  onBackToHub,
}: HomeScreenProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-8 animate-panel-enter">
      {onBackToHub && (
        <div className="w-full max-w-md mb-4 flex justify-start">
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-white/80 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Game Hub</span>
          </button>
        </div>
      )}
      <div className="w-full max-w-md flex flex-col items-center text-center">
        {/* Subtle 10-color diamond gem strip */}
        <div className="mb-6 flex items-center gap-2" aria-hidden="true">
          {PLAYER_COLORS.map((c) => (
            <span
              key={c.id}
              className="w-2.5 h-2.5 rotate-45 rounded-[2px] shadow-xs"
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        {/* Gem Crown Emblem */}
        <div className="relative mb-5 flex items-center justify-center w-22 h-22">
          <div
            aria-hidden="true"
            className="absolute inset-1 rotate-45 rounded-3xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg"
            style={{ boxShadow: '0 14px 30px -8px rgba(79, 70, 229, 0.45)' }}
          />
          <Crown className="relative w-10 h-10 text-white drop-shadow-sm" />
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 text-balance">
          Pass &amp; Guess
        </h1>
        <p className="mt-2.5 text-base font-medium text-slate-600 max-w-xs">
          1–10 players · Captain holds the phone · Bengali &amp; English clues
        </p>

        <div className="mt-8 w-full space-y-3.5">
          {hasSavedGame && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onResumeGame}
                className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3.5 text-lg font-extrabold text-white btn-gem flex items-center justify-center gap-2.5"
              >
                <RotateCcw className="w-5 h-5" />
                <span>RESUME GAME</span>
              </button>
              <p className="text-xs font-semibold text-slate-500 tabular-nums">
                Round {savedRound} · {savedActiveCount} of {savedPlayersCount} active
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onPlayNew}
            className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3.5 text-xl font-extrabold btn-gem flex items-center justify-center gap-2.5"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>PLAY</span>
          </button>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onHowToPlay}
              className="min-h-[52px] rounded-2xl bg-white/85 backdrop-blur-md border border-white px-4 py-3 text-sm sm:text-base font-bold text-slate-800 btn-gem-soft flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-cyan-600 shrink-0" />
              <span>HOW TO PLAY</span>
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="min-h-[52px] rounded-2xl bg-white/85 backdrop-blur-md border border-white px-4 py-3 text-sm sm:text-base font-bold text-slate-800 btn-gem-soft flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4 text-purple-600 shrink-0" />
              <span>SETTINGS</span>
            </button>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => install()}
              className="w-full min-h-[48px] rounded-2xl bg-white/75 border border-white px-5 py-2.5 text-sm font-bold text-slate-700 btn-gem-soft flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>Install Offline App</span>
            </button>
          )}

          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Install on iPhone / iPad
            </button>
          )}
        </div>

        <p className="mt-8 text-xs font-medium text-slate-500">
          Offline Party Game · 10 Lives Each
        </p>
      </div>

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
    </main>
  );
}
