import { useState } from 'react';
import { X } from 'lucide-react';
import { Player } from '../../types/game';
import { getActivePlayers } from '../../utils/gameLogic';
import { ScoreboardList } from '../v1/ScoreboardList';

interface ScoreboardModalV2Props {
  isOpen: boolean;
  players: Player[];
  captainId: string | null;
  activePlayerId?: string | null;
  currentRound: number;
  onClose: () => void;
  onFinishGameEarly: () => void;
}

export function ScoreboardModalV2({
  isOpen,
  players,
  captainId,
  activePlayerId,
  currentRound,
  onClose,
  onFinishGameEarly,
}: ScoreboardModalV2Props) {
  const [confirmingEnd, setConfirmingEnd] = useState(false);

  if (!isOpen) return null;

  const activeCount = getActivePlayers(players).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoreboard-v2-title"
    >
      <div className="w-full max-w-lg rounded-t-[32px] sm:rounded-[32px] v2-stage-panel border border-white p-5 sm:p-6 max-h-[85vh] flex flex-col animate-panel-enter">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200/70">
          <div>
            <h2
              id="scoreboard-v2-title"
              className="text-xl font-extrabold text-slate-900"
            >
              Match Overview
            </h2>
            <p className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
              Round {currentRound} · {activeCount} of {players.length} active
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmingEnd(false);
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 btn-gem-soft"
            aria-label="Close match overview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 py-2">
          <ScoreboardList
            players={players}
            captainId={captainId}
            activePlayerId={activePlayerId}
            sorted
            showRank
          />
        </div>

        <div className="pt-3 border-t border-slate-200/70 flex flex-col gap-2">
          {!confirmingEnd ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmingEnd(false);
                  onClose();
                }}
                className="flex-1 min-h-[48px] rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 text-white font-bold text-base v2-btn-3d"
              >
                Back to Game
              </button>
              <button
                type="button"
                onClick={() => setConfirmingEnd(true)}
                className="min-h-[48px] px-4 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm btn-gem-soft whitespace-nowrap"
              >
                End Game
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              <p className="text-sm font-semibold text-slate-800">
                Finish the game now and show the current winner?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingEnd(false);
                    onFinishGameEarly();
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white font-bold text-sm v2-btn-3d"
                >
                  Yes, Finish Game
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingEnd(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-100 text-slate-700 font-bold text-sm btn-gem-soft"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
