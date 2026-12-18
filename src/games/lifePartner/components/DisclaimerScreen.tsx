import { ArrowLeft, Heart, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface DisclaimerScreenProps {
  hasSavedSession: boolean;
  onAcceptAndStart: () => void;
  onResumeSaved: () => void;
  onClearAllData: () => void;
  onBackToHub: () => void;
}

export function DisclaimerScreen({
  hasSavedSession,
  onAcceptAndStart,
  onResumeSaved,
  onClearAllData,
  onBackToHub,
}: DisclaimerScreenProps) {
  const [clearedBanner, setClearedBanner] = useState(false);

  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-10 animate-panel-enter">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-white/85 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Game Modes</span>
          </button>
          <span className="text-xs font-bold text-rose-600">Online Game</span>
        </div>

        <section className="my-auto rounded-[32px] gem-panel border border-white/95 p-6 sm:p-8 text-center">
          <div className="mx-auto mb-5 w-18 h-18 rounded-3xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg">
            <Heart className="w-9 h-9 text-white fill-current" />
          </div>

          <p className="text-xs font-extrabold uppercase tracking-widest text-rose-600">
            Life Partner Choose
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            Just For Fun
          </h1>

          <div className="mt-5 rounded-2xl bg-rose-50/80 border border-rose-100 p-4 sm:p-5 text-left">
            <p className="text-sm sm:text-base font-semibold text-slate-800 leading-relaxed">
              &ldquo;This game is only for entertainment. Every profile and unlockable secret is
              completely fictional and is not a real prediction of your future partner.&rdquo;
            </p>
            <div className="mt-3 pt-3 border-t border-rose-200/70 flex items-start gap-2 text-xs font-medium text-slate-600">
              <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                Choose 1 to 10 players and select Male or Female for each player — no personal name
                or age required. Each match pairs a random real adult photo from our database with a
                unique fictional profile and a hidden secret section.
              </span>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={onAcceptAndStart}
              className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-lg btn-gem"
            >
              OK, LET&apos;S PLAY
            </button>

            {hasSavedSession && (
              <>
                <button
                  type="button"
                  onClick={onResumeSaved}
                  className="w-full min-h-[48px] rounded-2xl bg-white/85 border border-slate-200 text-slate-700 font-bold text-sm btn-gem-soft"
                >
                  Continue Previous Session
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setClearedBanner(true);
                  }}
                  className="w-full min-h-[44px] rounded-2xl px-4 text-xs font-bold text-slate-500 hover:text-rose-600 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Session Data</span>
                </button>
              </>
            )}

            {clearedBanner && (
              <p className="text-xs font-bold text-emerald-700">
                Session data and any submitted player photos were removed.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
