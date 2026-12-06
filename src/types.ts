export type PrayerId = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerStatus = 'passed' | 'current' | 'next' | 'upcoming';

export interface PrayerItem {
  id: PrayerId;
  nameAr: string;
  nameEn: string;
  time: Date;
  timeFormatted: string; // "05:14"
  iqamaMinutes: number;
  iqamaFormatted: string; // "05:39"
  status: PrayerStatus;
  isPrayer: boolean; // false for sunrise
}

export interface CalculationMethod {
  id: string;
  nameAr: string;
  nameEn: string;
  country: string;
  authorityAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaInterval?: number; // minutes after maghrib (e.g. 90 for Umm Al-Qura)
  description: string;
}

export type AsrJuristicMethod = 'standard' | 'hanafi'; // standard = Shafi'i, Maliki, Hanbali (shadow 1x), hanafi = shadow 2x

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  countryCode: string;
  lat: number;
  lng: number;
  timezone: string;
  recommendedMethodId: string;
}

export type BuiltInAdhanId =
  | 'makkah_haram'
  | 'madinah_haram'
  | 'surayhi_fajr'
  | 'surayhi'
  | 'aqsa_mosque'
  | 'abdulbasit'
  | 'minshawi'
  | 'alafasy'
  | 'essamaheri'
  | 'souilas'
  | 'dossari'
  | 'qazabri'
  | 'qazabri_fajr'
  | 'marrouch'
  | 'qatami'
  | 'qatami_fajr'
  | 'ali_malla'
  | 'ali_malla_fajr'
  | 'bukhari'
  | 'khalil_amin'
  | 'alafasy_full'
  | 'alafasy_fajr'
  | 'ismail'
  | 'hussary'
  | 'shuaisha'
  | 'naina'
  | 'naina_fajr'
  | 'banna'
  | 'maghribi_fajr'
  | 'gholam'
  | 'kassouane'
  | 'idaani_sharqi'
  | 'idaani_maghribi'
  | 'idaani_fajr'
  | 'algeria'
  | 'makkah'
  | 'madinah'
  | 'aqsa'
  | 'cairo'
  | 'refaat'
  | 'chime'
  | 'beep'
  | 'silent'
  | 'custom';

export type AdhanSoundType = BuiltInAdhanId | string;

export interface AutoSilentSettings {
  enabled: boolean;
  radiusMeters: number; // e.g. 100m
  durationMinutes: number; // minutes phone stays silent from Adhan time (e.g. 35m)
  onlyDuringPrayerTimes: boolean;
  mode: 'silent' | 'vibrate';
}

export interface CustomMosque {
  id: string;
  nameAr: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  addressAr?: string;
  hasJumuah: boolean;
  hasWomenSection: boolean;
  hasParking: boolean;
  autoSilentEnabled: boolean;
  createdAt: string;
}

export interface ActiveSilentStatus {
  isSilentActive: boolean;
  mosqueName: string | null;
  distanceMeters: number | null;
  enteredAtTimeFormatted: string | null;
  restoreAtTimeFormatted: string | null;
}

export interface PrayerLogRecord {
  date: string; // YYYY-MM-DD
  prayersCompleted: Partial<Record<PrayerId, boolean>>;
}

export interface UserPreferences {
  selectedCityId: string;
  customCoords: { lat: number; lng: number; cityName: string; countryName?: string; countryCode?: string } | null;
  useGps: boolean;
  methodId: string;
  autoMethodSelection: boolean;
  asrMethod: AsrJuristicMethod;
  hijriOffset: number; // e.g. -2 to +2
  timeFormat: '12h' | '24h';
  iqamaOffsets: Record<PrayerId, number>; // in minutes
  notificationEnabled: boolean;
  advanceReminderMinutes: number; // 0 = at adhan, 5, 10, 15
  adhanSound: AdhanSoundType;
  /** Global Adhan playback volume, from 0 to 100 percent. */
  adhanVolume: number;
  stopAdhanOnFlip?: boolean;
  stopAdhanOnShake?: boolean;
  iqamaSoundEnabled?: boolean; // Play the bundled iqama recording when enabled
  adhkarMorningReminderEnabled: boolean;
  adhkarEveningReminderEnabled: boolean;
  sunriseReminderEnabled: boolean;
  adhkarMorningReminderOffset: number; // minutes after Fajr
  adhkarEveningReminderOffset: number; // minutes after Asr
  sunriseReminderOffset: number; // minutes before sunrise
  prayerAdhans?: Partial<Record<PrayerId, string>>;
  customAdhanAudio?: { name: string; dataUrl: string } | null;
  vibrate: boolean;
  silentInPrayer: boolean;
  prayerAlarmToggles: Record<PrayerId, boolean>;
  autoSilent: AutoSilentSettings;
  customMosques: CustomMosque[];
  prayerLogs: Record<string, Partial<Record<PrayerId, boolean>>>;
}

export interface HijriDateInfo {
  day: number;
  month: number;
  monthNameAr: string;
  year: number;
  formatted: string; // "12 شوال 1448 هـ"
}

export interface Mosque {
  id: string;
  nameAr: string;
  distanceMeters: number;
  lat: number;
  lng: number;
  addressAr?: string;
  hasJumuah: boolean;
  hasWomenSection: boolean;
  hasParking: boolean;
  isCustom?: boolean;
}

export interface SurahSummary {
  number: number;
  nameAr: string;
  nameEn: string;
  englishTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

export interface Ayah {
  number: number;
  numberInSurah: number;
  textAr: string;
  audioUrl?: string;
  juz?: number;
  hizbQuarter?: number;
  /** Standard Madinah Mushaf page number (1–604), supplied by the Quran data source. */
  page?: number;
}
