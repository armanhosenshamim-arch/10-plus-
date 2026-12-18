import { ArrowLeft } from 'lucide-react';
import { PLAYER_COLORS } from '../../constants/players';

interface PlayerCountScreenV2Props {
  selectedCount: number;
  onSelectCount: (count: number) => void;
  onContinue: () => void;
  onBack: () => void;
}

const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function PlayerCountScreenV2({
  selectedCount,
  onSelectCount,
  onContinue,
  onBack,
}: PlayerCountScreenV2Props) {
  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl v2-glass-bar text-white hover:bg-white/20 transition-colors"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              How Many Players?
            </h1>
            <p className="text-sm font-medium text-indigo-100/80">
              Select 1 to 10 players
            </p>
          </div>
        </div>

        <section className="rounded-[30px] v2-stage-panel border border-white/95 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-5 gap-2.5 sm:gap-3">
            {COUNTS.map((num, idx) => {
              const isSelected = selectedCount === num;
              const color = PLAYER_COLORS[idx];
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectCount(num)}
                  className={`min-h-[58px] rounded-2xl text-xl font-extrabold tabular-nums ${
                    isSelected
                      ? 'v2-btn-3d'
                      : 'bg-white border border-slate-200 text-slate-800 btn-gem-soft'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: color.hex,
                          color: color.textOnAccent,
                          boxShadow: `0 6px 0 0 ${color.lipHex}, 0 12px 24px -6px ${color.glow}`,
                        }
                      : undefined
                  }
                  aria-pressed={isSelected}
                >
                  {num}
                </button>
              );
            })}
          </div>

          <div className="h-px bg-slate-200/70" />

          <div>
            <p className="text-sm font-bold text-slate-700 mb-3 tabular-nums">
              {selectedCount} {selectedCount === 1 ? 'Player' : 'Players'} · ❤️ 10 Lives Each
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2.5">
              {PLAYER_COLORS.slice(0, selectedCount).map((color, idx) => (
                <div key={color.id} className="inline-flex items-center gap-2">
                  <span
                    className="w-3 h-3 rotate-45 rounded-[2px] shrink-0"
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-slate-800">
                    P{idx + 1} · {color.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={onContinue}
            className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white font-extrabold text-lg v2-btn-3d"
          >
            Continue
          </button>
        </div>
      </div>
    </main>
  );
}
