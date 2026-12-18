export interface RewardedAdConfig {
  androidAppId: string | null;
  rewardedAdUnitId: string | null;
  isConfigured: boolean;
}

export type RewardedAdMode = 'native_admob' | 'dev_preview' | 'unavailable';

export interface RewardedAdOutcome {
  rewarded: boolean;
  mode: RewardedAdMode;
  reason?: string;
}

export type RewardedAdEnvironment =
  | { kind: 'native_admob'; adUnitId: string }
  | { kind: 'dev_preview' }
  | { kind: 'unavailable'; reason: string };

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<unknown>;
  prepareRewardVideoAd?: (options: { adId: string; isTesting?: boolean }) => Promise<unknown>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | boolean | void>;
}

interface AndroidAdMobBridge {
  showRewardedAd?: (adUnitId: string) => Promise<boolean> | boolean;
}

interface WindowWithAdMob extends Window {
  Capacitor?: {
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
  AndroidAdMobBridge?: AndroidAdMobBridge;
}

function readOptionalEnv(value: string | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Reads optional Google AdMob IDs from Vite build-time environment variables.
 * Never embeds hard-coded or fake AdMob IDs.
 */
export function getRewardedAdConfig(): RewardedAdConfig {
  const env = import.meta.env as Record<string, string | undefined>;
  const androidAppId = readOptionalEnv(env.VITE_ADMOB_ANDROID_APP_ID);
  const rewardedAdUnitId = readOptionalEnv(env.VITE_ADMOB_REWARDED_AD_UNIT_ID);
  return {
    androidAppId,
    rewardedAdUnitId,
    isConfigured: Boolean(rewardedAdUnitId),
  };
}

export function detectNativeAdMobBridge(): {
  capacitorPlugin: CapacitorAdMobPlugin | null;
  androidBridge: AndroidAdMobBridge | null;
} {
  if (typeof window === 'undefined') {
    return { capacitorPlugin: null, androidBridge: null };
  }
  const win = window as WindowWithAdMob;
  const capacitorPlugin = win.Capacitor?.Plugins?.AdMob ?? null;
  const androidBridge =
    win.AndroidAdMobBridge && typeof win.AndroidAdMobBridge.showRewardedAd === 'function'
      ? win.AndroidAdMobBridge
      : null;
  return { capacitorPlugin, androidBridge };
}

export function isDevPreviewEnvironment(): boolean {
  if (import.meta.env.DEV) {
    return true;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  const host = window.location.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    return true;
  }
  return /^ais-(dev|pre)-[a-z0-9-]+\.run\.app$/i.test(host);
}

/**
 * Resolves how a rewarded ad should be presented on the current device.
 * - Uses the native Google AdMob bridge when running inside an Android APK/Capacitor shell
 *   with VITE_ADMOB_REWARDED_AD_UNIT_ID configured.
 * - Falls back to an explicit Development Test Ad Preview modal only in local dev / preview.
 * - Reports unavailable honestly in unconfigured production environments.
 */
export function resolveRewardedAdEnvironment(): RewardedAdEnvironment {
  const config = getRewardedAdConfig();
  const { capacitorPlugin, androidBridge } = detectNativeAdMobBridge();

  if ((capacitorPlugin || androidBridge) && config.rewardedAdUnitId) {
    return {
      kind: 'native_admob',
      adUnitId: config.rewardedAdUnitId,
    };
  }

  if (isDevPreviewEnvironment()) {
    return { kind: 'dev_preview' };
  }

  if (capacitorPlugin || androidBridge) {
    return {
      kind: 'unavailable',
      reason: 'Rewarded ads are not configured for this build yet. Secret remains locked.',
    };
  }

  return {
    kind: 'unavailable',
    reason: 'Rewarded ads require the Android app with AdMob enabled. Secret remains locked.',
  };
}

/**
 * Executes a real rewarded video ad via a native Capacitor AdMob plugin or custom Android WebView bridge.
 * Only returns rewarded: true when the native bridge explicitly confirms reward completion.
 */
export async function showNativeRewardedAd(adUnitId: string): Promise<RewardedAdOutcome> {
  const { capacitorPlugin, androidBridge } = detectNativeAdMobBridge();

  if (capacitorPlugin?.prepareRewardVideoAd && capacitorPlugin?.showRewardVideoAd) {
    try {
      if (typeof capacitorPlugin.initialize === 'function') {
        await capacitorPlugin.initialize();
      }
      await capacitorPlugin.prepareRewardVideoAd({ adId: adUnitId, isTesting: false });
      const result = await capacitorPlugin.showRewardVideoAd();
      const confirmed =
        result === true ||
        (typeof result === 'object' &&
          result !== null &&
          ((typeof result.amount === 'number' && result.amount > 0) ||
            (typeof result.type === 'string' && result.type.trim().length > 0)));

      if (!confirmed) {
        return {
          rewarded: false,
          mode: 'native_admob',
          reason: 'Ad was closed before completion. Watch the full ad to unlock the secret.',
        };
      }
      return { rewarded: true, mode: 'native_admob' };
    } catch {
      return {
        rewarded: false,
        mode: 'native_admob',
        reason: 'Could not load a rewarded ad right now. Please try again shortly.',
      };
    }
  }

  if (androidBridge?.showRewardedAd) {
    try {
      const confirmed = await Promise.resolve(androidBridge.showRewardedAd(adUnitId));
      if (confirmed === true) {
        return { rewarded: true, mode: 'native_admob' };
      }
      return {
        rewarded: false,
        mode: 'native_admob',
        reason: 'Ad was closed before completion. Watch the full ad to unlock the secret.',
      };
    } catch {
      return {
        rewarded: false,
        mode: 'native_admob',
        reason: 'Could not load a rewarded ad right now. Please try again shortly.',
      };
    }
  }

  return {
    rewarded: false,
    mode: 'unavailable',
    reason: 'No native rewarded ad SDK was detected on this device.',
  };
}
