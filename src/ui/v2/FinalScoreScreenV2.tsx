import { Crown, Heart, Home, RotateCcw } from 'lucide-react';
import { Player } from '../../types/game';
import { getSortedStandings, getWinners } from '../../utils/gameLogic';

interface FinalScoreScreenV2Props {
  players: Player[];
  currentRound: number;
  onPlayAgain: () => void;
  onHome: () => void;
}

export function FinalScoreScreenV2({
  players,
  currentRound,
  onPlayAgain,
  onHome,
}: FinalScoreScreenV2Props) {
  const winners = getWinners(players);
  const isTie = winners.length > 1;
  const primaryWinner = winners[0];
  const allEliminated = players.every((p) => p.eliminated || p.lives <= 0);
  const standings = getSortedStandings(players);

  return (
    <main className="min-h-dvh flex flex-col justify-center px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg">
        <section
          className="relative overflow-hidden rounded-[34px] v2-stage-panel border-2 p-6 sm:p-8 text-center"
          style={{
            borderColor: primaryWinner?.color.border ?? '#93C5FD',
            boxShadow: primaryWinner
              ? `inset 0 2px 0 rgba(255,255,255,1), 0 28px 64px -14px ${primaryWinner.color.glow}`
              : undefined,
          }}
        >
          {/* Tasteful diamond confetti */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span
              className="absolute top-3 left-[14%] w-2.5 h-2.5 rotate-45 rounded-[2px] animate-confetti"
              style={{ backgroundColor: primaryWinner?.color.hex ?? '#3B82F6' }}
            />
            <span
              className="absolute top-2 left-[38%] w-2 h-2 rotate-45 rounded-[2px] bg-amber-400 animate-confetti"
              style={{ animationDelay: '0.35s' }}
            />
            <span
              className="absolute top-4 right-[28%] w-2.5 h-2.5 rotate-45 rounded-[2px] bg-emerald-400 animate-confetti"
              style={{ animationDelay: '0.75s' }}
            />
            <span
              className="absolute top-2 right-[12%] w-2 h-2 rotate-45 rounded-[2px] bg-pink-500 animate-confetti"
              style={{ animationDelay: '1.15s' }}
            />
          </div>

          <div className="relative mx-auto mb-5 w-22 h-22 flex items-center justify-center animate-gem-shine">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full blur-xl opacity-45"
              style={{ backgroundColor: primaryWinner?.color.hex ?? '#F59E0B' }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-1.5 rotate-45 rounded-3xl shadow-xl"
              style={{
                backgroundColor: primaryWinner?.color.hex ?? '#F59E0B',
                boxShadow: `inset 0 2px 0 rgba(255,255,255,0.5), 0 16px 32px -8px ${
                  primaryWinner?.color.glow ?? 'rgba(245,158,11,0.45)'
                }`,
              }}
            />
            <Crown
              className="relative w-10 h-10"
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
              className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white font-extrabold text-lg v2-btn-3d flex items-center justify-center gap-2.5"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={onHome}
              className="w-full min-h-[50px] rounded-2xl bg-white/85 border border-slate-200 text-slate-700 font-bold text-base btn-gem-soft flex items-center justify-center gap-2"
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
