const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export interface QiblaInfo {
  bearing: number; // 0 to 360 degrees from True North
  bearingRounded: number;
  distanceKm: number;
  directionNameAr: string;
}

export function calculateQibla(userLat: number, userLng: number): QiblaInfo {
  const phi1 = toRad(userLat);
  const phi2 = toRad(KAABA_LAT);
  const deltaLambda = toRad(KAABA_LNG - userLng);

  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);

  let qiblaRad = Math.atan2(y, x);
  let qiblaDeg = toDeg(qiblaRad);
  let bearing = (qiblaDeg + 360) % 360;

  // Haversine distance
  const R = 6371; // Earth radius in km
  const deltaPhi = toRad(KAABA_LAT - userLat);
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  // Direction in Arabic
  const directions = [
    { min: 337.5, max: 360, name: 'شمال' },
    { min: 0, max: 22.5, name: 'شمال' },
    { min: 22.5, max: 67.5, name: 'شمال شرق' },
    { min: 67.5, max: 112.5, name: 'شرق' },
    { min: 112.5, max: 157.5, name: 'جنوب شرق' },
    { min: 157.5, max: 202.5, name: 'جنوب' },
    { min: 202.5, max: 247.5, name: 'جنوب غرب' },
    { min: 247.5, max: 292.5, name: 'غرب' },
    { min: 292.5, max: 337.5, name: 'شمال غرب' },
  ];

  let directionNameAr = 'شمال';
  for (const dir of directions) {
    if (bearing >= dir.min && bearing < dir.max) {
      directionNameAr = dir.name;
      break;
    }
  }

  return {
    bearing,
    bearingRounded: Math.round(bearing),
    distanceKm,
    directionNameAr,
  };
}
