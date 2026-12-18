import {
  ArrowLeft,
  Heart,
  Home,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLAYER_COLORS } from '../../../constants/players';
import {
  FictionalPartnerProfile,
  GenderChoice,
  PartnerMatchResult,
  PartnerPlayer,
  ProfileLanguage,
} from '../types';
import {
  NoPartnerPhotosError,
  OfflineError,
  PartnerSessionExclusions,
  fetchOnlinePartnerMatch,
  getTargetPartnerGender,
  revealPartnerSecret,
} from '../utils/partnerApi';
import { DefaultAvatarSvg } from './DefaultAvatarSvg';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function formatBengaliNumber(num: number): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function ensureSentenceEnd(text: string, lang: ProfileLanguage): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/[.!?।]$/.test(trimmed)) return trimmed;
  return lang === 'bn' ? `${trimmed}।` : `${trimmed}.`;
}

function stripEndPunct(text: string): string {
  return text.trim().replace(/[.!?।]+$/, '');
}

function lowerFirstAscii(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/^(Old Dhaka|Chittagonian|Tangail|Sylhet|Dhaka|Bengal|Bengali|I |3D|TV|[A-Z]{2,})/.test(trimmed)) {
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function formatEnList(items: string[]): string {
  const cleaned = items.map((s) => stripEndPunct(lowerFirstAscii(s))).filter(Boolean);
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} and ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(', ')}, and ${cleaned[cleaned.length - 1]}`;
}

function formatBnList(items: string[]): string {
  const cleaned = items.map((s) => stripEndPunct(s)).filter(Boolean);
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} এবং ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(', ')} এবং ${cleaned[cleaned.length - 1]}`;
}

interface RewardedRevealGateResult {
  rewarded: boolean;
  reason?: string;
}

/**
 * Rewarded gate placeholder structured for future Google AdMob Rewarded Ad integration.
 * When Rewarded AdMob is connected later, present the rewarded ad inside this step
 * between tapping RED INFORMATION and unlocking the Secret Information box.
 * For now, tapping RED INFORMATION proceeds directly to open Secret Information.
 */
async function runRewardedGateBeforeSecretReveal(): Promise<RewardedRevealGateResult> {
  return { rewarded: true };
}

function buildCohesiveInformationCopy(
  partner: FictionalPartnerProfile,
  partnerGender: GenderChoice,
  lang: ProfileLanguage
): {
  leadName: string;
  leadMeta: string;
  introText: string;
  lifestyleParagraph: string;
  relationshipParagraph: string;
  disclaimerLine: string;
} {
  if (lang === 'bn') {
    const nameBn = (partner.nameBn || partner.name).trim();
    const genderLabelBn = partnerGender === 'FEMALE' ? 'নারী' : 'পুরুষ';
    const personalityBn = ensureSentenceEnd(partner.personalityBn || partner.personality, 'bn');
    const hobbyBn = stripEndPunct(partner.hobbyBn || partner.hobby);
    const foodBn = stripEndPunct(partner.favoriteFoodBn || partner.favoriteFood);
    const interestsSourceBn =
      partner.interestsBn && partner.interestsBn.length > 0 ? partner.interestsBn : partner.interests;
    const interestsBn = formatBnList(interestsSourceBn);
    const relStyleBn = ensureSentenceEnd(
      partner.relationshipStyleBn || partner.relationshipStyle,
      'bn'
    );

    const lifestyleParts: string[] = [];
    if (hobbyBn) {
      lifestyleParts.push(`অবসর সময়ে তাঁর প্রিয় শখ হলো ${hobbyBn}`);
    }
    if (interestsBn) {
      lifestyleParts.push(`আর পছন্দের বিষয়ের তালিকায় রয়েছে ${interestsBn}`);
    }
    const lifestyleFirst =
      lifestyleParts.length > 0 ? `${lifestyleParts.join(', ')}। ` : '';
    const lifestyleFood = foodBn
      ? `ভালো কোনো দিন উদযাপনের বেলায় তাঁর প্রথম পছন্দ ${foodBn}।`
      : '';

    return {
      leadName: nameBn,
      leadMeta: `বয়স ${formatBengaliNumber(partner.age)} · ${genderLabelBn}`,
      introText: personalityBn,
      lifestyleParagraph: `${lifestyleFirst}${lifestyleFood}`.trim(),
      relationshipParagraph: relStyleBn
        ? `সম্পর্কের ক্ষেত্রে তাঁর ধরন — ${relStyleBn}`
        : '',
      disclaimerLine:
        'শুধুমাত্র বিনোদনের জন্য কাল্পনিক গেম প্রোফাইল — এলোমেলো ছবির বাস্তব মানুষের ব্যক্তিগত তথ্য নয়।',
    };
  }

  const nameEn = partner.name.trim();
  const genderLabelEn = partnerGender === 'FEMALE' ? 'Female' : 'Male';
  const possessive = partnerGender === 'FEMALE' ? 'her' : 'his';
  const personalityEn = ensureSentenceEnd(partner.personality, 'en');
  const hobbyEn = stripEndPunct(lowerFirstAscii(partner.hobby));
  const foodEn = stripEndPunct(lowerFirstAscii(partner.favoriteFood));
  const interestsEn = formatEnList(partner.interests);
  const relStyleEn = ensureSentenceEnd(partner.relationshipStyle, 'en');

  const lifestyleSentenceOne = hobbyEn
    ? interestsEn
      ? `Outside the daily routine, ${possessive} favorite pastime is ${hobbyEn}, alongside a love for ${interestsEn}.`
      : `Outside the daily routine, ${possessive} favorite pastime is ${hobbyEn}.`
    : interestsEn
      ? `Outside the daily routine, ${possessive} favorite interests include ${interestsEn}.`
      : '';
  const lifestyleSentenceTwo = foodEn
    ? ` Whenever celebrating a good day, ${foodEn} is easily ${possessive} top comfort pick.`
    : '';

  return {
    leadName: nameEn,
    leadMeta: `Age ${partner.age} · ${genderLabelEn}`,
    introText: personalityEn,
    lifestyleParagraph: `${lifestyleSentenceOne}${lifestyleSentenceTwo}`.trim(),
    relationshipParagraph: relStyleEn ? `Relationship vibe — ${relStyleEn}` : '',
    disclaimerLine:
      'Purely fictional game character for fun only — never real private information about the person in the photograph.',
  };
}

interface PartnerResultsScreenProps {
  players: PartnerPlayer[];
  activeIndex: number;
  results: Record<string, PartnerMatchResult>;
  pendingBatchMatch: boolean;
  onConsumeBatchMatch: () => void;
  onSelectPlayerTab: (index: number) => void;
  onSaveResult: (playerId: string, result: PartnerMatchResult) => void;
  onSaveUnlockedSecret: (playerId: string, secretInfo: string, secretInfoBn: string) => void;
  onGoToSetup: (index?: number) => void;
  onClearAllData: () => void;
  onBackToHub: () => void;
  onSwitchToLocalGame?: () => void;
}

export function PartnerResultsScreen({
  players,
  activeIndex,
  results,
  pendingBatchMatch,
  onConsumeBatchMatch,
  onSelectPlayerTab,
  onSaveResult,
  onSaveUnlockedSecret,
  onGoToSetup,
  onClearAllData,
  onBackToHub,
  onSwitchToLocalGame,
}: PartnerResultsScreenProps) {
  // Independent per-section single EN/BN language toggles (both default to 'en')
  const [infoLangByPlayer, setInfoLangByPlayer] = useState<Record<string, ProfileLanguage>>({});
  const [secretLangByPlayer, setSecretLangByPlayer] = useState<Record<string, ProfileLanguage>>({});

  const [loadingPlayerId, setLoadingPlayerId] = useState<string | null>(null);
  const [batchMatching, setBatchMatching] = useState(false);
  const [errorByPlayer, setErrorByPlayer] = useState<
    Record<string, { message: string; isOffline: boolean; isEmptyPool: boolean }>
  >({});
  const [failedImageUrl, setFailedImageUrl] = useState<Record<string, boolean>>({});

  // Red Information / Secret reveal state (secret box stays hidden until RED INFORMATION is tapped)
  const [unlockingPlayerId, setUnlockingPlayerId] = useState<string | null>(null);
  const [secretNoticeByPlayer, setSecretNoticeByPlayer] = useState<Record<string, string>>({});

  const resultsRef = useRef(results);
  resultsRef.current = results;

  const safeActiveIndex = Math.max(0, Math.min(players.length - 1, activeIndex));
  const activePlayer = players[safeActiveIndex] ?? players[0];
  const activeResult = activePlayer ? results[activePlayer.id]?.partner : undefined;
  const activeError = activePlayer ? errorByPlayer[activePlayer.id] : undefined;
  const activeSecretNotice = activePlayer ? secretNoticeByPlayer[activePlayer.id] : undefined;
  const isLoading = Boolean(
    activePlayer && (loadingPlayerId === activePlayer.id || (batchMatching && !activeResult))
  );
  const isUnlockingSecret = Boolean(activePlayer && unlockingPlayerId === activePlayer.id);

  const infoLang: ProfileLanguage = activePlayer
    ? infoLangByPlayer[activePlayer.id] ?? 'en'
    : 'en';
  const secretLang: ProfileLanguage = activePlayer
    ? secretLangByPlayer[activePlayer.id] ?? 'en'
    : 'en';

  const toggleInfoLang = () => {
    if (!activePlayer) return;
    setInfoLangByPlayer((prev) => ({
      ...prev,
      [activePlayer.id]: (prev[activePlayer.id] ?? 'en') === 'en' ? 'bn' : 'en',
    }));
  };

  const toggleSecretLang = () => {
    if (!activePlayer) return;
    setSecretLangByPlayer((prev) => ({
      ...prev,
      [activePlayer.id]: (prev[activePlayer.id] ?? 'en') === 'en' ? 'bn' : 'en',
    }));
  };

  const collectSessionExclusions = useCallback((): Required<PartnerSessionExclusions> => {
    const profileIds: string[] = [];
    const photoIds: string[] = [];
    const photoUrls: string[] = [];
    const names: string[] = [];
    for (const entry of Object.values(resultsRef.current)) {
      const p = entry?.partner;
      if (!p) continue;
      if (p.profileId) profileIds.push(p.profileId);
      if (p.photoId) photoIds.push(p.photoId);
      if (p.portraitUrl) photoUrls.push(p.portraitUrl);
      if (p.name) names.push(p.name);
    }
    return { profileIds, photoIds, photoUrls, names };
  }, []);

  const handleFetchMatch = useCallback(
    async (player: PartnerPlayer, extraExclusions?: PartnerSessionExclusions) => {
      if (!player.gender) {
        onGoToSetup(player.index - 1);
        return null;
      }

      setLoadingPlayerId(player.id);
      setErrorByPlayer((prev) => {
        const copy = { ...prev };
        delete copy[player.id];
        return copy;
      });
      setSecretNoticeByPlayer((prev) => {
        const copy = { ...prev };
        delete copy[player.id];
        return copy;
      });

      // Reset both card language toggles back to English default on a fresh match
      setInfoLangByPlayer((prev) => ({ ...prev, [player.id]: 'en' }));
      setSecretLangByPlayer((prev) => ({ ...prev, [player.id]: 'en' }));

      try {
        const prevPartner = resultsRef.current[player.id]?.partner;
        const combinedExclusions = extraExclusions ?? collectSessionExclusions();
        const partner = await fetchOnlinePartnerMatch(player, prevPartner, combinedExclusions);
        if (partner.portraitUrl) {
          setFailedImageUrl((prev) => {
            const copy = { ...prev };
            delete copy[partner.portraitUrl!];
            return copy;
          });
        }
        onSaveResult(player.id, { playerId: player.id, partner });
        return partner;
      } catch (err) {
        const isOffline = err instanceof OfflineError;
        const isEmptyPool = err instanceof NoPartnerPhotosError;
        const message =
          err instanceof Error
            ? err.message
            : 'No partner profiles are available yet. Please try again later.';
        setErrorByPlayer((prev) => ({
          ...prev,
          [player.id]: { message, isOffline, isEmptyPool },
        }));
        return null;
      } finally {
        setLoadingPlayerId(null);
      }
    },
    [collectSessionExclusions, onGoToSetup, onSaveResult]
  );

  // Batch-match all generated players sequentially when START GAME is tapped
  useEffect(() => {
    if (!pendingBatchMatch) return;
    onConsumeBatchMatch();

    let cancelled = false;
    const runBatch = async () => {
      setBatchMatching(true);
      const running = collectSessionExclusions();

      try {
        for (const player of players) {
          if (cancelled) break;
          if (!player.gender) continue;

          const existing = resultsRef.current[player.id]?.partner;
          const expectedGender = getTargetPartnerGender(player.gender);
          if (existing && existing.gender === expectedGender) {
            continue;
          }

          const matched = await handleFetchMatch(player, {
            profileIds: [...running.profileIds],
            photoIds: [...running.photoIds],
            photoUrls: [...running.photoUrls],
            names: [...running.names],
          });

          if (matched) {
            if (matched.profileId) running.profileIds.unshift(matched.profileId);
            if (matched.photoId) running.photoIds.unshift(matched.photoId);
            if (matched.portraitUrl) running.photoUrls.unshift(matched.portraitUrl);
            if (matched.name) running.names.unshift(matched.name);
          }
        }
      } finally {
        if (!cancelled) {
          setBatchMatching(false);
        }
      }
    };

    void runBatch();
    return () => {
      cancelled = true;
    };
  }, [pendingBatchMatch, onConsumeBatchMatch, players, collectSessionExclusions, handleFetchMatch]);

  const handleTapRedInformation = async (player: PartnerPlayer) => {
    const partner = resultsRef.current[player.id]?.partner;
    if (!partner || unlockingPlayerId) return;

    if (partner.unlockedSecret) {
      return;
    }

    setSecretNoticeByPlayer((prev) => {
      const copy = { ...prev };
      delete copy[player.id];
      return copy;
    });

    if (!partner.secretToken) {
      setSecretNoticeByPlayer((prev) => ({
        ...prev,
        [player.id]: 'Draw a new match to unlock Red Information.',
      }));
      return;
    }

    setUnlockingPlayerId(player.id);
    try {
      // Structured Ad Gate Hook: insert Google AdMob Rewarded Ad here later
      const gateOutcome = await runRewardedGateBeforeSecretReveal();
      if (!gateOutcome.rewarded) {
        setSecretNoticeByPlayer((prev) => ({
          ...prev,
          [player.id]: gateOutcome.reason || 'Complete the step to reveal Red Information.',
        }));
        return;
      }

      const { secretInfo, secretInfoBn } = await revealPartnerSecret(partner.secretToken, true);
      onSaveUnlockedSecret(player.id, secretInfo, secretInfoBn);
    } catch (err) {
      setSecretNoticeByPlayer((prev) => ({
        ...prev,
        [player.id]:
          err instanceof Error ? err.message : 'Unable to reveal Red Information right now.',
      }));
    } finally {
      setUnlockingPlayerId(null);
    }
  };

  if (!activePlayer) return null;

  const displayPortraitUrl =
    activeResult?.hasPhoto && (activeResult.cachedPortraitUrl || activeResult.portraitUrl)
      ? activeResult.cachedPortraitUrl || activeResult.portraitUrl || ''
      : '';
  const hasLoadedRealPhoto = Boolean(
    displayPortraitUrl &&
      activeResult?.portraitUrl &&
      !failedImageUrl[activeResult.portraitUrl]
  );
  const partnerGender =
    activeResult?.gender ?? (activePlayer.gender === 'MALE' ? 'FEMALE' : 'MALE');

  const nextIndex = (safeActiveIndex + 1) % players.length;
  const nextPlayer = players[nextIndex];

  const infoCopy = activeResult
    ? buildCohesiveInformationCopy(activeResult, partnerGender, infoLang)
    : null;

  const isSecretRevealed = Boolean(activeResult?.unlockedSecret);
  const shownSecretText =
    activeResult?.unlockedSecret
      ? secretLang === 'bn'
        ? activeResult.unlockedSecretBn || activeResult.unlockedSecret
        : activeResult.unlockedSecret
      : '';

  const tabGridClass =
    players.length === 1
      ? 'grid-cols-1'
      : players.length === 2
        ? 'grid-cols-2'
        : players.length === 3
          ? 'grid-cols-3'
          : 'grid-cols-2 sm:grid-cols-5';

  return (
    <main className="min-h-dvh flex flex-col px-4 py-6 sm:py-8 animate-panel-enter">
      <div className="mx-auto w-full max-w-2xl flex-1 flex flex-col space-y-5">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onGoToSetup(safeActiveIndex)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-white/85 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Players ({players.length})</span>
          </button>

          <p className="text-xs font-extrabold uppercase tracking-widest text-rose-600">
            Life Partner Choose
          </p>

          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-white/85 border border-white px-3.5 text-sm font-bold text-slate-700 btn-gem-soft"
          >
            <Home className="w-4 h-4" />
            <span>Modes</span>
          </button>
        </div>

        {/* Dynamic 1..10 Player Switcher Tabs */}
        <div
          className={`grid ${tabGridClass} gap-2`}
          role="tablist"
          aria-label="Player results"
        >
          {players.map((p, idx) => {
            const isCurrent = idx === safeActiveIndex;
            const pColor = PLAYER_COLORS[idx % PLAYER_COLORS.length];
            const hasResult = Boolean(results[p.id]);
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => onSelectPlayerTab(idx)}
                className={`min-h-[44px] rounded-2xl px-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  isCurrent
                    ? 'btn-gem'
                    : 'bg-white/85 border border-white text-slate-700 btn-gem-soft'
                }`}
                style={
                  isCurrent
                    ? { backgroundColor: pColor.hex, color: pColor.textOnAccent }
                    : undefined
                }
              >
                <span className="truncate">{p.label}</span>
                {p.gender && (
                  <span
                    className={`text-[10px] font-semibold ${
                      isCurrent ? 'opacity-90' : 'text-slate-400'
                    }`}
                  >
                    ({p.gender === 'MALE' ? 'M' : 'F'})
                  </span>
                )}
                {hasResult && (
                  <Heart className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Main Result Stage */}
        <section className="rounded-[32px] gem-panel border border-white/95 p-5 sm:p-7 space-y-6">
          {/* Pre-reveal / No Gender State */}
          {!activeResult && !isLoading && (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center">
                {activeError?.isOffline ? (
                  <WifiOff className="w-8 h-8" />
                ) : (
                  <Sparkles className="w-8 h-8" />
                )}
              </div>

              {!activePlayer.gender ? (
                <>
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      {activePlayer.label}&apos;s Turn
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-slate-600 max-w-sm mx-auto">
                      Select Male or Female for {activePlayer.label} to reveal a random life
                      partner match.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToSetup(safeActiveIndex)}
                    className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-lg btn-gem"
                  >
                    Select {activePlayer.label} Gender
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      Ready for {activePlayer.label}?
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-slate-600 max-w-sm mx-auto">
                      Tap below to reveal a random fictional{' '}
                      {activePlayer.gender === 'MALE' ? 'female' : 'male'} partner profile.
                    </p>
                  </div>

                  {activeError ? (
                    <div
                      className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-left space-y-3"
                      role="alert"
                    >
                      <p className="text-xs sm:text-sm font-bold text-rose-800">
                        {activeError.message}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleFetchMatch(activePlayer)}
                          className="min-h-[44px] flex-1 rounded-xl bg-rose-600 text-white font-bold text-sm btn-gem px-4"
                        >
                          Try Again
                        </button>
                        {onSwitchToLocalGame && (
                          <button
                            type="button"
                            onClick={onSwitchToLocalGame}
                            className="min-h-[44px] flex-1 rounded-xl bg-white border border-rose-200 text-slate-800 font-bold text-sm btn-gem-soft px-4"
                          >
                            Play Local Game (Offline)
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleFetchMatch(activePlayer)}
                      className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 text-white font-extrabold text-lg btn-gem inline-flex items-center justify-center gap-2"
                    >
                      <Heart className="w-5 h-5 fill-current" />
                      <span>Find My Life Partner</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-9 h-9 text-rose-500 animate-spin mx-auto" />
              <p className="text-base font-extrabold text-slate-800">
                Finding {activePlayer.label}&apos;s fictional life partner...
              </p>
              <p className="text-xs font-medium text-slate-500">
                Fictional profile pool · Entertainment purposes only
              </p>
            </div>
          )}

          {/* Partner Result: Photo + ONLY 2 Main Sections (1. INFORMATION Box, 2. RED INFORMATION Bar) */}
          {activeResult && infoCopy && !isLoading && (
            <div className="space-y-6 animate-panel-enter">
              {activeError && (
                <div
                  className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3"
                  role="alert"
                >
                  <p className="text-xs font-bold text-rose-800">{activeError.message}</p>
                  <button
                    type="button"
                    onClick={() => void handleFetchMatch(activePlayer)}
                    className="min-h-[40px] rounded-xl bg-rose-600 text-white font-bold text-xs px-3 shrink-0"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Real Partner Photo (or Clean Placeholder when unlinked) */}
              <div className="mx-auto max-w-[300px] sm:max-w-[320px] space-y-2">
                <div className="aspect-square rounded-[28px] overflow-hidden border-2 border-rose-200 bg-slate-100 shadow-lg">
                  {hasLoadedRealPhoto ? (
                    <img
                      src={displayPortraitUrl}
                      alt={
                        infoLang === 'bn'
                          ? 'গেম পুলের এলোমেলো বাস্তব ছবি'
                          : 'Random real portrait from active game pool'
                      }
                      referrerPolicy="no-referrer"
                      onError={() => {
                        if (activeResult.portraitUrl) {
                          setFailedImageUrl((prev) => ({
                            ...prev,
                            [activeResult.portraitUrl!]: true,
                          }));
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : activeResult.hasPhoto && activeResult.portraitUrl ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-2">
                      <WifiOff className="w-7 h-7 text-slate-400" />
                      <p className="text-xs font-bold text-slate-600">
                        {infoLang === 'bn' ? 'ছবি লোড করা যায়নি' : 'Real photo failed to load'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleFetchMatch(activePlayer)}
                        className="min-h-[40px] rounded-xl bg-rose-600 text-white font-bold text-xs px-3"
                      >
                        {infoLang === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry Photo'}
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-slate-50 to-rose-50/40">
                      <div className="w-36 h-36 rounded-3xl overflow-hidden shadow-inner">
                        <DefaultAvatarSvg gender={partnerGender} className="w-full h-full" />
                      </div>
                      <p className="mt-3 text-xs font-bold text-slate-600">
                        {infoLang === 'bn'
                          ? 'এখনও কোনো ছবি যুক্ত করা হয়নি'
                          : 'Photo not uploaded yet'}
                      </p>
                    </div>
                  )}
                </div>

                <p className="text-[11px] font-semibold text-center text-slate-500">
                  {hasLoadedRealPhoto
                    ? infoLang === 'bn'
                      ? 'এলোমেলো বাস্তব ছবি · শুধুই গেমের বিনোদনের জন্য'
                      : 'Random Real Photo · Just for Fun'
                    : infoLang === 'bn'
                      ? 'কাল্পনিক গেম চরিত্র · শুধুই বিনোদনের জন্য'
                      : 'Fictional Game Character · Just for Fun'}
                </p>
              </div>

              {/* ============================================================
                  SECTION 1 — ONE LARGE ATTRACTIVE INFORMATION BOX
                 ============================================================ */}
              <article
                className="rounded-3xl bg-gradient-to-b from-white via-rose-50/25 to-white border border-rose-200/85 shadow-md shadow-rose-950/5 p-5 sm:p-6 space-y-4"
                aria-label="Partner fictional information"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-rose-700">
                    INFORMATION
                  </h2>

                  <button
                    type="button"
                    onClick={toggleInfoLang}
                    aria-label={
                      infoLang === 'en'
                        ? 'Switch information language to Bengali'
                        : 'Switch information language to English'
                    }
                    className={`min-h-[34px] min-w-[46px] px-3 rounded-xl text-xs font-extrabold tracking-wider border transition-colors ${
                      infoLang === 'en'
                        ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                        : 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    {infoLang === 'en' ? 'EN' : 'BN'}
                  </button>
                </div>

                <div className="h-px bg-rose-200/70" />

                <div
                  lang={infoLang}
                  className="space-y-3.5 text-left text-[15px] sm:text-base leading-relaxed text-slate-700 font-medium"
                >
                  <p>
                    <strong className="font-extrabold text-slate-900 text-lg sm:text-xl">
                      {infoCopy.leadName}
                    </strong>{' '}
                    <span className="text-sm font-bold text-rose-700 tabular-nums">
                      ({infoCopy.leadMeta})
                    </span>{' '}
                    — {infoCopy.introText}
                  </p>

                  {infoCopy.lifestyleParagraph && <p>{infoCopy.lifestyleParagraph}</p>}

                  {infoCopy.relationshipParagraph && (
                    <p className="text-slate-800">{infoCopy.relationshipParagraph}</p>
                  )}

                  <p className="pt-1 text-xs text-slate-500 leading-relaxed">
                    {infoCopy.disclaimerLine}
                  </p>
                </div>
              </article>

              {/* ============================================================
                  SECTION 2 — GUARDIAN-STYLE RED INFORMATION BAR & SECRET REVEAL
                 ============================================================ */}
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={isUnlockingSecret}
                  onClick={() => void handleTapRedInformation(activePlayer)}
                  aria-expanded={isSecretRevealed}
                  aria-label="Reveal Red Information"
                  className="red-info-bar w-full min-h-[64px] rounded-2xl px-4 py-3 flex items-center justify-center gap-3 text-white disabled:opacity-75 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400/70"
                >
                  <span className="red-info-bar-sweep" aria-hidden="true" />

                  <span
                    className="hidden xs:flex items-center gap-1 opacity-80 shrink-0"
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-2.5 rounded-full bg-red-200/80" />
                    <span className="w-1.5 h-3.5 rounded-full bg-red-100/90" />
                    <span className="w-6 h-0.5 rounded-full bg-gradient-to-r from-red-200/40 to-white" />
                  </span>

                  <span className="relative z-10 inline-flex items-center justify-center gap-2 font-black text-base sm:text-lg tracking-[0.22em] uppercase drop-shadow-[0_2px_6px_rgba(69,10,10,0.85)]">
                    {isUnlockingSecret && (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    )}
                    <span>RED INFORMATION</span>
                  </span>

                  <span
                    className="hidden xs:flex items-center gap-1 opacity-80 shrink-0"
                    aria-hidden="true"
                  >
                    <span className="w-6 h-0.5 rounded-full bg-gradient-to-l from-red-200/40 to-white" />
                    <span className="w-1.5 h-3.5 rounded-full bg-red-100/90" />
                    <span className="w-1.5 h-2.5 rounded-full bg-red-200/80" />
                  </span>
                </button>

                {activeSecretNotice && (
                  <p className="text-center text-xs font-bold text-rose-700" role="status">
                    {activeSecretNotice}
                  </p>
                )}

                {/* Revealed ONLY after tapping RED INFORMATION */}
                {isSecretRevealed && shownSecretText && (
                  <article
                    className="rounded-3xl bg-gradient-to-b from-red-50 via-rose-50/75 to-white border-2 border-red-300/90 shadow-lg shadow-red-600/10 p-5 sm:p-6 space-y-3.5 animate-panel-enter"
                    aria-label="Partner fictional secret information"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-red-700">
                        SECRET INFORMATION
                      </h3>

                      <button
                        type="button"
                        onClick={toggleSecretLang}
                        aria-label={
                          secretLang === 'en'
                            ? 'Switch secret language to Bengali'
                            : 'Switch secret language to English'
                        }
                        className={`min-h-[34px] min-w-[46px] px-3 rounded-xl text-xs font-extrabold tracking-wider border transition-colors ${
                          secretLang === 'en'
                            ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                            : 'bg-red-600 border-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {secretLang === 'en' ? 'EN' : 'BN'}
                      </button>
                    </div>

                    <div className="h-px bg-red-200/80" />

                    <p
                      lang={secretLang}
                      className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed text-left"
                    >
                      {shownSecretText}
                    </p>

                    <p className="text-xs font-medium text-slate-500 text-left">
                      {secretLang === 'bn'
                        ? 'শুধুমাত্র বিনোদনের জন্য কাল্পনিক গোপন তথ্য — কোনো বাস্তব মানুষের ব্যক্তিগত তথ্য নয়।'
                        : 'Fictional game secret for fun only — never real private information about any real person.'}
                    </p>
                  </article>
                )}
              </div>

              {/* Match & Switch Player Actions */}
              <div
                className={`grid grid-cols-1 ${
                  players.length > 1 ? 'sm:grid-cols-2' : ''
                } gap-3 pt-1`}
              >
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleFetchMatch(activePlayer)}
                  className="min-h-[52px] rounded-2xl bg-white border border-slate-200 text-slate-800 font-extrabold text-sm btn-gem-soft inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-rose-600" />
                  <span>Find Another Match</span>
                </button>

                {players.length > 1 && nextPlayer && (
                  <button
                    type="button"
                    onClick={() => onSelectPlayerTab(nextIndex)}
                    className="min-h-[52px] rounded-2xl bg-slate-900 text-white font-extrabold text-sm btn-gem inline-flex items-center justify-center gap-2"
                  >
                    <span>
                      {results[nextPlayer.id]
                        ? `View ${nextPlayer.label}`
                        : `Next: ${nextPlayer.label}`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Bottom Privacy Action */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onClearAllData}
            className="w-full min-h-[44px] rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Session Data</span>
          </button>
        </div>
      </div>
    </main>
  );
}
