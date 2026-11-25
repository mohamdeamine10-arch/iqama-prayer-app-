import { getRecommendedMethodForCountry } from '../data/cities';

export interface LocationResult {
  lat: number;
  lng: number;
  accuracy?: number;
  cityName: string;
  countryName: string;
  countryCode: string;
  source: 'gps';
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

export interface PreciseDevicePosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Prefer Android's satellite-only GPS provider in the APK. Browser geolocation
 * remains the fallback for web/PWA environments, but IP location is never used.
 */
export function getPreciseDevicePosition(timeoutMs = 35000): Promise<PreciseDevicePosition> {
  const native = typeof window !== 'undefined' ? (window as any).AndroidNative : null;

  const getBrowserPosition = (browserTimeoutMs: number): Promise<PreciseDevicePosition> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return Promise.reject(new Error('خدمة تحديد الموقع غير متاحة في WebView.'));
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
        (error) => reject(new Error(
          error.code === 1
            ? 'إذن الموقع غير مسموح لـ WebView. تحقق من صلاحية الموقع للتطبيق.'
            : error.code === 3
              ? 'انتهت مهلة تحديد الموقع. جرّب في مكان مفتوح.'
              : 'تعذر الحصول على الموقع من مزود Android المدمج.'
        )),
        { enableHighAccuracy: true, timeout: browserTimeoutMs, maximumAge: 10000 }
      );
    });
  };

  const getNativePosition = (nativeTimeoutMs: number): Promise<PreciseDevicePosition> => {
    if (!native?.requestPreciseGpsLocation) {
      return Promise.reject(new Error('مستقبل GPS الأصلي غير متاح.'));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error, position?: PreciseDevicePosition) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        window.removeEventListener('iqama:precise-gps-result', onResult);
        if (error) reject(error);
        else if (position) resolve(position);
        else reject(new Error('تعذر الحصول على إحداثيات GPS.'));
      };
      const onResult = (event: Event) => {
        const detail = (event as CustomEvent).detail || {};
        if (detail.error) {
          const messages: Record<string, string> = {
            'fine-location-permission-denied': 'صلاحية الموقع الدقيق غير ممنوحة لمستقبل GPS الأصلي.',
            'gps-provider-disabled': 'مزود الأقمار الصناعية GPS متوقف.',
            'gps-timeout': 'لم تصل قراءة من الأقمار الصناعية خلال المهلة.',
          };
          finish(new Error(messages[detail.error] || String(detail.error)));
          return;
        }
        const latitude = Number(detail.latitude);
        const longitude = Number(detail.longitude);
        const accuracy = Number(detail.accuracy);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracy) || accuracy < 0) {
          finish(new Error('وصلت إحداثيات GPS غير صالحة.'));
          return;
        }
        finish(undefined, { latitude, longitude, accuracy });
      };
      const timeout = window.setTimeout(() => finish(new Error('انتهت مهلة مستقبل GPS الأصلي.')), nativeTimeoutMs);
      window.addEventListener('iqama:precise-gps-result', onResult);
      try { native.requestPreciseGpsLocation(); }
      catch { finish(new Error('تعذر تشغيل مستقبل GPS الأصلي.')); }
    });
  };

  // Android's native GPS provider is preferred. If it cannot produce a fix,
  // fall back to WebView geolocation, which can use Android's fused location provider.
  if (native?.requestPreciseGpsLocation) {
    const nativeTimeout = Math.min(12000, Math.max(5000, Math.floor(timeoutMs * 0.4)));
    return getNativePosition(nativeTimeout).catch((nativeError) => {
      console.warn('Native GPS unavailable; trying Android WebView geolocation:', nativeError);
      return getBrowserPosition(Math.max(10000, timeoutMs - nativeTimeout)).catch((browserError) => {
        throw new Error(`تعذر تحديد الموقع. GPS: ${nativeError.message} WebView: ${browserError instanceof Error ? browserError.message : String(browserError)}`);
      });
    });
  }

  return getBrowserPosition(timeoutMs);
}

/**
 * Smart automatic location resolution:
 * 1. Uses Android's satellite-only GPS provider when available
 * 2. Uses high-accuracy browser geolocation outside the Android APK
 * 3. Never substitutes an IP address or a guessed city for the device coordinates
 */
export async function getSmartUserLocation(): Promise<LocationResult> {
  // Try HTML5 navigator.geolocation first
  if (typeof window !== 'undefined' && ((window as any).AndroidNative?.requestPreciseGpsLocation || 'geolocation' in navigator)) {
    try {
      const position = await getPreciseDevicePosition(35000);
      if (position.accuracy > 250) {
        throw new Error(`إشارة GPS غير دقيقة حالياً (±${Math.round(position.accuracy)} متر). انتظر تحسن الإشارة ثم أعد المحاولة.`);
      }

      const { latitude, longitude } = position;
      const geoInfo = await reverseGeocode(latitude, longitude);
      const recommendedMethodId = getRecommendedMethodForCountry(geoInfo.countryCode, geoInfo.countryName);

      return {
        lat: latitude,
        lng: longitude,
        accuracy: position.accuracy,
        cityName: geoInfo.cityName,
        countryName: geoInfo.countryName,
        countryCode: geoInfo.countryCode,
        source: 'gps',
        recommendedMethodId,
      };
    } catch (err: any) {
      console.warn('Precise device GPS unavailable:', err?.message);
      throw new Error(err?.message || 'تعذر الحصول على إحداثيات GPS من الجهاز. لم يتم استبدال موقعك بموقع الشبكة أو مدينة تقريبية.');
    }
  }

  throw new Error('خدمة تحديد الموقع GPS غير متاحة على هذا الجهاز. اختر مدينة يدوياً أو أدخل الإحداثيات بنفسك.');
}
