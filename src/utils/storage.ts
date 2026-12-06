import { UserPreferences } from '../types';
import { normalizeMuezzinId } from '../data/adhanMuezzins';

const STORAGE_KEY = 'iqama_user_preferences_v2';
const CUSTOM_MOSQUES_KEY = 'iqama_custom_mosques_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  selectedCityId: 'ouargla',
  customCoords: null,
  useGps: false,
  methodId: 'algeria',
  autoMethodSelection: true,
  asrMethod: 'standard',
  hijriOffset: 0,
  timeFormat: '24h',
  iqamaOffsets: {
    fajr: 25,
    sunrise: 0,
    dhuhr: 20,
    asr: 20,
    maghrib: 15,
    isha: 20,
  },
  notificationEnabled: false,
  advanceReminderMinutes: 10,
  adhkarMorningReminderEnabled: false,
  adhkarEveningReminderEnabled: false,
  sunriseReminderEnabled: false,
  adhkarMorningReminderOffset: 10,
  adhkarEveningReminderOffset: 10,
  sunriseReminderOffset: 0,
  adhanSound: 'qatami',
  adhanVolume: 100,
  stopAdhanOnFlip: false,
  stopAdhanOnShake: false,
  vibrate: true,
  silentInPrayer: true,
  prayerAlarmToggles: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  autoSilent: {
    enabled: true,
    radiusMeters: 100, // 100 meters geofence around mosque
    durationMinutes: 35, // 35 min silent window after prayer starts
    onlyDuringPrayerTimes: true,
    mode: 'vibrate',
  },
  customMosques: [],
  prayerLogs: {},
};

function loadPersistedCustomMosques(fallback: unknown): unknown {
  let nativeMosques: unknown = null;
  let localMosques: unknown = null;

  try {
    const native = (window as any).AndroidNative;
    if (typeof native?.loadCustomMosques === 'function') {
      const raw = native.loadCustomMosques();
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) nativeMosques = parsed;
      }
    }
  } catch {
    // Continue to the browser copy if the native value is unavailable or malformed.
  }

  try {
    const separateMosques = localStorage.getItem(CUSTOM_MOSQUES_KEY);
    if (separateMosques) {
      const parsed = JSON.parse(separateMosques);
      if (Array.isArray(parsed)) localMosques = parsed;
    }
  } catch {
    // Continue to the preferences copy if the dedicated browser value is malformed.
  }

  // A valid but empty native array must not hide a populated browser backup.
  if (Array.isArray(nativeMosques) && nativeMosques.length > 0) return nativeMosques;
  if (Array.isArray(localMosques) && localMosques.length > 0) return localMosques;
  if (Array.isArray(nativeMosques)) return nativeMosques;
  if (Array.isArray(localMosques)) return localMosques;
  return fallback;
}

export function loadUserPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const savedMosques = loadPersistedCustomMosques([]);
      return { ...DEFAULT_PREFERENCES, customMosques: Array.isArray(savedMosques) ? savedMosques : [] };
    }
    const parsed = JSON.parse(raw);
    const persistedMosques = loadPersistedCustomMosques(parsed.customMosques);
    const normalizedAdhanSound = parsed.adhanSound
      ? normalizeMuezzinId(parsed.adhanSound)
      : DEFAULT_PREFERENCES.adhanSound;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      adhanSound: normalizedAdhanSound,
      adhanVolume: Math.max(0, Math.min(100, Number(parsed.adhanVolume ?? DEFAULT_PREFERENCES.adhanVolume) || 0)),
      iqamaOffsets: {
        ...DEFAULT_PREFERENCES.iqamaOffsets,
        ...(parsed.iqamaOffsets || {}),
      },
      prayerAlarmToggles: {
        ...DEFAULT_PREFERENCES.prayerAlarmToggles,
        ...(parsed.prayerAlarmToggles || {}),
      },
      autoSilent: {
        ...DEFAULT_PREFERENCES.autoSilent,
        ...(parsed.autoSilent || {}),
      },
      customMosques: Array.isArray(persistedMosques) ? persistedMosques : [],
      prayerLogs: parsed.prayerLogs || {},
    };
  } catch {
    const savedMosques = loadPersistedCustomMosques([]);
    return { ...DEFAULT_PREFERENCES, customMosques: Array.isArray(savedMosques) ? savedMosques : [] };
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  const customMosquesJson = JSON.stringify(prefs.customMosques || []);
  try {
    const native = (window as any).AndroidNative;
    if (typeof native?.saveCustomMosques === 'function') native.saveCustomMosques(customMosquesJson);
  } catch {
    // Browser storage remains the fallback outside Android.
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    localStorage.setItem(CUSTOM_MOSQUES_KEY, customMosquesJson);
  } catch (err) {
    console.warn('Failed to save preferences to localStorage', err);
  }
}
