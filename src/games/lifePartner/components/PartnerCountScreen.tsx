import { ArrowLeft, ArrowRight, Users } from 'lucide-react';
import { useState } from 'react';
import { MAX_PARTNER_PLAYERS, MIN_PARTNER_PLAYERS, clampPartnerPlayerCount } from '../utils/storage';
import { PlayerCountWheel } from './PlayerCountWheel';

interface PartnerCountScreenProps {
  initialCount: number;
  onConfirmCount: (count: number) => void;
  onBack: () => void;
  onTick?: () => void;
}

export function PartnerCountScreen({
  initialCount,
  onConfirmCount,
  onBack,
  onTick,
}: PartnerCountScreenProps) {
  const [selectedCount, setSelectedCount] = useState<number>(() =>
    clampPartnerPlayerCount(initialCount)
  );

  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-white/85 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-xs font-extrabold uppercase tracking-widest text-rose-600">
            Life Partner Choose
          </span>
        </div>

        <section className="my-auto rounded-[32px] gem-panel border border-white/95 p-6 sm:p-8 text-center space-y-6">
          <div className="space-y-1.5">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-md shadow-rose-500/25">
              <Users className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 pt-1">
              HOW MANY PLAYERS?
            </h1>
          </div>

          {/* 3D Vertical Scrolling Wheel (1..10 Players) */}
          <div className="space-y-3">
            <PlayerCountWheel
              min={MIN_PARTNER_PLAYERS}
              max={MAX_PARTNER_PLAYERS}
              value={selectedCount}
              onChange={setSelectedCount}
              onTick={onTick}
            />

            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Swipe to select
            </p>
          </div>

          {/* Prominent Selected Number + Players Label */}
          <div className="py-1">
            <p className="text-4xl sm:text-5xl font-black text-rose-600 tabular-nums leading-none">
              {selectedCount}
            </p>
            <p className="mt-1 text-base font-extrabold text-slate-800 tracking-wide">
              {selectedCount === 1 ? 'Player' : 'Players'}
            </p>
          </div>

          {/* Large Attractive CONTINUE Button */}
          <button
            type="button"
            onClick={() => onConfirmCount(selectedCount)}
            className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 text-white font-extrabold text-lg tracking-wider btn-gem shadow-xl shadow-rose-500/30 hover:brightness-105 inline-flex items-center justify-center gap-2"
          >
            <span>CONTINUE</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </section>
      </div>
    </main>
  );
}
