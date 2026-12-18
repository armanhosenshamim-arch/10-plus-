import { ArrowLeft, Heart } from 'lucide-react';
import { Player } from '../../types/game';

interface PlayerNamesScreenV2Props {
  players: Player[];
  onChangeName: (index: number, name: string) => void;
  onStartGame: () => void;
  onBack: () => void;
}

export function PlayerNamesScreenV2({
  players,
  onChangeName,
  onStartGame,
  onBack,
}: PlayerNamesScreenV2Props) {
  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl v2-glass-bar text-white hover:bg-white/20 transition-colors"
            aria-label="Back to Player Count"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Player Names
            </h1>
            <p className="text-sm font-medium text-indigo-100/80">
              Optional — leave blank for default names
            </p>
          </div>
        </div>

        <section className="rounded-[30px] v2-stage-panel border border-white/95 divide-y divide-slate-200/70 overflow-hidden">
          {players.map((player, idx) => (
            <div key={player.id} className="flex items-center gap-3.5 px-5 py-3.5">
              <span
                className="w-3.5 h-3.5 rotate-45 rounded-[3px] shrink-0"
                style={{
                  backgroundColor: player.color.hex,
                  boxShadow: `0 0 10px ${player.color.glow}`,
                }}
                aria-hidden="true"
              />
              <label
                htmlFor={`player-name-${player.id}`}
                className="w-20 text-xs font-extrabold uppercase tracking-wide text-slate-500 shrink-0"
              >
                P{player.index} · {player.color.label}
              </label>
              <input
                id={`player-name-${player.id}`}
                type="text"
                maxLength={20}
                value={player.name === `Player ${player.index}` ? '' : player.name}
                onChange={(e) => onChangeName(idx, e.target.value)}
                placeholder={`Player ${player.index}`}
                className="flex-1 min-h-[42px] bg-transparent text-base font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          ))}

          <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-slate-50/70">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-600">
              <Heart className="w-4 h-4 text-rose-500 fill-current" />
              <span>Every player starts with 10 lives</span>
            </span>
            <span className="text-xs font-bold text-slate-500">
              Last standing wins
            </span>
          </div>
        </section>

        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={onStartGame}
            className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white font-extrabold text-lg v2-btn-3d"
          >
            Start Game
          </button>
        </div>
      </div>
    </main>
  );
}
