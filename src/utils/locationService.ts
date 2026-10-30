import { POPULAR_CITIES, findCityById, getRecommendedMethodForCountry } from '../data/cities';
import { City } from '../types';

export interface LocationResult {
  lat: number;
  lng: number;
  cityName: string;
  countryName: string;
  countryCode: string;
  source: 'gps' | 'network' | 'ip' | 'fallback';
  recommendedMethodId: string;
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findClosestCity(lat: number, lng: number): City {
  let closest = POPULAR_CITIES[0];
  let minDistance = Infinity;

  for (const city of POPULAR_CITIES) {
    const dist = haversineDistanceKm(lat, lng, city.lat, city.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = city;
    }
  }

  return closest;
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

  // Fallback to matching with popular cities
  const matched = findClosestCity(lat, lng);
  return {
    cityName: matched.nameAr,
    countryName: matched.countryAr,
    countryCode: matched.countryCode,
  };
}

/**
 * IP-based geolocation fallback when browser permissions are denied or in iframe sandboxes
 */
async function fetchIpLocation(): Promise<LocationResult | null> {
  const providers = [
    {
      url: 'https://ipwho.is/?lang=ar',
      parser: (d: any) => ({
        lat: d.latitude,
        lng: d.longitude,
        cityName: d.city || 'موقعي التلقائي',
        countryName: d.country || '',
        countryCode: (d.country_code || '').toUpperCase(),
      }),
    },
    {
      url: 'https://freeipapi.com/api/json',
      parser: (d: any) => ({
        lat: d.latitude,
        lng: d.longitude,
        cityName: d.cityName || 'موقعي التلقائي',
        countryName: d.countryName || '',
        countryCode: (d.countryCode || '').toUpperCase(),
      }),
    },
  ];

  for (const provider of providers) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(provider.url, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        const parsed = provider.parser(data);
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          const recommendedMethodId = getRecommendedMethodForCountry(parsed.countryCode, parsed.countryName);
          return {
            lat: parsed.lat,
            lng: parsed.lng,
            cityName: parsed.cityName,
            countryName: parsed.countryName,
            countryCode: parsed.countryCode,
            source: 'ip',
            recommendedMethodId,
          };
        }
      }
    } catch {
      // try next
    }
  }

  return null;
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
            enableHighAccuracy: false, // fast response on phones
            timeout: 6000,
            maximumAge: 120000,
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
      console.warn('Browser GPS unavailable, falling back to IP geolocation:', err?.message);
    }
  }

  // Fallback to IP Geolocation
  const ipResult = await fetchIpLocation();
  if (ipResult) {
    return ipResult;
  }

  // Ultimate fallback to Riyadh (default)
  const defaultCity = findCityById('riyadh');
  return {
    lat: defaultCity.lat,
    lng: defaultCity.lng,
    cityName: defaultCity.nameAr,
    countryName: defaultCity.countryAr,
    countryCode: defaultCity.countryCode,
    source: 'fallback',
    recommendedMethodId: defaultCity.recommendedMethodId,
  };
}
