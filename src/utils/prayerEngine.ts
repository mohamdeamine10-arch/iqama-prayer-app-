import { CalculationMethod, PrayerId, PrayerItem, PrayerStatus, UserPreferences } from '../types';

export const CALCULATION_METHODS: CalculationMethod[] = [
  {
    id: 'makkah',
    nameAr: 'تقويم أم القرى - مكة المكرمة (وزارة الشؤون الإسلامية)',
    nameEn: 'Umm Al-Qura (Saudi Arabia)',
    country: 'المملكة العربية السعودية',
    authorityAr: 'وزارة الشؤون الإسلامية والدعوة والإرشاد',
    fajrAngle: 18.5,
    ishaInterval: 90, // 90 min after maghrib (120 min during Ramadan)
    description: 'المعيار الرسمي المعتمد في المملكة العربية السعودية ودول الخليج العربي',
  },
  {
    id: 'algeria',
    nameAr: 'وزارة الشؤون الدينية والأوقاف (الجزائر)',
    nameEn: 'Ministry of Religious Affairs (Algeria)',
    country: 'الجمهورية الجزائرية',
    authorityAr: 'وزارة الشؤون الدينية والأوقاف الجزائرية',
    fajrAngle: 18.0,
    ishaAngle: 17.0,
    description: 'المعيار الرسمي المعتمد في الجمهورية الجزائرية الديمقراطية الشعبية',
  },
  {
    id: 'morocco',
    nameAr: 'وزارة الأوقاف والشؤون الإسلامية (المغرب)',
    nameEn: 'Ministry of Habous & Islamic Affairs (Morocco)',
    country: 'المملكة المغربية',
    authorityAr: 'وزارة الأوقاف والشؤون الإسلامية المغربية',
    fajrAngle: 19.0,
    ishaAngle: 17.0,
    description: 'المعيار الرسمي المعتمد في المملكة المغربية',
  },
  {
    id: 'tunisia',
    nameAr: 'وزارة الشؤون الدينية والرصد الجوي (تونس)',
    nameEn: 'Ministry of Religious Affairs (Tunisia)',
    country: 'الجمهورية التونسية',
    authorityAr: 'المعهد الوطني للرصد الجوي ووزارة الشؤون الدينية',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
    description: 'المعيار الرسمي المعتمد في الجمهورية التونسية',
  },
  {
    id: 'egypt',
    nameAr: 'الهيئة المصرية العامة للمساحة ودار الإفتاء',
    nameEn: 'Egyptian General Authority & Dar Al-Ifta',
    country: 'جمهورية مصر العربية',
    authorityAr: 'الهيئة المصرية العامة للمساحة ودار الإفتاء المصرية',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
    description: 'المعيار الرسمي المعتمد في مصر وبلاد الشام وأجزاء من إفريقيا',
  },
  {
    id: 'kuwait',
    nameAr: 'وزارة الأوقاف والشؤون الإسلامية (الكويت)',
    nameEn: 'Ministry of Awqaf (Kuwait)',
    country: 'دولة الكويت',
    authorityAr: 'وزارة الأوقاف والشؤون الإسلامية الكويتية',
    fajrAngle: 18.0,
    ishaAngle: 17.5,
    description: 'المعيار الرسمي المعتمد في دولة الكويت',
  },
  {
    id: 'dubai',
    nameAr: 'الهيئة العامة للشؤون الإسلامية والأوقاف (الإمارات)',
    nameEn: 'General Authority of Islamic Affairs (UAE)',
    country: 'دولة الإمارات العربية المتحدة',
    authorityAr: 'الهيئة العامة للشؤون الإسلامية والأوقاف ودائرة الشؤون الإسلامية بدبي',
    fajrAngle: 18.2,
    ishaAngle: 18.2,
    description: 'المعيار الرسمي المعتمد في دولة الإمارات العربية المتحدة',
  },
  {
    id: 'qatar',
    nameAr: 'وزارة الأوقاف والشؤون الإسلامية (قطر)',
    nameEn: 'Ministry of Awqaf (Qatar)',
    country: 'دولة قطر',
    authorityAr: 'وزارة الأوقاف والشؤون الإسلامية بدولة قطر',
    fajrAngle: 18.0,
    ishaInterval: 90,
    description: 'المعيار الرسمي المعتمد في دولة قطر',
  },
  {
    id: 'diyanet',
    nameAr: 'رئاسة الشؤون الدينية (ديانت - تركيا)',
    nameEn: 'Presidency of Religious Affairs (Turkey)',
    country: 'الجمهورية التركية',
    authorityAr: 'رئاسة الشؤون الدينية التركية (Diyanet İşleri)',
    fajrAngle: 18.0,
    ishaAngle: 17.0,
    description: 'المعيار الرسمي المعتمد في تركيا ودول البلقان',
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية بكراتشي (شبه القارة الهندية)',
    nameEn: 'Univ. of Islamic Sciences, Karachi',
    country: 'باكستان والهند وبنغلاديش',
    authorityAr: 'جامعة العلوم الإسلامية ولجان الأوقاف الرسمية',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
    description: 'المعتمدة في باكستان، والهند، وبنغلاديش، وأفغانستان',
  },
  {
    id: 'isna',
    nameAr: 'الاتحاد الإسلامي لأمريكا الشمالية (ISNA)',
    nameEn: 'Islamic Society of North America',
    country: 'الولايات المتحدة وكندا',
    authorityAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    fajrAngle: 15.0,
    ishaAngle: 15.0,
    description: 'المعتمدة في الولايات المتحدة الأمريكية وكندا',
  },
  {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي (المعيار الدولي وأوروبا)',
    nameEn: 'Muslim World League',
    country: 'المعيار العالمي وأوروبا',
    authorityAr: 'رابطة العالم الإسلامي بمكة المكرمة',
    fajrAngle: 18.0,
    ishaAngle: 17.0,
    description: 'شائعة الاستخدام في أوروبا، والشرق الأقصى، وأستراليا، وأمريكا اللاتينية',
  },
];

// Mathematical helpers
const d2r = (d: number) => (d * Math.PI) / 180.0;
const r2d = (r: number) => (r * 180.0) / Math.PI;
const fixAngle = (a: number) => {
  a = a - 360.0 * Math.floor(a / 360.0);
  return a < 0 ? a + 360.0 : a;
};
const fixHour = (h: number) => {
  h = h - 24.0 * Math.floor(h / 24.0);
  return h < 0 ? h + 24.0 : h;
};

// Compute solar position at Julian Day
function getSunPosition(jd: number) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(d2r(g)) + 0.02 * Math.sin(d2r(2 * g)));

  const e = 23.439 - 0.00000036 * D;
  const d = r2d(Math.asin(Math.sin(d2r(e)) * Math.sin(d2r(L))));
  let RA = r2d(Math.atan2(Math.cos(d2r(e)) * Math.sin(d2r(L)), Math.cos(d2r(L)))) / 15.0;
  RA = fixHour(RA);

  const EqT = q / 15.0 - RA;
  return { declination: d, equationOfTime: EqT };
}

// Julian date from calendar date
function getJulianDate(year: number, month: number, day: number): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

// Calculate hour angle for a given altitude/angle
function computeHourAngle(angle: number, lat: number, declination: number): number | null {
  const latR = d2r(lat);
  const decR = d2r(declination);
  const angleR = d2r(angle);

  const cosH = (Math.sin(angleR) - Math.sin(latR) * Math.sin(decR)) / (Math.cos(latR) * Math.cos(decR));

  if (cosH > 1) return null; // Sun never reaches angle (polar night)
  if (cosH < -1) return null; // Sun never sets (midnight sun)

  return r2d(Math.acos(cosH)) / 15.0;
}

export interface RawDayPrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  midnight: Date;
  lastThirdOfNight: Date;
}

export function calculateDayPrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  timezoneOffsetHours: number, // in hours, e.g. +3 for Saudi Arabia
  method: CalculationMethod,
  asrMethod: 'standard' | 'hanafi' = 'standard'
): RawDayPrayerTimes {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const jd = getJulianDate(year, month, day);
  const sun = getSunPosition(jd);

  // Solar noon
  const noon = fixHour(12 + timezoneOffsetHours - lng / 15.0 - sun.equationOfTime);

  // Fajr
  let fajrHA = computeHourAngle(-method.fajrAngle, lat, sun.declination);
  if (fajrHA === null) fajrHA = 1.5; // fallback high-latitude approx
  const fajrHour = fixHour(noon - fajrHA);

  // Sunrise (altitude -0.833 degrees for atmospheric refraction and solar disc)
  let sunriseHA = computeHourAngle(-0.833, lat, sun.declination);
  if (sunriseHA === null) sunriseHA = 1.0;
  const sunriseHour = fixHour(noon - sunriseHA);

  // Dhuhr: solar noon + ~2 min safe precaution
  const dhuhrHour = fixHour(noon + 2 / 60);

  // Asr
  const shadowMultiplier = asrMethod === 'hanafi' ? 2 : 1;
  const asrAlt = r2d(Math.atan(1 / (shadowMultiplier + Math.tan(d2r(Math.abs(lat - sun.declination))))));
  let asrHA = computeHourAngle(asrAlt, lat, sun.declination);
  if (asrHA === null) asrHA = 3.0;
  const asrHour = fixHour(noon + asrHA);

  // Sunset / Maghrib
  const sunsetHA = sunriseHA;
  const maghribHour = fixHour(noon + sunsetHA);

  // Isha
  let ishaHour: number;
  if (method.ishaInterval) {
    ishaHour = fixHour(maghribHour + method.ishaInterval / 60.0);
  } else {
    const ishaAngle = method.ishaAngle || 18.0;
    let ishaHA = computeHourAngle(-ishaAngle, lat, sun.declination);
    if (ishaHA === null) ishaHA = 1.5;
    ishaHour = fixHour(noon + ishaHA);
  }

  // Convert decimal hours to Date objects
  const hourToDate = (h: number, baseDate: Date): Date => {
    const d = new Date(baseDate);
    const totalMinutes = Math.round(h * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    d.setHours(hours, minutes, 0, 0);
    return d;
  };

  const fajr = hourToDate(fajrHour, date);
  const sunrise = hourToDate(sunriseHour, date);
  const dhuhr = hourToDate(dhuhrHour, date);
  const asr = hourToDate(asrHour, date);
  const maghrib = hourToDate(maghribHour, date);
  const isha = hourToDate(ishaHour, date);

  // Midnight & Last Third: calculate the following day's Fajr from its own solar position.
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + 1);
  const nextYear = nextDate.getFullYear();
  const nextMonth = nextDate.getMonth() + 1;
  const nextDay = nextDate.getDate();
  const nextSun = getSunPosition(getJulianDate(nextYear, nextMonth, nextDay));
  const nextTimezoneOffsetHours = -nextDate.getTimezoneOffset() / 60;
  const nextNoon = fixHour(12 + nextTimezoneOffsetHours - lng / 15.0 - nextSun.equationOfTime);
  let nextFajrHA = computeHourAngle(-method.fajrAngle, lat, nextSun.declination);
  if (nextFajrHA === null) nextFajrHA = 1.5;
  const nextFajrHour = fixHour(nextNoon - nextFajrHA);
  const nextFajr = hourToDate(nextFajrHour, nextDate);
  const nightDurationMs = nextFajr.getTime() - maghrib.getTime();
  const midnight = new Date(maghrib.getTime() + nightDurationMs / 2);
  const lastThirdOfNight = new Date(maghrib.getTime() + (nightDurationMs * 2) / 3);

  return {
    fajr,
    sunrise,
    dhuhr,
    asr,
    maghrib,
    isha,
    midnight,
    lastThirdOfNight,
  };
}

// Format time string strictly using Western digits (0-9) with non-breaking space for period
export function formatPrayerTime(date: Date, is12h: boolean = false): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n);

  if (!is12h) {
    return `${pad(hours)}:${pad(minutes)}`;
  }

  const period = hours >= 12 ? 'م' : 'ص';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${pad(displayHours)}:${pad(minutes)}\u00A0${period}`;
}

export interface ProcessedPrayerTimes {
  prayers: PrayerItem[];
  nextPrayer: PrayerItem;
  nextPrayerCountdownSeconds: number;
  countdownFormatted: { hours: number; minutes: number; seconds: number; text: string };
  progressRatio: number; // 0 to 1 between previous and next prayer
  midnightFormatted: string;
  lastThirdFormatted: string;
  sunriseFormatted: string;
}

export function getProcessedPrayerTimes(
  now: Date,
  rawTimes: RawDayPrayerTimes,
  tomorrowRawTimes: RawDayPrayerTimes,
  yesterdayRawTimes: RawDayPrayerTimes,
  prefs: UserPreferences
): ProcessedPrayerTimes {
  const currentTime = now.getTime();
  const is12h = prefs.timeFormat === '12h';

  const prayerDefs: { id: PrayerId; nameAr: string; nameEn: string; isPrayer: boolean }[] = [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', isPrayer: true },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', isPrayer: false },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', isPrayer: true },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', isPrayer: true },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', isPrayer: true },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', isPrayer: true },
  ];

  // Map into items
  const items: { item: PrayerItem; rawDate: Date }[] = prayerDefs.map((def) => {
    const rawDate = rawTimes[def.id];
    const offsetMinutes = prefs.iqamaOffsets[def.id] || 0;
    const iqamaDate = new Date(rawDate.getTime() + offsetMinutes * 60000);

    return {
      rawDate,
      item: {
        id: def.id,
        nameAr: def.nameAr,
        nameEn: def.nameEn,
        time: rawDate,
        timeFormatted: formatPrayerTime(rawDate, is12h),
        iqamaMinutes: offsetMinutes,
        iqamaFormatted: formatPrayerTime(iqamaDate, is12h),
        status: 'upcoming',
        isPrayer: def.isPrayer,
      },
    };
  });

  // Determine which is next and assign statuses
  // Only actual prayers (and sunrise as waypoint)
  let nextIndex = -1;
  for (let i = 0; i < items.length; i++) {
    const item = items[i].item;
    const iqamaAt = items[i].rawDate.getTime() + (item.isPrayer ? item.iqamaMinutes : 0) * 60000;
    // Keep the just-started prayer as the active countdown target until its iqama time.
    if (currentTime < (item.isPrayer ? iqamaAt : items[i].rawDate.getTime())) {
      nextIndex = i;
      break;
    }
  }

  let nextPrayerItem: PrayerItem;
  let nextPrayerDate: Date;
  let prevPrayerDate: Date;

  if (nextIndex === -1) {
    // All prayers today have passed -> next is tomorrow's Fajr
    const tomorrowFajr = tomorrowRawTimes.fajr;
    nextPrayerDate = tomorrowFajr;
    prevPrayerDate = rawTimes.isha;

    items.forEach((p) => (p.item.status = 'passed'));
    nextPrayerItem = {
      id: 'fajr',
      nameAr: 'الفجر',
      nameEn: 'Fajr',
      time: tomorrowFajr,
      timeFormatted: formatPrayerTime(tomorrowFajr, is12h),
      iqamaMinutes: prefs.iqamaOffsets.fajr || 20,
      iqamaFormatted: formatPrayerTime(new Date(tomorrowFajr.getTime() + (prefs.iqamaOffsets.fajr || 20) * 60000), is12h),
      status: 'next',
      isPrayer: true,
    };
  } else {
    for (let i = 0; i < items.length; i++) {
      if (i < nextIndex - 1) {
        items[i].item.status = 'passed';
      } else if (i === nextIndex - 1) {
        // The one that just passed is currently active
        items[i].item.status = 'current';
      } else if (i === nextIndex) {
        items[i].item.status = 'next';
      } else {
        items[i].item.status = 'upcoming';
      }
    }

    nextPrayerItem = items[nextIndex].item;
    const selectedPrayer = items[nextIndex];
    const selectedIqamaAt = selectedPrayer.rawDate.getTime() +
      (selectedPrayer.item.isPrayer ? selectedPrayer.item.iqamaMinutes : 0) * 60000;
    nextPrayerDate = currentTime >= selectedPrayer.rawDate.getTime()
      ? new Date(selectedIqamaAt)
      : selectedPrayer.rawDate;
    prevPrayerDate = nextIndex > 0 ? items[nextIndex - 1].rawDate : yesterdayRawTimes.isha;
  }

  // Calculate countdown
  const diffMs = Math.max(0, nextPrayerDate.getTime() - currentTime);
  const diffSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
  const countdownText = hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;

  // Progress ratio
  const totalWindow = nextPrayerDate.getTime() - prevPrayerDate.getTime();
  const elapsed = currentTime - prevPrayerDate.getTime();
  const progressRatio = totalWindow > 0 ? Math.min(1, Math.max(0, elapsed / totalWindow)) : 0;

  return {
    prayers: items.map((i) => i.item),
    nextPrayer: nextPrayerItem,
    nextPrayerCountdownSeconds: diffSec,
    countdownFormatted: { hours, minutes, seconds, text: countdownText },
    progressRatio,
    midnightFormatted: formatPrayerTime(rawTimes.midnight, is12h),
    lastThirdFormatted: formatPrayerTime(rawTimes.lastThirdOfNight, is12h),
    sunriseFormatted: formatPrayerTime(rawTimes.sunrise, is12h),
  };
}
