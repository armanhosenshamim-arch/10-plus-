import { ArrowLeft, Crown, Flag } from 'lucide-react';
import { Player } from '../../types/game';

interface TopBarV2Props {
  currentRound: number;
  captain?: Player | null;
  onOpenOptions: () => void;
  onExitToHome: () => void;
}

export function TopBarV2({
  currentRound,
  captain,
  onOpenOptions,
  onExitToHome,
}: TopBarV2Props) {
  return (
    <header className="sticky top-0 z-30 h-14 px-4">
      <div className="mx-auto flex h-full max-w-lg items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExitToHome}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl v2-glass-bar px-3 text-sm font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <div className="flex items-center gap-1.5 text-sm font-bold text-white/95 truncate">
          <span className="tabular-nums whitespace-nowrap">
            Round {currentRound}
          </span>
          {captain && (
            <>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="inline-flex items-center gap-1 truncate text-amber-300">
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">{captain.name}</span>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenOptions}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl v2-glass-bar px-3 text-sm font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
          aria-label="Match overview"
        >
          <Flag className="w-4 h-4 text-white/85" />
          <span>Match</span>
        </button>
      </div>
    </header>
  );
}
