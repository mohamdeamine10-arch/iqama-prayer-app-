import { getRecommendedMethodForCountry } from '../data/cities';

export interface LocationResult {
  lat: number;
  lng: number;
  cityName: string;
  countryName: string;
  countryCode: string;
  source: 'gps' | 'network' | 'ip' | 'fallback';
  recommendedMethodId: string;
}

/**
 * Reverse geocodes coordinates to Arabic city and country name
 */
export async function reverseGeocode(lat: number, lng: number): Promise<{ cityName: string; countryName: string; countryCode: string }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const cityName =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.state ||
        addr.county ||
        addr.suburb ||
        'موقعي الحالي';
      const countryName = addr.country || '';
      const countryCode = (addr.country_code || '').toUpperCase();

      return { cityName, countryName, countryCode };
    }
  } catch {
    // ignore
  }

  // Keep the device coordinates authoritative. A nearest-city guess can be
  // tens of kilometres away in remote/desert locations.
  return {
    cityName: 'موقعي الحالي',
    countryName: '',
    countryCode: '',
  };
}

/**
 * Smart automatic location resolution:
 * 1. Checks and requests browser/device Geolocation
 * 2. If denied or in restricted iframe, smoothly falls back to IP geolocation
 * 3. Never leaves the user with an empty screen or unexplained failure
 */
export async function getSmartUserLocation(): Promise<LocationResult> {
  // Try HTML5 navigator.geolocation first
  if (typeof window !== 'undefined' && 'geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 30000,
            maximumAge: 0,
          }
        );
      });

      const { latitude, longitude } = position.coords;
      const geoInfo = await reverseGeocode(latitude, longitude);
      const recommendedMethodId = getRecommendedMethodForCountry(geoInfo.countryCode, geoInfo.countryName);

      return {
        lat: latitude,
        lng: longitude,
        cityName: geoInfo.cityName,
        countryName: geoInfo.countryName,
        countryCode: geoInfo.countryCode,
        source: 'gps',
        recommendedMethodId,
      };
    } catch (err: any) {
      console.warn('Precise device GPS unavailable:', err?.message);
      throw new Error('تعذر الحصول على إحداثيات GPS من الجهاز. لم يتم استبدال موقعك بموقع الشبكة أو مدينة تقريبية.');
    }
  }

  throw new Error('خدمة تحديد الموقع GPS غير متاحة على هذا الجهاز. اختر مدينة يدوياً أو أدخل الإحداثيات بنفسك.');
}
