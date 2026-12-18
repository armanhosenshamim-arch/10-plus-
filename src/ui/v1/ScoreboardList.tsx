import { Crown, Heart, X } from 'lucide-react';
import { Player } from '../../types/game';
import { getSortedStandings } from '../../utils/gameLogic';

interface ScoreboardListProps {
  players: Player[];
  captainId?: string | null;
  activePlayerId?: string | null;
  sorted?: boolean;
  showRank?: boolean;
}

export function ScoreboardList({
  players,
  captainId,
  activePlayerId,
  sorted = false,
  showRank = false,
}: ScoreboardListProps) {
  const displayPlayers = sorted ? getSortedStandings(players) : players;

  return (
    <div className="divide-y divide-slate-200/70">
      {displayPlayers.map((player, idx) => {
        const isCaptain = captainId === player.id && !player.eliminated;
        const isActive = activePlayerId === player.id && !player.eliminated;

        return (
          <div
            key={player.id}
            className={`flex items-center justify-between gap-3 py-3 ${
              player.eliminated ? 'opacity-55' : ''
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {showRank && (
                <span className="w-5 text-xs font-extrabold text-slate-400 tabular-nums shrink-0">
                  {idx + 1}.
                </span>
              )}
              <span
                className="w-3 h-3 rotate-45 rounded-[2px] shrink-0"
                style={{
                  backgroundColor: player.eliminated ? '#94A3B8' : player.color.hex,
                }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-sm font-bold truncate ${
                      player.eliminated
                        ? 'text-slate-500 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {player.name}
                  </span>
                  {isCaptain && (
                    <Crown
                      className="w-3.5 h-3.5 text-amber-500 shrink-0"
                      aria-label="Captain"
                    />
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {player.color.label}
                  {player.eliminated ? ' · Eliminated' : ''}
                  {isActive ? ' · Current Turn' : ''}
                </p>
              </div>
            </div>

            {player.eliminated ? (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-400 shrink-0">
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>OUT</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-base font-extrabold text-slate-900 tabular-nums shrink-0">
                <Heart className="w-4 h-4 text-rose-500 fill-current" aria-hidden="true" />
                <span>{player.lives}</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
