export type AdminPhotoGender = 'MALE' | 'FEMALE';
export type AdminPhotoStatus = 'active' | 'disabled';
export type AdminPhotoSourceType = 'admin' | 'player_consent';

export interface AdminPhotoItem {
  id: string;
  gender: AdminPhotoGender;
  countryCode: string;
  storageDriver: 'local' | 'cloudinary';
  storageKey: string;
  previewUrl: string;
  publicUrl: string;
  mimeType: string;
  byteSize: number;
  sourceType: AdminPhotoSourceType;
  status: AdminPhotoStatus;
  consentConfirmed: boolean;
  createdAt: string;
}

export interface AdminPartnerProfile {
  id: string;
  gender: AdminPhotoGender;
  photoId: string | null;
  photoPreviewUrl: string | null;
  photoStatus: AdminPhotoStatus | null;
  name: string;
  nameBn: string;
  age: number;
  personality: string;
  personalityBn: string;
  hobby: string;
  hobbyBn: string;
  favoriteFood: string;
  favoriteFoodBn: string;
  interests: string[];
  interestsBn: string[];
  relationshipStyle: string;
  relationshipStyleBn: string;
  secretInfo: string;
  secretInfoBn: string;
  enManuallyEdited: boolean;
  status: AdminPhotoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPartnerProfilePayload {
  id?: string;
  gender: AdminPhotoGender;
  photoId: string | null;
  name: string;
  nameBn: string;
  age: number;
  personality: string;
  personalityBn: string;
  hobby: string;
  hobbyBn: string;
  favoriteFood: string;
  favoriteFoodBn: string;
  interests: string[];
  interestsBn: string[];
  relationshipStyle: string;
  relationshipStyleBn: string;
  secretInfo: string;
  secretInfoBn: string;
  enManuallyEdited: boolean;
  status: AdminPhotoStatus;
}

export interface AdminProfileTranslationInput {
  nameBn?: string;
  personalityBn?: string;
  hobbyBn?: string;
  favoriteFoodBn?: string;
  interestsBn?: string[] | string;
  relationshipStyleBn?: string;
  secretInfoBn?: string;
}

export interface AdminProfileTranslationResult {
  name?: string;
  personality?: string;
  hobby?: string;
  favoriteFood?: string;
  interests?: string[];
  relationshipStyle?: string;
  secretInfo?: string;
}

export interface AdminDashboardStats {
  totalMale: number;
  totalFemale: number;
  activeMale: number;
  activeFemale: number;
  disabledPhotos: number;
  totalPhotos: number;
  playerSubmittedCount: number;
  totalProfiles: number;
  activeProfiles: number;
  activeMaleProfiles: number;
  activeFemaleProfiles: number;
  recentUploads: AdminPhotoItem[];
}

export interface AdminAuthStatus {
  configuredViaEnv: boolean;
  requiresSetup: boolean;
}

export interface AdminSession {
  username: string;
  token: string;
  expiresAt: string;
}
