export interface DetectedCountry {
  countryCode: string;
  countryName: string;
  detectionSource: 'timezone' | 'locale' | 'default';
}

const TIMEZONE_TO_COUNTRY: Record<string, { code: string; name: string }> = {
  'Asia/Dhaka': { code: 'BD', name: 'Bangladesh' },
  'Asia/Dacca': { code: 'BD', name: 'Bangladesh' },
  'Asia/Kolkata': { code: 'IN', name: 'India' },
  'Asia/Calcutta': { code: 'IN', name: 'India' },
  'Asia/Karachi': { code: 'PK', name: 'Pakistan' },
  'Asia/Kathmandu': { code: 'NP', name: 'Nepal' },
  'Asia/Colombo': { code: 'LK', name: 'Sri Lanka' },
  'Europe/London': { code: 'GB', name: 'United Kingdom' },
  'America/New_York': { code: 'US', name: 'United States' },
  'America/Chicago': { code: 'US', name: 'United States' },
  'America/Denver': { code: 'US', name: 'United States' },
  'America/Los_Angeles': { code: 'US', name: 'United States' },
  'America/Toronto': { code: 'CA', name: 'Canada' },
  'America/Vancouver': { code: 'CA', name: 'Canada' },
  'Australia/Sydney': { code: 'AU', name: 'Australia' },
  'Australia/Melbourne': { code: 'AU', name: 'Australia' },
  'Asia/Dubai': { code: 'AE', name: 'United Arab Emirates' },
  'Asia/Riyadh': { code: 'SA', name: 'Saudi Arabia' },
  'Asia/Kuala_Lumpur': { code: 'MY', name: 'Malaysia' },
  'Asia/Singapore': { code: 'SG', name: 'Singapore' },
};

const REGION_CODE_TO_NAME: Record<string, string> = {
  BD: 'Bangladesh',
  IN: 'India',
  PK: 'Pakistan',
  NP: 'Nepal',
  LK: 'Sri Lanka',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  MY: 'Malaysia',
  SG: 'Singapore',
};

/**
 * Automatically detects the user's most likely country from device timezone and locale settings.
 * Defaults to Bangladesh (BD) when detected as Bangladesh or when device country is unavailable/ambiguous.
 */
export function detectDeviceCountry(): DetectedCountry {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone && TIMEZONE_TO_COUNTRY[timeZone]) {
      const match = TIMEZONE_TO_COUNTRY[timeZone];
      return {
        countryCode: match.code,
        countryName: match.name,
        detectionSource: 'timezone',
      };
    }
  } catch {
    // Ignore Intl errors
  }

  try {
    const languages = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];

    for (const lang of languages) {
      if (!lang) continue;
      const lower = lang.toLowerCase();
      if (lower.startsWith('bn')) {
        return {
          countryCode: 'BD',
          countryName: 'Bangladesh',
          detectionSource: 'locale',
        };
      }

      const parts = lang.split(/[-_]/);
      if (parts.length >= 2) {
        const region = parts[parts.length - 1].toUpperCase();
        if (REGION_CODE_TO_NAME[region]) {
          return {
            countryCode: region,
            countryName: REGION_CODE_TO_NAME[region],
            detectionSource: 'locale',
          };
        }
      }
    }
  } catch {
    // Ignore navigator errors
  }

  return {
    countryCode: 'BD',
    countryName: 'Bangladesh',
    detectionSource: 'default',
  };
}
