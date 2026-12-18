import { ArrowLeft, Check, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { GameSettings } from '../../types/game';

interface SettingsScreenProps {
  settings: GameSettings;
  hasActiveGame: boolean;
  onToggleSound: () => void;
  onToggleVibration: () => void;
  onResetGame: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  settings,
  hasActiveGame,
  onToggleSound,
  onToggleVibration,
  onResetGame,
  onBack,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleConfirmReset = () => {
    onResetGame();
    setConfirmReset(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2000);
  };

  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl bg-white/85 border border-white text-slate-700 btn-gem-soft"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-extrabold text-slate-900">Settings</h1>
        </div>

        <section className="rounded-[28px] gem-panel border border-white/90 divide-y divide-slate-200/70 overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-blue-600" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <p className="text-base font-bold text-slate-900">Sound</p>
                <p className="text-xs text-slate-500">Party chimes and button audio</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={onToggleSound}
              className={`min-h-[44px] min-w-[78px] rounded-xl px-4 text-sm font-extrabold ${
                settings.soundEnabled
                  ? 'bg-emerald-500 text-white btn-gem'
                  : 'bg-slate-200 text-slate-600 btn-gem-soft'
              }`}
            >
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3">
              <Smartphone
                className={`w-5 h-5 ${
                  settings.vibrationEnabled ? 'text-purple-600' : 'text-slate-400'
                }`}
              />
              <div>
                <p className="text-base font-bold text-slate-900">Vibration</p>
                <p className="text-xs text-slate-500">Haptic pulses on supported phones</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.vibrationEnabled}
              onClick={onToggleVibration}
              className={`min-h-[44px] min-w-[78px] rounded-xl px-4 text-sm font-extrabold ${
                settings.vibrationEnabled
                  ? 'bg-emerald-500 text-white btn-gem'
                  : 'bg-slate-200 text-slate-600 btn-gem-soft'
              }`}
            >
              {settings.vibrationEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="px-5 py-5">
            <p className="text-base font-bold text-slate-900">Reset Game</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {hasActiveGame
                ? 'Clear current lives, turns, and saved progress'
                : 'No active game saved right now'}
            </p>

            {resetDone ? (
              <div className="mt-4 min-h-[48px] rounded-xl bg-emerald-50 border border-emerald-200 px-4 flex items-center justify-center gap-2 text-sm font-bold text-emerald-700">
                <Check className="w-4 h-4" />
                <span>Game Reset</span>
              </div>
            ) : !confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-4 w-full min-h-[48px] rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-sm hover:bg-rose-100 btn-gem-soft flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Game</span>
              </button>
            ) : (
              <div className="mt-4 space-y-2.5">
                <p className="text-sm font-semibold text-slate-700">
                  Reset all saved progress and start fresh?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="flex-1 min-h-[44px] rounded-xl bg-red-500 text-white font-bold text-sm btn-gem"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[44px] rounded-xl bg-slate-100 text-slate-700 font-bold text-sm btn-gem-soft"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={onBack}
            className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-base btn-gem"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
}
