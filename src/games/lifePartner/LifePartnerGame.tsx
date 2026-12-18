import { useCallback, useEffect, useState } from 'react';
import { AmbientBackground } from '../../ui/v1/AmbientBackground';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { loadSettings } from '../../utils/storage';
import { DisclaimerScreen } from './components/DisclaimerScreen';
import { PartnerCountScreen } from './components/PartnerCountScreen';
import { PartnerPlayerSetupScreen } from './components/PartnerPlayerSetupScreen';
import { PartnerResultsScreen } from './components/PartnerResultsScreen';
import { LifePartnerGameState, PartnerMatchResult, PartnerPlayer } from './types';
import { deleteSubmittedPlayerPhoto, getTargetPartnerGender } from './utils/partnerApi';
import {
  INITIAL_LIFE_PARTNER_STATE,
  clearLifePartnerState,
  createPartnerPlayers,
  loadLifePartnerState,
  saveLifePartnerState,
} from './utils/storage';

interface LifePartnerGameProps {
  onBackToHub: () => void;
  onSwitchToLocalGame?: () => void;
}

/**
 * Game 2 — Life Partner Choose (ONLINE GAME).
 * Supports 1 to 10 players via a 3D vertical wheel, independent Male/Female setup,
 * cohesive INFORMATION box, and RED INFORMATION secret reveal flow.
 * Completely isolated module & state from Game 1 (Party Guess / Elimination).
 */
export function LifePartnerGame({
  onBackToHub,
  onSwitchToLocalGame,
}: LifePartnerGameProps) {
  const [state, setState] = useState<LifePartnerGameState>(() => loadLifePartnerState());
  const [pendingBatchMatch, setPendingBatchMatch] = useState(false);
  const settings = loadSettings();

  useEffect(() => {
    saveLifePartnerState(state);
  }, [state]);

  const tap = () => {
    playTapSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 12);
  };

  const wheelTick = () => {
    playTapSound(settings.soundEnabled);
    triggerHaptic(settings.vibrationEnabled, 8);
  };

  const hasSavedSession =
    state.players.some(
      (p) => p.gender !== null || Boolean(p.suppliedPhotoDataUrl) || Boolean(p.submittedPhotoId)
    ) || Object.keys(state.results).length > 0;

  const handleAcceptAndStart = () => {
    tap();
    setState((prev) => ({
      ...prev,
      screen: 'PLAYER_COUNT',
    }));
  };

  const handleResumeSaved = () => {
    tap();
    const hasAnyResult = Object.keys(state.results).length > 0;
    const hasAnyGender = state.players.some((p) => p.gender !== null);
    setState((prev) => ({
      ...prev,
      screen: hasAnyResult ? 'RESULTS' : hasAnyGender ? 'SETUP' : 'PLAYER_COUNT',
    }));
  };

  const handleConfirmPlayerCount = (count: number) => {
    tap();
    setState((prev) => {
      const nextPlayers = createPartnerPlayers(count, prev.players);
      const validIds = new Set(nextPlayers.map((p) => p.id));
      const prunedResults: Record<string, PartnerMatchResult> = {};
      for (const [playerId, match] of Object.entries(prev.results)) {
        if (validIds.has(playerId)) {
          prunedResults[playerId] = match;
        }
      }
      return {
        ...prev,
        selectedPlayerCount: nextPlayers.length,
        activePlayerIndex: 0,
        players: nextPlayers,
        results: prunedResults,
        screen: 'SETUP',
      };
    });
  };

  const handleSelectPlayerTab = (index: number) => {
    tap();
    setState((prev) => ({
      ...prev,
      activePlayerIndex: Math.max(0, Math.min(prev.players.length - 1, index)),
    }));
  };

  const handleUpdatePlayer = (index: number, patch: Partial<PartnerPlayer>) => {
    setState((prev) => {
      const nextPlayers = prev.players.map((p, idx) =>
        idx === index ? { ...p, ...patch } : p
      );
      const targetPlayer = prev.players[index];
      let nextResults = prev.results;

      if (targetPlayer && patch.gender && prev.results[targetPlayer.id]) {
        const expectedPartnerGender = getTargetPartnerGender(patch.gender);
        if (prev.results[targetPlayer.id].partner.gender !== expectedPartnerGender) {
          const copy = { ...prev.results };
          delete copy[targetPlayer.id];
          nextResults = copy;
        }
      }

      return {
        ...prev,
        players: nextPlayers,
        results: nextResults,
      };
    });
  };

  const handleStartGame = () => {
    tap();
    setPendingBatchMatch(true);
    setState((prev) => ({
      ...prev,
      activePlayerIndex: 0,
      screen: 'RESULTS',
    }));
  };

  const handleConsumeBatchMatch = useCallback(() => {
    setPendingBatchMatch(false);
  }, []);

  const handleSaveResult = useCallback((playerId: string, result: PartnerMatchResult) => {
    setState((prev) => ({
      ...prev,
      results: {
        ...prev.results,
        [playerId]: result,
      },
    }));
  }, []);

  const handleSaveUnlockedSecret = useCallback(
    (playerId: string, secretInfo: string, secretInfoBn: string) => {
      setState((prev) => {
        const existing = prev.results[playerId];
        if (!existing) return prev;
        return {
          ...prev,
          results: {
            ...prev.results,
            [playerId]: {
              ...existing,
              partner: {
                ...existing.partner,
                unlockedSecret: secretInfo,
                unlockedSecretBn: secretInfoBn,
              },
            },
          },
        };
      });
    },
    []
  );

  const handleGoToSetup = useCallback((index = 0) => {
    setPendingBatchMatch(false);
    setState((prev) => ({
      ...prev,
      activePlayerIndex: Math.max(0, Math.min(prev.players.length - 1, index)),
      screen: 'SETUP',
    }));
  }, []);

  const handleClearAllData = () => {
    tap();
    setPendingBatchMatch(false);
    for (const p of state.players) {
      if (p.submittedPhotoId && p.submittedDeleteToken) {
        void deleteSubmittedPlayerPhoto(p.submittedPhotoId, p.submittedDeleteToken).catch(() => {});
      }
    }
    clearLifePartnerState();
    setState(INITIAL_LIFE_PARTNER_STATE);
  };

  return (
    <div className="relative min-h-dvh flex flex-col text-slate-900">
      <AmbientBackground accentHex="#EC4899" />

      {state.screen === 'DISCLAIMER' && (
        <DisclaimerScreen
          hasSavedSession={hasSavedSession}
          onAcceptAndStart={handleAcceptAndStart}
          onResumeSaved={handleResumeSaved}
          onClearAllData={handleClearAllData}
          onBackToHub={() => {
            tap();
            onBackToHub();
          }}
        />
      )}

      {state.screen === 'PLAYER_COUNT' && (
        <PartnerCountScreen
          initialCount={state.selectedPlayerCount}
          onConfirmCount={handleConfirmPlayerCount}
          onTick={wheelTick}
          onBack={() => {
            tap();
            setState((prev) => ({ ...prev, screen: 'DISCLAIMER' }));
          }}
        />
      )}

      {state.screen === 'SETUP' && (
        <PartnerPlayerSetupScreen
          players={state.players}
          onUpdatePlayer={handleUpdatePlayer}
          onStartGame={handleStartGame}
          onBack={() => {
            tap();
            setState((prev) => ({ ...prev, screen: 'PLAYER_COUNT' }));
          }}
        />
      )}

      {state.screen === 'RESULTS' && (
        <PartnerResultsScreen
          players={state.players}
          activeIndex={state.activePlayerIndex}
          results={state.results}
          pendingBatchMatch={pendingBatchMatch}
          onConsumeBatchMatch={handleConsumeBatchMatch}
          onSelectPlayerTab={handleSelectPlayerTab}
          onSaveResult={handleSaveResult}
          onSaveUnlockedSecret={handleSaveUnlockedSecret}
          onGoToSetup={handleGoToSetup}
          onClearAllData={handleClearAllData}
          onBackToHub={() => {
            tap();
            onBackToHub();
          }}
          onSwitchToLocalGame={onSwitchToLocalGame}
        />
      )}
    </div>
  );
}
