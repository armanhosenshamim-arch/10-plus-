import { Crown, Smartphone } from 'lucide-react';
import { Player } from '../../types/game';
import { getActivePlayers } from '../../utils/gameLogic';

interface RoundStartScreenProps {
  currentRound: number;
  captain: Player | null;
  players: Player[];
  onContinue: () => void;
}

export function RoundStartScreen({
  currentRound,
  captain,
  players,
  onContinue,
}: RoundStartScreenProps) {
  const activeCount = getActivePlayers(players).length;

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 animate-panel-enter">
      <section className="w-full max-w-lg rounded-[32px] gem-panel border border-white/95 p-6 sm:p-8 text-center">
        <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400 tabular-nums">
          Round {currentRound} · {activeCount} Active{' '}
          {activeCount === 1 ? 'Player' : 'Players'}
        </p>

        <div className="relative mx-auto my-6 w-20 h-20 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-1 rotate-45 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg"
            style={{ boxShadow: '0 14px 28px -8px rgba(245, 158, 11, 0.45)' }}
          />
          <Crown className="relative w-9 h-9 text-white" />
        </div>

        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
          Captain Selected
        </p>

        <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          {captain ? `${captain.name} is the Captain` : 'Captain Selected'}
        </h1>

        <p className="mt-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-600">
          <Smartphone className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {captain
              ? `Hand the phone to ${captain.name} for this round`
              : 'Captain holds the phone'}
          </span>
        </p>

        <div className="mt-8">
          <button
            type="button"
            onClick={onContinue}
            className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-lg btn-gem"
          >
            Start Round {currentRound}
          </button>
        </div>
      </section>
    </main>
  );
}
