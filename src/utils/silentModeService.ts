import { ActiveSilentStatus, AutoSilentSettings, CustomMosque, Mosque, PrayerItem } from '../types';

function haversineDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Checks whether the current time is inside a prayer window:
 * From the actual Adhan time until durationMinutes after it (default 35 minutes).
 */
export function isCurrentTimeInPrayerWindow(
  now: Date,
  prayers: PrayerItem[],
  durationMinutes: number = 35
): { inWindow: boolean; activePrayer: PrayerItem | null; endsAt: Date | null } {
  const nowMs = now.getTime();

  for (const prayer of prayers) {
    if (!prayer.isPrayer) continue; // Skip sunrise
    const prayerMs = prayer.time.getTime();
    const windowStartMs = prayerMs; // Only from the actual prayer/adhan time
    const windowEndMs = prayerMs + durationMinutes * 60 * 1000; // e.g. 35 min after

    if (nowMs >= windowStartMs && nowMs <= windowEndMs) {
      return {
        inWindow: true,
        activePrayer: prayer,
        endsAt: new Date(windowEndMs),
      };
    }
  }

  return { inWindow: false, activePrayer: null, endsAt: null };
}

export interface GeofenceEvaluation {
  isInsideMosque: boolean;
  closestMosque: Mosque | null;
  distanceMeters: number | null;
  shouldSilence: boolean;
  activePrayerName: string | null;
  restoreAt: Date | null;
}

export function evaluateMosqueGeofence(
  userLat: number,
  userLng: number,
  mosques: Mosque[],
  customMosques: CustomMosque[],
  prayers: PrayerItem[],
  settings: AutoSilentSettings,
  now: Date = new Date(),
  wasInside: boolean = false,
  gpsAccuracyMeters: number = 0
): GeofenceEvaluation {
  if (!settings.enabled) {
    return {
      isInsideMosque: false,
      closestMosque: null,
      distanceMeters: null,
      shouldSilence: false,
      activePrayerName: null,
      restoreAt: null,
    };
  }

  // Combine curated/osm mosques with user custom mosques
  const allMosques: Mosque[] = [
    ...customMosques.map((cm) => ({
      id: cm.id,
      nameAr: cm.nameAr,
      distanceMeters: haversineDistanceMeters(userLat, userLng, cm.lat, cm.lng),
      lat: cm.lat,
      lng: cm.lng,
      addressAr: cm.addressAr,
      hasJumuah: cm.hasJumuah,
      hasWomenSection: cm.hasWomenSection,
      hasParking: cm.hasParking,
      isCustom: true,
    })),
    ...mosques,
  ];

  let nearestMosque: Mosque | null = null;
  let minDistance = Infinity;

  for (const mosque of allMosques) {
    const dist = haversineDistanceMeters(userLat, userLng, mosque.lat, mosque.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearestMosque = { ...mosque, distanceMeters: dist };
    }
  }

  // On entry use the configured radius; on exit add 20m plus reported GPS uncertainty.
  const exitRadius = settings.radiusMeters + 20 + Math.max(0, gpsAccuracyMeters);
  const isInside = nearestMosque !== null && minDistance <= (wasInside ? exitRadius : settings.radiusMeters);

  // Check prayer time constraint
  if (settings.onlyDuringPrayerTimes) {
    const prayerCheck = isCurrentTimeInPrayerWindow(now, prayers, settings.durationMinutes);
    return {
      isInsideMosque: isInside,
      closestMosque: nearestMosque,
      distanceMeters: minDistance === Infinity ? null : minDistance,
      shouldSilence: isInside && prayerCheck.inWindow,
      activePrayerName: prayerCheck.activePrayer?.nameAr || null,
      restoreAt: prayerCheck.endsAt,
    };
  }

  // If silent anytime inside mosque
  const restoreTime = new Date(now.getTime() + settings.durationMinutes * 60 * 1000);
  return {
    isInsideMosque: isInside,
    closestMosque: nearestMosque,
    distanceMeters: minDistance === Infinity ? null : minDistance,
    shouldSilence: isInside,
    activePrayerName: 'وقت التواجد بالمسجد',
    restoreAt: restoreTime,
  };
}
