import { LifePartnerGameState, PartnerPlayer, PartnerScreenId } from '../types';
import { clearPhotoSessionCache } from './photoCache';

const LIFE_PARTNER_STATE_KEY = 'life_partner_choose_state_v4';
const LIFE_PARTNER_LEGACY_KEYS = [
  'life_partner_choose_state_v3',
  'life_partner_choose_state_v2',
  'life_partner_choose_state_v1',
];
const LIFE_PARTNER_TEMP_PHOTOS_KEY = 'life_partner_temp_photos_v1';

export const MIN_PARTNER_PLAYERS = 1;
export const MAX_PARTNER_PLAYERS = 10;
export const DEFAULT_PARTNER_PLAYERS = 2;

export function clampPartnerPlayerCount(count: number): number {
  if (!Number.isFinite(count)) return DEFAULT_PARTNER_PLAYERS;
  return Math.max(MIN_PARTNER_PLAYERS, Math.min(MAX_PARTNER_PLAYERS, Math.round(count)));
}

export function createPartnerPlayers(
  count: number,
  existing: Partial<PartnerPlayer>[] = []
): PartnerPlayer[] {
  const safeCount = clampPartnerPlayerCount(count);
  return Array.from({ length: safeCount }, (_, idx) => {
    const slotNum = idx + 1;
    const prev = existing[idx];
    return {
      id: `lp-player-${slotNum}`,
      index: slotNum,
      label: `Player ${slotNum}`,
      gender: prev?.gender === 'MALE' || prev?.gender === 'FEMALE' ? prev.gender : null,
      suppliedPhotoDataUrl:
        typeof prev?.suppliedPhotoDataUrl === 'string' &&
        prev.suppliedPhotoDataUrl.startsWith('data:image/')
          ? prev.suppliedPhotoDataUrl
          : null,
      poolConsentAccepted: Boolean(prev?.poolConsentAccepted),
      submittedPhotoId: typeof prev?.submittedPhotoId === 'string' ? prev.submittedPhotoId : null,
      submittedDeleteToken:
        typeof prev?.submittedDeleteToken === 'string' ? prev.submittedDeleteToken : null,
    };
  });
}

export const INITIAL_LIFE_PARTNER_STATE: LifePartnerGameState = {
  screen: 'DISCLAIMER',
  selectedPlayerCount: DEFAULT_PARTNER_PLAYERS,
  activePlayerIndex: 0,
  players: createPartnerPlayers(DEFAULT_PARTNER_PLAYERS),
  results: {},
};

function loadTempPhotos(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(LIFE_PARTNER_TEMP_PHOTOS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveTempPhotos(players: PartnerPlayer[]): void {
  try {
    const map: Record<string, string> = {};
    for (const player of players) {
      if (player.suppliedPhotoDataUrl && player.suppliedPhotoDataUrl.startsWith('data:image/')) {
        map[player.id] = player.suppliedPhotoDataUrl;
      }
    }
    if (Object.keys(map).length === 0) {
      sessionStorage.removeItem(LIFE_PARTNER_TEMP_PHOTOS_KEY);
    } else {
      sessionStorage.setItem(LIFE_PARTNER_TEMP_PHOTOS_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLifePartnerState(): LifePartnerGameState {
  try {
    const raw = sessionStorage.getItem(LIFE_PARTNER_STATE_KEY);
    if (!raw) return INITIAL_LIFE_PARTNER_STATE;
    const parsed = JSON.parse(raw) as Partial<LifePartnerGameState>;
    if (!parsed || typeof parsed.screen !== 'string') {
      return INITIAL_LIFE_PARTNER_STATE;
    }

    const tempPhotos = loadTempPhotos();
    const rawPlayers = Array.isArray(parsed.players) ? parsed.players : [];
    const safeCount = clampPartnerPlayerCount(
      typeof parsed.selectedPlayerCount === 'number'
        ? parsed.selectedPlayerCount
        : rawPlayers.length || DEFAULT_PARTNER_PLAYERS
    );

    const players = createPartnerPlayers(
      safeCount,
      rawPlayers.map((p, idx) => {
        const id = `lp-player-${idx + 1}`;
        return {
          ...p,
          id,
          suppliedPhotoDataUrl: tempPhotos[id] ?? null,
        };
      })
    );

    let screen: PartnerScreenId = 'DISCLAIMER';
    if (
      parsed.screen === 'PLAYER_COUNT' ||
      parsed.screen === 'SETUP' ||
      parsed.screen === 'RESULTS'
    ) {
      screen = parsed.screen;
    }

    const rawActiveIdx =
      typeof parsed.activePlayerIndex === 'number' ? Math.round(parsed.activePlayerIndex) : 0;
    const activePlayerIndex = Math.max(0, Math.min(players.length - 1, rawActiveIdx));

    return {
      screen,
      selectedPlayerCount: safeCount,
      activePlayerIndex,
      players,
      results: parsed.results && typeof parsed.results === 'object' ? parsed.results : {},
    };
  } catch {
    return INITIAL_LIFE_PARTNER_STATE;
  }
}

export function saveLifePartnerState(state: LifePartnerGameState): void {
  try {
    saveTempPhotos(state.players);

    // Strip raw personal photo data URLs before persisting state metadata
    const sanitizedPlayers = state.players.map((p) => ({
      ...p,
      suppliedPhotoDataUrl: null,
    }));

    sessionStorage.setItem(
      LIFE_PARTNER_STATE_KEY,
      JSON.stringify({
        ...state,
        players: sanitizedPlayers,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLifePartnerState(): void {
  try {
    sessionStorage.removeItem(LIFE_PARTNER_STATE_KEY);
    sessionStorage.removeItem(LIFE_PARTNER_TEMP_PHOTOS_KEY);
    for (const key of LIFE_PARTNER_LEGACY_KEYS) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    }
    clearPhotoSessionCache();
  } catch {
    // Ignore errors
  }
}
