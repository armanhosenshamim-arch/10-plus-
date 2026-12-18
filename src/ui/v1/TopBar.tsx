import { ArrowLeft, Crown, Flag } from 'lucide-react';
import { Player } from '../../types/game';

interface TopBarProps {
  currentRound: number;
  captain?: Player | null;
  onOpenOptions: () => void;
  onExitToHome: () => void;
}

export function TopBar({
  currentRound,
  captain,
  onOpenOptions,
  onExitToHome,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 px-4">
      <div className="mx-auto flex h-full max-w-lg items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExitToHome}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/80 px-3 text-sm font-bold text-slate-700 hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <div className="flex items-center gap-1.5 text-sm font-bold text-slate-700 truncate">
          <span className="tabular-nums whitespace-nowrap">
            Round {currentRound}
          </span>
          {captain && (
            <>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="inline-flex items-center gap-1 truncate text-amber-700">
                <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{captain.name}</span>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenOptions}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/80 px-3 text-sm font-bold text-slate-700 hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
          aria-label="Game options and standings"
        >
          <Flag className="w-4 h-4 text-slate-600" />
          <span>Match</span>
        </button>
      </div>
    </header>
  );
}
