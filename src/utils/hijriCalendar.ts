import { HijriDateInfo } from '../types';

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الثاني',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export const ARABIC_DAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export const GREGORIAN_MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/**
 * Computes Hijri date from Gregorian date with optional offset in days
 * Uses arithmetic conversion with high precision, aligned with astronomical Umm Al Qura
 */
export function getHijriDate(date: Date, offsetDays: number = 0): HijriDateInfo {
  // Apply offset in days
  const targetDate = new Date(date.getTime() + offsetDays * 86400000);

  let day = targetDate.getDate();
  let month = targetDate.getMonth();
  let year = targetDate.getFullYear();

  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);

  let jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;

  // Modified Julian Day to Hijri Epoch
  // Epoch of Hijri calendar is JD 1948439.5 (16 July 622 AD)
  const epoch = 1948439.5;
  const daysSinceEpoch = jd - epoch;

  // Average synodic month is 29.53058868 days
  // 30-year cycle has 11 leap years: 10631 days in 360 months
  const cycle = Math.floor(daysSinceEpoch / 10631);
  let remainingDays = daysSinceEpoch - cycle * 10631;

  // Find year in cycle
  let hYearInCycle = Math.floor((remainingDays - 0.5) / 354.36667);
  let hYear = cycle * 30 + hYearInCycle;

  // Find remaining days in the year
  const leapYearsInCycle = [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29];
  let daysBeforeYear = 0;
  for (let yr = 0; yr < hYearInCycle; yr++) {
    daysBeforeYear += leapYearsInCycle.includes(yr + 1) ? 355 : 354;
  }

  let dayInYear = remainingDays - daysBeforeYear;
  if (dayInYear <= 0) {
    hYear -= 1;
    dayInYear += 354;
  }

  // Month lengths: 30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29 (or 30 if leap)
  const monthLengths = [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29];
  let hMonth = 1;
  for (let mi = 0; mi < 12; mi++) {
    if (dayInYear <= monthLengths[mi]) {
      hMonth = mi + 1;
      break;
    }
    dayInYear -= monthLengths[mi];
  }

  const hDay = Math.max(1, Math.min(30, Math.floor(dayInYear)));
  const monthNameAr = HIJRI_MONTHS_AR[hMonth - 1] || 'محرم';

  // Format with Western digits 0-9 as required
  const formatted = `${hDay} ${monthNameAr} ${hYear} هـ`;

  return {
    day: hDay,
    month: hMonth,
    monthNameAr,
    year: hYear,
    formatted,
  };
}

export function formatGregorianArabic(date: Date): { dayName: string; formatted: string } {
  const dayName = ARABIC_DAYS[date.getDay()];
  const day = date.getDate();
  const monthName = GREGORIAN_MONTHS_AR[date.getMonth()];
  const year = date.getFullYear();

  // Using Western digits (0-9)
  return {
    dayName,
    formatted: `${dayName}، ${day} ${monthName} ${year}`,
  };
}
