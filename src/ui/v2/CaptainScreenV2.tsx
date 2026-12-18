import { Check, Crown, Heart, Skull, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { GAME_CATEGORIES, getCategoryById } from '../../constants/categories';
import {
  CaptainTurnStage,
  CategoryId,
  ClueLanguage,
  Player,
  QuestionItem,
  TurnOutcome,
} from '../../types/game';
import { getCategoryItems } from '../../utils/gameLogic';
import { playLotteryTickSound, playRevealSound, triggerHaptic } from '../../utils/sound';

interface CaptainScreenV2Props {
  captain: Player | null;
  activePlayer: Player;
  currentRound: number;
  turnStage: CaptainTurnStage;
  selectedCategory: CategoryId | null;
  currentQuestion: QuestionItem | null;
  lastOutcome: TurnOutcome | null;
  clueLanguage: ClueLanguage;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  willEndGame: boolean;
  paused?: boolean;
  onSelectCategory: (category: CategoryId) => void;
  onFinishLottery: () => void;
  onChangeLanguage: (lang: ClueLanguage) => void;
  onJudgeTurn: (isCorrect: boolean) => void;
  onAdvanceTurn: () => void;
}

export function CaptainScreenV2({
  captain,
  activePlayer,
  currentRound,
  turnStage,
  selectedCategory,
  currentQuestion,
  lastOutcome,
  clueLanguage,
  soundEnabled,
  vibrationEnabled,
  willEndGame,
  paused = false,
  onSelectCategory,
  onFinishLottery,
  onChangeLanguage,
  onJudgeTurn,
  onAdvanceTurn,
}: CaptainScreenV2Props) {
  const categoryDef = getCategoryById(selectedCategory);

  const lotteryPool = useMemo(() => {
    if (!selectedCategory) return [];
    return getCategoryItems(selectedCategory);
  }, [selectedCategory]);

  const [spinIndex, setSpinIndex] = useState(0);
  const [spinLocked, setSpinLocked] = useState(false);

  // Exciting decelerating lottery drum with sound & subtle haptic pulse on lock
  useEffect(() => {
    if (turnStage !== 'LOTTERY' || !currentQuestion || lotteryPool.length === 0) {
      return;
    }

    setSpinLocked(false);
    const targetIdx = Math.max(
      0,
      lotteryPool.findIndex((q) => q.id === currentQuestion.id)
    );

    const totalSteps = 13;
    const delays = [55, 65, 70, 80, 90, 105, 120, 145, 175, 215, 265, 330, 410];
    let currentStep = 0;
    let timeoutId: number;

    const tick = () => {
      currentStep += 1;
      if (currentStep < totalSteps) {
        const nextIdx = (targetIdx + (totalSteps - currentStep)) % lotteryPool.length;
        setSpinIndex(nextIdx);
        playLotteryTickSound(soundEnabled);
        timeoutId = window.setTimeout(tick, delays[currentStep]);
      } else {
        setSpinIndex(targetIdx);
        setSpinLocked(true);
        playRevealSound(soundEnabled);
        triggerHaptic(vibrationEnabled, 22);
        timeoutId = window.setTimeout(() => {
          onFinishLottery();
        }, 560);
      }
    };

    timeoutId = window.setTimeout(tick, delays[0]);
    return () => window.clearTimeout(timeoutId);
  }, [turnStage, currentQuestion, lotteryPool, soundEnabled, vibrationEnabled, onFinishLottery]);

  // Smooth auto-advance after Correct / Wrong / Eliminated animation
  useEffect(() => {
    if (turnStage !== 'RESULT' || !lastOutcome || paused) return;

    const delayMs = lastOutcome.wasEliminated ? 2200 : 1450;
    const timer = window.setTimeout(() => {
      onAdvanceTurn();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [turnStage, lastOutcome, paused, onAdvanceTurn]);

  const prevItem =
    lotteryPool.length > 0
      ? lotteryPool[(spinIndex - 1 + lotteryPool.length) % lotteryPool.length]
      : null;
  const centerItem = lotteryPool[spinIndex] ?? currentQuestion;
  const nextItem =
    lotteryPool.length > 0 ? lotteryPool[(spinIndex + 1) % lotteryPool.length] : null;

  const clues = currentQuestion
    ? currentQuestion.clues[clueLanguage] || currentQuestion.clues.bn
    : [];

  return (
    <main className="flex-1 flex flex-col justify-center px-3.5 py-3 sm:py-6">
      <div className="mx-auto w-full max-w-lg">
        {/* ONE LARGE INTEGRATED CRYSTAL-GEM GAMEPLAY PANEL */}
        <section
          className="rounded-[34px] v2-stage-panel border-2 overflow-hidden transition-all duration-500 animate-panel-enter"
          style={{
            borderColor: activePlayer.color.border,
            boxShadow: `inset 0 2px 0 rgba(255,255,255,1), 0 28px 60px -14px ${activePlayer.color.glow}, 0 8px 20px -6px rgba(9,11,36,0.35)`,
          }}
        >
          {/* Luminous player color gem accent ribbon */}
          <div
            className="h-2 w-full transition-colors duration-500"
            style={{
              background: `linear-gradient(90deg, ${activePlayer.color.hex} 0%, ${activePlayer.color.lipHex} 100%)`,
            }}
          />

          <div className="p-5 sm:p-7 space-y-5">
            {/* TOP: Captain Indicator + Current Player & Life ONLY */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-600">
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>Captain · {captain?.name ?? 'Captain'}</span>
                </span>
                <span className="text-slate-400 tabular-nums">Round {currentRound}</span>
              </div>

              <div
                key={activePlayer.id}
                className="flex items-center justify-between gap-3 animate-turn-slide"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-4 h-4 rotate-45 rounded-[3px] shrink-0 transition-colors duration-300"
                    style={{
                      backgroundColor: activePlayer.color.hex,
                      boxShadow: `0 0 14px ${activePlayer.color.glow}`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                      {activePlayer.color.label} · Your Turn
                    </p>
                    <h1
                      className="text-2xl sm:text-3xl font-extrabold tracking-tight truncate"
                      style={{ color: activePlayer.color.textOnTint }}
                    >
                      {activePlayer.name}
                    </h1>
                  </div>
                </div>

                {/* Animated heart life indicator (hidden for everyone else) */}
                <div
                  key={`${activePlayer.id}-${activePlayer.lives}`}
                  className="inline-flex items-center gap-1.5 shrink-0 tabular-nums animate-v2-heartbeat"
                >
                  <Heart className="w-6 h-6 text-rose-500 fill-current drop-shadow-xs" />
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {activePlayer.lives}
                  </span>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200/80" />

            {/* STAGE 1: CATEGORY SELECTION (Inside the same panel, no nested cards) */}
            {turnStage === 'CATEGORY' && (
              <div className="space-y-3 animate-turn-slide">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
                    Category
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    Player answers verbally
                  </p>
                </div>

                <div className="divide-y divide-slate-200/70">
                  {GAME_CATEGORIES.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => onSelectCategory(category.id)}
                      className="w-full min-h-[58px] py-3 px-2 -mx-2 rounded-2xl flex items-center gap-3.5 text-left hover:bg-slate-900/[0.035] active:scale-[0.985] transition-all"
                    >
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl shrink-0 shadow-xs"
                        style={{ backgroundColor: category.tintBg }}
                        aria-hidden="true"
                      >
                        {category.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-extrabold text-slate-900 leading-tight">
                          {category.name}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {category.subtitle}
                        </p>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rotate-45 rounded-[2px] shrink-0"
                        style={{
                          backgroundColor: category.accentHex,
                          boxShadow: `0 0 8px ${category.accentHex}66`,
                        }}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STAGE 2: LOTTERY DRUM INSIDE THE SAME PANEL */}
            {turnStage === 'LOTTERY' && centerItem && (
              <div className="py-5 text-center space-y-5 animate-panel-enter">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-slate-500">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>
                    {categoryDef?.emoji} {categoryDef?.name} ·{' '}
                    {spinLocked ? 'Selected!' : 'Random Draw'}
                  </span>
                </div>

                <div className="relative py-2 space-y-2.5 overflow-hidden">
                  {prevItem && (
                    <p className="text-base font-bold text-slate-400/65 blur-[0.5px] truncate">
                      {prevItem.badge} {prevItem.secretAnswer}
                    </p>
                  )}

                  <div
                    key={centerItem.id}
                    className={`py-3.5 px-4 rounded-2xl transition-all ${
                      spinLocked ? 'animate-gem-shine' : 'animate-v2-lottery'
                    }`}
                    style={
                      spinLocked
                        ? {
                            background: `linear-gradient(135deg, ${
                              categoryDef?.tintBg ?? '#EFF6FF'
                            } 0%, rgba(255,255,255,0.95) 100%)`,
                            boxShadow: `0 0 28px -4px ${
                              categoryDef?.accentHex ?? '#3B82F6'
                            }66`,
                          }
                        : undefined
                    }
                  >
                    <p className="text-3xl mb-1" aria-hidden="true">
                      {centerItem.badge}
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                      {centerItem.secretAnswer}
                    </p>
                  </div>

                  {nextItem && (
                    <p className="text-base font-bold text-slate-400/65 blur-[0.5px] truncate">
                      {nextItem.badge} {nextItem.secretAnswer}
                    </p>
                  )}
                </div>

                <p className="text-xs font-semibold text-slate-400">
                  Captain only — keep screen hidden
                </p>
              </div>
            )}

            {/* STAGE 3: SECRET ANSWER + CLUES + CORRECT/WRONG */}
            {turnStage === 'CLUES' && currentQuestion && (
              <div className="space-y-5 animate-panel-enter">
                {/* Category & Captain-Only Secret Answer with gem shine */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-extrabold uppercase tracking-widest"
                      style={{ color: categoryDef?.textHex ?? '#1E40AF' }}
                    >
                      {categoryDef?.emoji} {categoryDef?.name}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Captain Only
                    </span>
                  </div>

                  <div className="relative py-2 flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="absolute -left-1 top-1/2 -translate-y-1/2 w-24 h-24 rotate-45 rounded-3xl opacity-30 blur-xl pointer-events-none"
                      style={{ backgroundColor: activePlayer.color.hex }}
                    />
                    <span className="relative text-4xl shrink-0" aria-hidden="true">
                      {currentQuestion.badge}
                    </span>
                    <div className="relative min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Secret
                      </p>
                      <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
                        {currentQuestion.secretAnswer}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-200/80" />

                {/* Clues List (Typographic rows, no boxes) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
                      Clues
                    </h2>

                    <div
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-100/95 p-1"
                      role="group"
                      aria-label="Clue language"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeLanguage('bn')}
                        className={`min-h-[32px] rounded-lg px-2.5 text-xs font-extrabold transition-colors ${
                          clueLanguage === 'bn'
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        বাংলা
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeLanguage('en')}
                        className={`min-h-[32px] rounded-lg px-2.5 text-xs font-extrabold transition-colors ${
                          clueLanguage === 'en'
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <ol className="space-y-3">
                    {clues.map((clueText, idx) => (
                      <li
                        key={`${currentQuestion.id}-${clueLanguage}-${idx}`}
                        className="flex items-baseline gap-3 animate-v2-clue"
                        style={{ animationDelay: `${idx * 60}ms` }}
                      >
                        <span
                          className="text-xs font-extrabold tabular-nums shrink-0"
                          style={{ color: activePlayer.color.hex }}
                        >
                          0{idx + 1}
                        </span>
                        <p className="text-base sm:text-[17px] font-semibold text-slate-800 leading-snug">
                          {clueText}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Bottom Judgment 3D Controls */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onJudgeTurn(true)}
                    className="min-h-[58px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-extrabold text-base sm:text-lg v2-btn-3d flex items-center justify-center gap-2"
                  >
                    <Check className="w-6 h-6 stroke-[2.75]" />
                    <span>CORRECT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onJudgeTurn(false)}
                    className="min-h-[58px] rounded-2xl bg-gradient-to-b from-rose-500 to-red-600 text-white font-extrabold text-base sm:text-lg v2-btn-3d flex items-center justify-center gap-2"
                  >
                    <X className="w-6 h-6 stroke-[2.75]" />
                    <span>WRONG</span>
                  </button>
                </div>
              </div>
            )}

            {/* STAGE 4: INLINE RESULT / -1 LIFE / ELIMINATION */}
            {turnStage === 'RESULT' && lastOutcome && (
              <div
                className={`py-4 text-center space-y-4 ${
                  lastOutcome.isCorrect ? 'animate-gem-shine' : 'animate-wrong-shake'
                }`}
              >
                <div className="relative mx-auto w-18 h-18 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className={`absolute inset-1 rotate-45 rounded-2xl shadow-lg ${
                      lastOutcome.isCorrect
                        ? 'bg-gradient-to-br from-emerald-400 to-emerald-600'
                        : lastOutcome.wasEliminated
                        ? ''
                        : 'bg-gradient-to-br from-rose-500 to-red-600'
                    }`}
                    style={
                      lastOutcome.wasEliminated
                        ? {
                            backgroundColor: activePlayer.color.hex,
                            boxShadow: `0 12px 28px -6px ${activePlayer.color.glow}`,
                          }
                        : undefined
                    }
                  />
                  {lastOutcome.isCorrect ? (
                    <Check className="relative w-8 h-8 text-white stroke-[2.75]" />
                  ) : lastOutcome.wasEliminated ? (
                    <Skull className="relative w-8 h-8 text-white" />
                  ) : (
                    <X className="relative w-8 h-8 text-white stroke-[2.75]" />
                  )}
                </div>

                {lastOutcome.isCorrect ? (
                  <>
                    <h2 className="text-3xl font-extrabold text-emerald-600">
                      ✓ CORRECT
                    </h2>
                    <p className="text-base font-bold text-slate-700 tabular-nums">
                      ❤️ {lastOutcome.newLives} · Life unchanged
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-3xl font-extrabold text-rose-600">
                      ✕ WRONG
                    </h2>
                    <p className="inline-flex items-center gap-1.5 text-lg font-extrabold text-rose-600 animate-life-float tabular-nums">
                      <Heart className="w-5 h-5 fill-current" />
                      <span>
                        -1 LIFE ({lastOutcome.previousLives} → {lastOutcome.newLives})
                      </span>
                    </p>
                  </>
                )}

                {lastOutcome.wasEliminated && (
                  <div className="pt-2 animate-gem-shine">
                    <p
                      className="text-2xl font-extrabold tracking-tight"
                      style={{ color: activePlayer.color.textOnTint }}
                    >
                      {activePlayer.name.toUpperCase()} ELIMINATED
                    </p>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      Removed from turn order
                    </p>
                  </div>
                )}

                <p className="text-sm font-bold text-slate-500 pt-1">
                  {lastOutcome.badge} {lastOutcome.secretAnswer}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onAdvanceTurn}
                    className="w-full min-h-[54px] rounded-2xl bg-slate-900 text-white font-extrabold text-base v2-btn-3d"
                  >
                    {willEndGame ? 'See Winner' : 'Next Player'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
