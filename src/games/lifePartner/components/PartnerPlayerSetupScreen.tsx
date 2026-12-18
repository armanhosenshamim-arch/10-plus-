import { ArrowLeft, Heart, Play } from 'lucide-react';
import { PLAYER_COLORS } from '../../../constants/players';
import { GenderChoice, PartnerPlayer } from '../types';

interface PartnerPlayerSetupScreenProps {
  players: PartnerPlayer[];
  onUpdatePlayer: (index: number, patch: Partial<PartnerPlayer>) => void;
  onStartGame: () => void;
  onBack: () => void;
}

export function PartnerPlayerSetupScreen({
  players,
  onUpdatePlayer,
  onStartGame,
  onBack,
}: PartnerPlayerSetupScreenProps) {
  const completedCount = players.filter(
    (p) => p.gender === 'MALE' || p.gender === 'FEMALE'
  ).length;
  const allSelected = players.length > 0 && completedCount === players.length;

  const handleSelectGender = (index: number, gender: GenderChoice) => {
    onUpdatePlayer(index, { gender });
  };

  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-8 animate-panel-enter">
      <div className="mx-auto w-full max-w-xl flex-1 flex flex-col space-y-5">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-white/85 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Players ({players.length})</span>
          </button>

          <span className="text-xs font-extrabold uppercase tracking-widest text-rose-600">
            Life Partner Choose
          </span>
        </div>

        {/* Multi-Player Gender Selection Panel */}
        <section className="my-auto rounded-[32px] gem-panel border border-white/95 p-5 sm:p-7 space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Select Player Gender
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              Each player selects Male or Female to reveal an opposite-gender match.
            </p>
          </div>

          <div className="h-px bg-slate-200/80" />

          {/* Dynamic 1..10 Player Rows */}
          <div
            className="divide-y divide-slate-200/75"
            role="list"
            aria-label="Player gender selection"
          >
            {players.map((player, idx) => {
              const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
              return (
                <div
                  key={player.id}
                  role="listitem"
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-7 rounded-full shrink-0"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <span className="text-base font-extrabold text-slate-900 truncate">
                      {player.label}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-2.5 sm:w-[250px] shrink-0"
                    role="group"
                    aria-label={`${player.label} gender`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectGender(idx, 'MALE')}
                      aria-pressed={player.gender === 'MALE'}
                      className={`min-h-[46px] rounded-xl px-4 text-sm font-extrabold transition-all flex items-center justify-center ${
                        player.gender === 'MALE'
                          ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white btn-gem shadow-md shadow-blue-500/25'
                          : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-blue-300 btn-gem-soft'
                      }`}
                    >
                      MALE
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectGender(idx, 'FEMALE')}
                      aria-pressed={player.gender === 'FEMALE'}
                      className={`min-h-[46px] rounded-xl px-4 text-sm font-extrabold transition-all flex items-center justify-center ${
                        player.gender === 'FEMALE'
                          ? 'bg-gradient-to-br from-rose-500 to-pink-600 text-white btn-gem shadow-md shadow-rose-500/25'
                          : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-rose-300 btn-gem-soft'
                      }`}
                    >
                      FEMALE
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Start Game CTA — Shown cleanly once all generated players selected gender */}
          <div className="pt-2 space-y-2.5">
            {allSelected ? (
              <button
                type="button"
                onClick={onStartGame}
                className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 text-white font-extrabold text-lg tracking-wide btn-gem shadow-xl shadow-rose-500/30 hover:brightness-105 inline-flex items-center justify-center gap-2.5 animate-panel-enter"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START GAME</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-slate-100/90 border border-slate-200/80 px-4 py-4 text-center space-y-1">
                <p className="text-sm font-bold text-slate-700 inline-flex items-center justify-center gap-1.5">
                  <Heart className="w-4 h-4 text-rose-500" aria-hidden="true" />
                  <span>
                    Select Male or Female for all {players.length}{' '}
                    {players.length === 1 ? 'player' : 'players'}
                  </span>
                </p>
                <p className="text-xs font-semibold text-slate-500 tabular-nums">
                  {completedCount} of {players.length} selected
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
