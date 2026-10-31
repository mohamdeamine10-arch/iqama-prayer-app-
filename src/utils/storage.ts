import { UserPreferences } from '../types';
import { normalizeMuezzinId } from '../data/adhanMuezzins';

const STORAGE_KEY = 'iqama_user_preferences_v2';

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
  adhanSound: 'makkah_haram',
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
  },
  customMosques: [],
  prayerLogs: {},
};

export function loadUserPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    const normalizedAdhanSound = parsed.adhanSound
      ? normalizeMuezzinId(parsed.adhanSound)
      : DEFAULT_PREFERENCES.adhanSound;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      adhanSound: normalizedAdhanSound,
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
      customMosques: Array.isArray(parsed.customMosques) ? parsed.customMosques : [],
      prayerLogs: parsed.prayerLogs || {},
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Failed to save preferences to localStorage', err);
  }
}
