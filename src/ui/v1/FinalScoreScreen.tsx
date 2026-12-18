import { Crown, Heart, Home, RotateCcw } from 'lucide-react';
import { Player } from '../../types/game';
import { getSortedStandings, getWinners } from '../../utils/gameLogic';

interface FinalScoreScreenProps {
  players: Player[];
  currentRound: number;
  onPlayAgain: () => void;
  onHome: () => void;
}

export function FinalScoreScreen({
  players,
  currentRound,
  onPlayAgain,
  onHome,
}: FinalScoreScreenProps) {
  const winners = getWinners(players);
  const isTie = winners.length > 1;
  const primaryWinner = winners[0];
  const allEliminated = players.every((p) => p.eliminated || p.lives <= 0);
  const standings = getSortedStandings(players);

  return (
    <main className="min-h-dvh flex flex-col justify-center px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg space-y-5">
        {/* Main Gem Winner Panel */}
        <section
          className="relative overflow-hidden rounded-[32px] gem-panel border-2 p-6 sm:p-8 text-center"
          style={{
            borderColor: primaryWinner?.color.border ?? '#93C5FD',
            boxShadow: primaryWinner
              ? `inset 0 1.5px 0 rgba(255,255,255,0.95), 0 26px 56px -14px ${primaryWinner.color.glow}`
              : undefined,
          }}
        >
          {/* Tasteful diamond confetti particles */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span
              className="absolute top-3 left-[15%] w-2.5 h-2.5 rotate-45 rounded-[2px] animate-confetti"
              style={{ backgroundColor: primaryWinner?.color.hex ?? '#3B82F6' }}
            />
            <span
              className="absolute top-2 left-[40%] w-2 h-2 rotate-45 rounded-[2px] bg-amber-400 animate-confetti"
              style={{ animationDelay: '0.4s' }}
            />
            <span
              className="absolute top-4 right-[28%] w-2.5 h-2.5 rotate-45 rounded-[2px] bg-emerald-400 animate-confetti"
              style={{ animationDelay: '0.8s' }}
            />
            <span
              className="absolute top-2 right-[12%] w-2 h-2 rotate-45 rounded-[2px] bg-pink-500 animate-confetti"
              style={{ animationDelay: '1.2s' }}
            />
          </div>

          <div className="relative mx-auto mb-5 w-20 h-20 flex items-center justify-center animate-gem-shine">
            <div
              aria-hidden="true"
              className="absolute inset-1 rotate-45 rounded-3xl shadow-lg"
              style={{
                backgroundColor: primaryWinner?.color.hex ?? '#F59E0B',
                boxShadow: `0 14px 30px -8px ${
                  primaryWinner?.color.glow ?? 'rgba(245,158,11,0.4)'
                }`,
              }}
            />
            <Crown
              className="relative w-9 h-9"
              style={{ color: primaryWinner?.color.textOnAccent ?? '#FFFFFF' }}
            />
          </div>

          <p className="relative text-xs font-extrabold uppercase tracking-widest text-amber-600">
            {allEliminated ? 'Top Survivor' : isTie ? 'Co-Winners' : 'Winner'}
          </p>

          <h1
            className="relative mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: primaryWinner?.color.textOnTint ?? '#0F172A' }}
          >
            {winners.map((w) => w.name).join(' & ')}
          </h1>

          <p className="relative mt-1 text-xs font-extrabold uppercase tracking-widest text-slate-400">
            {allEliminated ? `Round ${currentRound}` : 'Last Player Standing'}
          </p>

          {primaryWinner && (
            <div className="relative mt-4 inline-flex items-center gap-2 text-2xl font-extrabold text-slate-900 tabular-nums">
              <Heart className="w-6 h-6 text-rose-500 fill-current" />
              <span>{primaryWinner.lives}</span>
            </div>
          )}

          <div className="my-6 h-px bg-slate-200/80" />

          {/* Clean unboxed standings list inside the same panel */}
          <div className="text-left divide-y divide-slate-200/70">
            {standings.map((player, idx) => (
              <div
                key={player.id}
                className={`flex items-center justify-between gap-3 py-2.5 ${
                  player.eliminated ? 'opacity-55' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 text-xs font-extrabold text-slate-400 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span
                    className="w-2.5 h-2.5 rotate-45 rounded-[2px] shrink-0"
                    style={{
                      backgroundColor: player.eliminated ? '#94A3B8' : player.color.hex,
                    }}
                  />
                  <span
                    className={`text-sm font-bold truncate ${
                      player.eliminated ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {player.name}
                  </span>
                </div>
                <span className="text-sm font-extrabold text-slate-700 tabular-nums shrink-0">
                  {player.eliminated ? 'OUT' : `❤️ ${player.lives}`}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-lg btn-gem flex items-center justify-center gap-2.5"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={onHome}
              className="w-full min-h-[50px] rounded-2xl bg-white/80 border border-slate-200 text-slate-700 font-bold text-base btn-gem-soft flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5 text-slate-500" />
              <span>Home</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
