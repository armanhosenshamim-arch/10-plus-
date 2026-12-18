import { ArrowLeft } from 'lucide-react';
import { PLAYER_COLORS } from '../../constants/players';

interface HowToPlayScreenV2Props {
  onBack: () => void;
}

const RULES = [
  'Select 1–10 players. Everyone starts with ❤️ 10 lives.',
  'Each round, one player is randomly chosen as Captain.',
  'The Captain holds the phone and runs the round.',
  'Pick a category and spin the secret item lottery.',
  'Captain reads the clues aloud (বাংলা or English).',
  'Players answer out loud — no typing on the phone.',
  '✓ CORRECT keeps lives. ✕ WRONG removes 1 life.',
  'At ❤️ 0, a player is out. Last player standing wins!',
];

export function HowToPlayScreenV2({ onBack }: HowToPlayScreenV2Props) {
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
          <h1 className="text-2xl font-extrabold text-white">How to Play</h1>
        </div>

        <section className="rounded-[30px] v2-stage-panel border border-white/95 divide-y divide-slate-200/70 overflow-hidden">
          {RULES.map((rule, index) => {
            const color = PLAYER_COLORS[index % PLAYER_COLORS.length];
            return (
              <div key={rule} className="flex items-center gap-4 px-5 py-3.5">
                <span
                  className="w-6 h-6 rotate-45 rounded-md flex items-center justify-center shrink-0 shadow-xs"
                  style={{ backgroundColor: color.hex }}
                >
                  <span
                    className="-rotate-45 text-xs font-extrabold tabular-nums"
                    style={{ color: color.textOnAccent }}
                  >
                    {index + 1}
                  </span>
                </span>
                <p className="text-sm sm:text-base font-medium text-slate-800">
                  {rule}
                </p>
              </div>
            );
          })}
        </section>

        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={onBack}
            className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white font-extrabold text-base v2-btn-3d"
          >
            Got It
          </button>
        </div>
      </div>
    </main>
  );
}
