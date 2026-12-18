export type PartnerScreenId = 'DISCLAIMER' | 'PLAYER_COUNT' | 'SETUP' | 'RESULTS';

export type GenderChoice = 'MALE' | 'FEMALE';

export type ProfileLanguage = 'en' | 'bn';

export interface FictionalPartnerProfile {
  profileId: string | null;
  profileSource: 'admin' | 'generated';
  gender: GenderChoice;
  hasPhoto: boolean;
  photoId: string | null;
  portraitUrl: string | null;
  cachedPortraitUrl?: string | null;
  age: number;
  // Separate English fields (default)
  name: string;
  personality: string;
  interests: string[];
  hobby: string;
  favoriteFood: string;
  relationshipStyle: string;
  // Separate Bengali fields
  nameBn: string;
  personalityBn: string;
  interestsBn: string[];
  hobbyBn: string;
  favoriteFoodBn: string;
  relationshipStyleBn: string;
  // Rewarded-ad locked secret fields (both returned ONLY after reward confirmation)
  hasSecret: boolean;
  secretToken: string;
  unlockedSecret?: string | null;
  unlockedSecretBn?: string | null;
  photoSource: string;
  countryMatch: 'exact' | 'pool';
  resolvedCountryCode: string;
  resolvedCountryName: string;
  disclaimer: string;
}

export interface PartnerPlayer {
  id: string;
  index: number;
  label: string;
  gender: GenderChoice | null;
  suppliedPhotoDataUrl?: string | null;
  poolConsentAccepted?: boolean;
  submittedPhotoId?: string | null;
  submittedDeleteToken?: string | null;
}

export interface PartnerMatchResult {
  playerId: string;
  partner: FictionalPartnerProfile;
}

export interface LifePartnerGameState {
  screen: PartnerScreenId;
  selectedPlayerCount: number;
  activePlayerIndex: number;
  players: PartnerPlayer[];
  results: Record<string, PartnerMatchResult>;
}
