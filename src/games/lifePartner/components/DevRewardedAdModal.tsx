import React, { useEffect, useState } from 'react';
import { Lock, PlayCircle, Sparkles, X } from 'lucide-react';

interface DevRewardedAdModalProps {
  open: boolean;
  durationSeconds?: number;
  onComplete: () => void;
  onCancel: () => void;
}

export const DevRewardedAdModal: React.FC<DevRewardedAdModalProps> = ({
  open,
  durationSeconds = 5,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(durationSeconds);
      return;
    }

    setSecondsLeft(durationSeconds);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [open, durationSeconds]);

  if (!open) return null;

  const isFinished = secondsLeft <= 0;
  const elapsed = durationSeconds - secondsLeft;
  const progressPercent = Math.min(100, Math.round((elapsed / durationSeconds) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-rewarded-ad-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-rose-200/30 bg-slate-900 text-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <PlayCircle className="h-4 w-4" />
            <span>Development Test Ad Preview</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>{isFinished ? 'Close' : 'Skip'}</span>
          </button>
        </div>

        {/* Simulated preview stage */}
        <div className="px-6 py-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-900/50">
            {isFinished ? (
              <Sparkles className="h-8 w-8 text-white" />
            ) : (
              <Lock className="h-7 w-7 text-white" />
            )}
          </div>

          <h2 id="dev-rewarded-ad-title" className="text-xl font-bold tracking-tight text-white">
            {isFinished ? 'Preview Complete' : `Test Ad Preview • ${secondsLeft}s`}
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            No real Google AdMob video ad is loaded or watched here. This local preview timer lets
            you test the rewarded unlock flow before deploying to Android with your own AdMob unit
            ID.
          </p>

          {/* Progress bar */}
          <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-500 via-rose-500 to-pink-500 transition-all duration-700 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>{isFinished ? 'Reward ready to claim' : 'Skipping keeps Secret locked'}</span>
            <span className="tabular-nums">{progressPercent}%</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 border-t border-white/10 bg-slate-950/60 px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 sm:w-auto"
          >
            Skip / Cancel
          </button>
          <button
            type="button"
            disabled={!isFinished}
            onClick={onComplete}
            className={`w-full rounded-xl px-5 py-2.5 text-sm font-bold transition sm:w-auto ${
              isFinished
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 text-white shadow-lg shadow-rose-900/40 hover:brightness-110'
                : 'cursor-not-allowed bg-white/10 text-slate-400'
            }`}
          >
            {isFinished ? 'Complete & Unlock Secret' : `Wait ${secondsLeft}s...`}
          </button>
        </div>
      </div>
    </div>
  );
};
