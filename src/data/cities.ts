import { City } from '../types';

export const POPULAR_CITIES: City[] = [
  // Algeria (وزارة الشؤون الدينية والأوقاف - الجمهورية الجزائرية الديمقراطية الشعبية)
  { id: 'ouargla', nameAr: 'ورقلة', nameEn: 'Ouargla', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 31.9493, lng: 5.325, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'algiers', nameAr: 'الجزائر العاصمة', nameEn: 'Algiers', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.7538, lng: 3.0588, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'oran', nameAr: 'وهران', nameEn: 'Oran', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 35.6987, lng: -0.6349, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'constantine', nameAr: 'قسنطينة', nameEn: 'Constantine', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.365, lng: 6.6147, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'annaba', nameAr: 'عنابة', nameEn: 'Annaba', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.9, lng: 7.7667, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'setif', nameAr: 'سطيف', nameEn: 'Setif', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.19, lng: 5.41, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'batna', nameAr: 'باتنة', nameEn: 'Batna', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 35.556, lng: 6.174, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'biskra', nameAr: 'بسكرة', nameEn: 'Biskra', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 34.8504, lng: 5.728, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'el_oued', nameAr: 'الوادي', nameEn: 'El Oued', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 33.3683, lng: 6.8674, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'ghardaia', nameAr: 'غرداية', nameEn: 'Ghardaia', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 32.4909, lng: 3.6735, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'djelfa', nameAr: 'الجلفة', nameEn: 'Djelfa', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 34.6728, lng: 3.263, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'tlemcen', nameAr: 'تلمسان', nameEn: 'Tlemcen', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 34.8783, lng: -1.315, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'blida', nameAr: 'البليدة', nameEn: 'Blida', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.4701, lng: 2.8277, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'bejaia', nameAr: 'بجاية', nameEn: 'Bejaia', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.7559, lng: 5.0843, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'chlef', nameAr: 'الشلف', nameEn: 'Chlef', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 36.1652, lng: 1.3345, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'tiaret', nameAr: 'تيارت', nameEn: 'Tiaret', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 35.371, lng: 1.3169, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'bechar', nameAr: 'بشار', nameEn: 'Bechar', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 31.6167, lng: -2.2167, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },
  { id: 'tamanrasset', nameAr: 'تمنراست', nameEn: 'Tamanrasset', countryAr: 'الجزائر', countryEn: 'Algeria', countryCode: 'DZ', lat: 22.785, lng: 5.5228, timezone: 'Africa/Algiers', recommendedMethodId: 'algeria' },

  // Morocco (وزارة الأوقاف والشؤون الإسلامية)
  { id: 'rabat', nameAr: 'الرباط', nameEn: 'Rabat', countryAr: 'المغرب', countryEn: 'Morocco', countryCode: 'MA', lat: 34.0209, lng: -6.8416, timezone: 'Africa/Casablanca', recommendedMethodId: 'morocco' },
  { id: 'casablanca', nameAr: 'الدار البيضاء', nameEn: 'Casablanca', countryAr: 'المغرب', countryEn: 'Morocco', countryCode: 'MA', lat: 33.5731, lng: -7.5898, timezone: 'Africa/Casablanca', recommendedMethodId: 'morocco' },
  { id: 'marrakech', nameAr: 'مراكش', nameEn: 'Marrakech', countryAr: 'المغرب', countryEn: 'Morocco', countryCode: 'MA', lat: 31.6295, lng: -7.9811, timezone: 'Africa/Casablanca', recommendedMethodId: 'morocco' },
  { id: 'tangier', nameAr: 'طنجة', nameEn: 'Tangier', countryAr: 'المغرب', countryEn: 'Morocco', countryCode: 'MA', lat: 35.7595, lng: -5.834, timezone: 'Africa/Casablanca', recommendedMethodId: 'morocco' },
  { id: 'fes', nameAr: 'فاس', nameEn: 'Fes', countryAr: 'المغرب', countryEn: 'Morocco', countryCode: 'MA', lat: 34.0331, lng: -5.0003, timezone: 'Africa/Casablanca', recommendedMethodId: 'morocco' },

  // Tunisia (وزارة الشؤون الدينية والمعهد الوطني للرصد الجوي)
  { id: 'tunis', nameAr: 'تونس العاصمة', nameEn: 'Tunis', countryAr: 'تونس', countryEn: 'Tunisia', countryCode: 'TN', lat: 36.8065, lng: 10.1815, timezone: 'Africa/Tunis', recommendedMethodId: 'tunisia' },
  { id: 'sfax', nameAr: 'صفاقس', nameEn: 'Sfax', countryAr: 'تونس', countryEn: 'Tunisia', countryCode: 'TN', lat: 34.7406, lng: 10.7603, timezone: 'Africa/Tunis', recommendedMethodId: 'tunisia' },
  { id: 'sousse', nameAr: 'سوسة', nameEn: 'Sousse', countryAr: 'تونس', countryEn: 'Tunisia', countryCode: 'TN', lat: 35.8256, lng: 10.6084, timezone: 'Africa/Tunis', recommendedMethodId: 'tunisia' },

  // Saudi Arabia (تقويم أم القرى)
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 24.7136, lng: 46.6753, timezone: 'Asia/Riyadh', recommendedMethodId: 'makkah' },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 21.3891, lng: 39.8579, timezone: 'Asia/Riyadh', recommendedMethodId: 'makkah' },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 24.5247, lng: 39.5692, timezone: 'Asia/Riyadh', recommendedMethodId: 'makkah' },
  { id: 'jeddah', nameAr: 'جدة', nameEn: 'Jeddah', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 21.5433, lng: 39.1728, timezone: 'Asia/Riyadh', recommendedMethodId: 'makkah' },
  { id: 'dammam', nameAr: 'الدمام', nameEn: 'Dammam', countryAr: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 26.4207, lng: 50.0888, timezone: 'Asia/Riyadh', recommendedMethodId: 'makkah' },

  // Egypt (الهيئة المصرية العامة للمساحة ودار الإفتاء)
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', countryAr: 'مصر', countryEn: 'Egypt', countryCode: 'EG', lat: 30.0444, lng: 31.2357, timezone: 'Africa/Cairo', recommendedMethodId: 'egypt' },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', countryAr: 'مصر', countryEn: 'Egypt', countryCode: 'EG', lat: 31.2001, lng: 29.9187, timezone: 'Africa/Cairo', recommendedMethodId: 'egypt' },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', countryAr: 'مصر', countryEn: 'Egypt', countryCode: 'EG', lat: 30.0131, lng: 31.2089, timezone: 'Africa/Cairo', recommendedMethodId: 'egypt' },

  // UAE (الهيئة العامة للشؤون الإسلامية والأوقاف بدبي)
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', countryAr: 'الإمارات العربية المتحدة', countryEn: 'UAE', countryCode: 'AE', lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai', recommendedMethodId: 'dubai' },
  { id: 'abu_dhabi', nameAr: 'أبو ظبي', nameEn: 'Abu Dhabi', countryAr: 'الإمارات العربية المتحدة', countryEn: 'UAE', countryCode: 'AE', lat: 24.4539, lng: 54.3773, timezone: 'Asia/Dubai', recommendedMethodId: 'dubai' },

  // Kuwait (وزارة الأوقاف الكويتية)
  { id: 'kuwait_city', nameAr: 'مدينة الكويت', nameEn: 'Kuwait City', countryAr: 'الكويت', countryEn: 'Kuwait', countryCode: 'KW', lat: 29.3759, lng: 47.9774, timezone: 'Asia/Kuwait', recommendedMethodId: 'kuwait' },

  // Qatar (وزارة الأوقاف القطرية)
  { id: 'doha', nameAr: 'الدوحة', nameEn: 'Doha', countryAr: 'قطر', countryEn: 'Qatar', countryCode: 'QA', lat: 25.2854, lng: 51.531, timezone: 'Asia/Qatar', recommendedMethodId: 'qatar' },

  // Bahrain, Oman
  { id: 'manama', nameAr: 'المنامة', nameEn: 'Manama', countryAr: 'البحرين', countryEn: 'Bahrain', countryCode: 'BH', lat: 26.2285, lng: 50.586, timezone: 'Asia/Bahrain', recommendedMethodId: 'makkah' },
  { id: 'muscat', nameAr: 'مسقط', nameEn: 'Muscat', countryAr: 'عمان', countryEn: 'Oman', countryCode: 'OM', lat: 23.588, lng: 58.3829, timezone: 'Asia/Muscat', recommendedMethodId: 'makkah' },

  // Levant & Iraq
  { id: 'jerusalem', nameAr: 'القدس الشريف', nameEn: 'Jerusalem', countryAr: 'فلسطين', countryEn: 'Palestine', countryCode: 'PS', lat: 31.7683, lng: 35.2137, timezone: 'Asia/Jerusalem', recommendedMethodId: 'egypt' },
  { id: 'gaza', nameAr: 'غزة', nameEn: 'Gaza', countryAr: 'فلسطين', countryEn: 'Palestine', countryCode: 'PS', lat: 31.5017, lng: 34.4668, timezone: 'Asia/Gaza', recommendedMethodId: 'egypt' },
  { id: 'amman', nameAr: 'عمان', nameEn: 'Amman', countryAr: 'الأردن', countryEn: 'Jordan', countryCode: 'JO', lat: 31.9454, lng: 35.9284, timezone: 'Asia/Amman', recommendedMethodId: 'egypt' },
  { id: 'beirut', nameAr: 'بيروت', nameEn: 'Beirut', countryAr: 'لبنان', countryEn: 'Lebanon', countryCode: 'LB', lat: 33.8938, lng: 35.5018, timezone: 'Asia/Beirut', recommendedMethodId: 'egypt' },
  { id: 'damascus', nameAr: 'دمشق', nameEn: 'Damascus', countryAr: 'سوريا', countryEn: 'Syria', countryCode: 'SY', lat: 33.5138, lng: 36.2765, timezone: 'Asia/Damascus', recommendedMethodId: 'egypt' },
  { id: 'baghdad', nameAr: 'بغداد', nameEn: 'Baghdad', countryAr: 'العراق', countryEn: 'Iraq', countryCode: 'IQ', lat: 33.3152, lng: 44.3661, timezone: 'Asia/Baghdad', recommendedMethodId: 'egypt' },

  // Libya, Sudan, Yemen
  { id: 'tripoli', nameAr: 'طرابلس الغرب', nameEn: 'Tripoli', countryAr: 'ليبيا', countryEn: 'Libya', countryCode: 'LY', lat: 32.8872, lng: 13.1913, timezone: 'Africa/Tripoli', recommendedMethodId: 'egypt' },
  { id: 'khartoum', nameAr: 'الخرطوم', nameEn: 'Khartoum', countryAr: 'السودان', countryEn: 'Sudan', countryCode: 'SD', lat: 15.5007, lng: 32.5599, timezone: 'Africa/Khartoum', recommendedMethodId: 'egypt' },
  { id: 'sanaa', nameAr: 'صنعاء', nameEn: 'Sanaa', countryAr: 'اليمن', countryEn: 'Yemen', countryCode: 'YE', lat: 15.3694, lng: 44.191, timezone: 'Asia/Aden', recommendedMethodId: 'makkah' },

  // Turkey (ديانت Diyanet)
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', countryAr: 'تركيا', countryEn: 'Turkey', countryCode: 'TR', lat: 41.0082, lng: 28.9784, timezone: 'Europe/Istanbul', recommendedMethodId: 'diyanet' },
  { id: 'ankara', nameAr: 'أنقرة', nameEn: 'Ankara', countryAr: 'تركيا', countryEn: 'Turkey', countryCode: 'TR', lat: 39.9334, lng: 32.8597, timezone: 'Europe/Istanbul', recommendedMethodId: 'diyanet' },

  // Pakistan & South Asia
  { id: 'karachi', nameAr: 'كراتشي', nameEn: 'Karachi', countryAr: 'باكستان', countryEn: 'Pakistan', countryCode: 'PK', lat: 24.8607, lng: 67.0011, timezone: 'Asia/Karachi', recommendedMethodId: 'karachi' },
  { id: 'islamabad', nameAr: 'إسلام آباد', nameEn: 'Islamabad', countryAr: 'باكستان', countryEn: 'Pakistan', countryCode: 'PK', lat: 33.6844, lng: 73.0479, timezone: 'Asia/Karachi', recommendedMethodId: 'karachi' },

  // Europe & Americas
  { id: 'london', nameAr: 'لندن', nameEn: 'London', countryAr: 'المملكة المتحدة', countryEn: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lng: -0.1278, timezone: 'Europe/London', recommendedMethodId: 'mwl' },
  { id: 'paris', nameAr: 'باريس', nameEn: 'Paris', countryAr: 'فرنسا', countryEn: 'France', countryCode: 'FR', lat: 48.8566, lng: 2.3522, timezone: 'Europe/Paris', recommendedMethodId: 'mwl' },
  { id: 'berlin', nameAr: 'برلين', nameEn: 'Berlin', countryAr: 'ألمانيا', countryEn: 'Germany', countryCode: 'DE', lat: 52.52, lng: 13.405, timezone: 'Europe/Berlin', recommendedMethodId: 'mwl' },
  { id: 'new_york', nameAr: 'نيويورك', nameEn: 'New York', countryAr: 'الولايات المتحدة', countryEn: 'USA', countryCode: 'US', lat: 40.7128, lng: -74.006, timezone: 'America/New_York', recommendedMethodId: 'isna' },
  { id: 'toronto', nameAr: 'تورونتو', nameEn: 'Toronto', countryAr: 'كندا', countryEn: 'Canada', countryCode: 'CA', lat: 43.6532, lng: -79.3832, timezone: 'America/Toronto', recommendedMethodId: 'isna' },
  { id: 'sydney', nameAr: 'سيدني', nameEn: 'Sydney', countryAr: 'أستراليا', countryEn: 'Australia', countryCode: 'AU', lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney', recommendedMethodId: 'mwl' },
];

export function findCityById(id: string): City {
  return POPULAR_CITIES.find((c) => c.id === id) || POPULAR_CITIES[0];
}

export function getRecommendedMethodForCountry(countryCode?: string, countryName?: string): string {
  if (!countryCode && !countryName) return 'makkah';
  const code = (countryCode || '').toUpperCase();
  const name = (countryName || '').toLowerCase();

  // 1. Algeria -> Algerian Ministry
  if (code === 'DZ' || name.includes('algeria') || name.includes('جزائر')) {
    return 'algeria';
  }

  // 2. Morocco -> Moroccan Ministry
  if (code === 'MA' || name.includes('morocco') || name.includes('مغرب')) {
    return 'morocco';
  }

  // 3. Tunisia -> Tunisian Ministry & Meteorological Institute
  if (code === 'TN' || name.includes('tunisia') || name.includes('تونس')) {
    return 'tunisia';
  }

  // 4. Kuwait -> Kuwaiti Awqaf
  if (code === 'KW' || name.includes('kuwait') || name.includes('كويت')) {
    return 'kuwait';
  }

  // 5. Qatar -> Qatari Awqaf
  if (code === 'QA' || name.includes('qatar') || name.includes('قطر')) {
    return 'qatar';
  }

  // 6. UAE -> Dubai / General Awqaf
  if (code === 'AE' || name.includes('emirates') || name.includes('إمارات') || name.includes('دبي')) {
    return 'dubai';
  }

  // 7. Saudi Arabia -> Umm Al-Qura
  if (code === 'SA' || name.includes('saudi') || name.includes('سعودية')) {
    return 'makkah';
  }

  // 8. Egypt & Levant
  if (
    code === 'EG' || code === 'LY' || code === 'SD' || code === 'JO' || code === 'PS' || code === 'LB' || code === 'SY' || code === 'IQ' ||
    name.includes('مصر') || name.includes('egypt') || name.includes('فلسطين') || name.includes('أردن') || name.includes('عراق')
  ) {
    return 'egypt';
  }

  // 9. Turkey -> Diyanet
  if (code === 'TR' || name.includes('turkey') || name.includes('تركيا')) {
    return 'diyanet';
  }

  // 10. South Asia -> Karachi
  if (code === 'PK' || code === 'IN' || code === 'BD' || code === 'AF' || name.includes('باكستان') || name.includes('هند')) {
    return 'karachi';
  }

  // 11. North America -> ISNA
  if (code === 'US' || code === 'CA' || name.includes('united states') || name.includes('canada') || name.includes('أمريكا')) {
    return 'isna';
  }

  // Default international standard -> Muslim World League
  return 'mwl';
}
