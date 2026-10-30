import { Mosque } from '../types';

export const CURATED_MOSQUES: { nameAr: string; lat: number; lng: number; cityId: string; addressAr: string; hasJumuah: boolean; hasWomenSection: boolean; hasParking: boolean }[] = [
  // Makkah
  { nameAr: 'المسجد الحرام والكعبة المشرفة', lat: 21.4225, lng: 39.8262, cityId: 'makkah', addressAr: 'مكة المكرمة، المركز', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد عائشة الراجحي', lat: 21.3653, lng: 39.8824, cityId: 'makkah', addressAr: 'حي النسيم، مكة المكرمة', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد التنعيم (مسجد السيدة عائشة)', lat: 21.4939, lng: 39.7997, cityId: 'makkah', addressAr: 'التنعيم، مكة المكرمة', hasJumuah: true, hasWomenSection: true, hasParking: true },

  // Madinah
  { nameAr: 'المسجد النبوي الشريف', lat: 24.4672, lng: 39.6109, cityId: 'madinah', addressAr: 'المنطقة المركزية، المدينة المنورة', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد قباء', lat: 24.4393, lng: 39.6173, cityId: 'madinah', addressAr: 'طريق الهجرة، المدينة المنورة', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد القبلتين', lat: 24.4842, lng: 39.5786, cityId: 'madinah', addressAr: 'طريق خالد بن الوليد، المدينة المنورة', hasJumuah: true, hasWomenSection: true, hasParking: true },

  // Riyadh
  { nameAr: 'جامع الإمام تركي بن عبدالله (الجامع الكبير)', lat: 24.6311, lng: 46.7134, cityId: 'riyadh', addressAr: 'منطقة قصر الحكم، الديرة، الرياض', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'جامع الراجحي الكبير', lat: 24.6934, lng: 46.7845, cityId: 'riyadh', addressAr: 'الدائري الشرقي، حي الجزيرة، الرياض', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'جامع الملك خالد', lat: 24.6922, lng: 46.6631, cityId: 'riyadh', addressAr: 'حي أم الحمام الغربي، الرياض', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'جامع مركز الملك عبد الله المالي (KAFD)', lat: 24.7645, lng: 46.6433, cityId: 'riyadh', addressAr: 'مركز الملك عبد الله المالي، العقيق، الرياض', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد البواردي', lat: 24.718, lng: 46.689, cityId: 'riyadh', addressAr: 'حي العليا، الرياض', hasJumuah: true, hasWomenSection: true, hasParking: false },

  // Cairo
  { nameAr: 'الجامع الأزهر الشريف', lat: 30.0456, lng: 31.2625, cityId: 'cairo', addressAr: 'حي الحسين، الدرب الأحمر، القاهرة', hasJumuah: true, hasWomenSection: true, hasParking: false },
  { nameAr: 'مسجد الإمام الحسين', lat: 30.0478, lng: 31.2633, cityId: 'cairo', addressAr: 'ميدان الحسين، القاهرة القديمة', hasJumuah: true, hasWomenSection: true, hasParking: false },
  { nameAr: 'مسجد عمرو بن العاص', lat: 30.0094, lng: 31.2331, cityId: 'cairo', addressAr: 'مصر القديمة، الفسطاط', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد الفتاح العليم', lat: 30.0152, lng: 31.6789, cityId: 'cairo', addressAr: 'العاصمة الإدارية الجديدة، القاهرة', hasJumuah: true, hasWomenSection: true, hasParking: true },

  // Dubai & Abu Dhabi
  { nameAr: 'جامع الشيخ زايد الكبير', lat: 24.4128, lng: 54.475, cityId: 'abu_dhabi', addressAr: 'شارع الشيخ راشد بن سعيد، أبوظبي', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد جميرا الكبير', lat: 25.2341, lng: 55.2655, cityId: 'dubai', addressAr: 'شارع شاطئ جميرا، دبي', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'مسجد الفاروق عمر بن الخطاب', lat: 25.1764, lng: 55.2428, cityId: 'dubai', addressAr: 'الصفا 1، دبي', hasJumuah: true, hasWomenSection: true, hasParking: true },

  // Jerusalem
  { nameAr: 'المسجد الأقصى المبارك وقبة الصخرة', lat: 31.7761, lng: 35.2358, cityId: 'jerusalem', addressAr: 'البلدة القديمة، القدس الشريف', hasJumuah: true, hasWomenSection: true, hasParking: false },

  // Istanbul
  { nameAr: 'جامع السلطان أحمد (المسجد الأزرق)', lat: 41.0054, lng: 28.9768, cityId: 'istanbul', addressAr: 'سلطان أحمد، الفاتح، إسطنبول', hasJumuah: true, hasWomenSection: true, hasParking: true },
  { nameAr: 'جامع آيا صوفيا الكبير', lat: 41.0086, lng: 28.9802, cityId: 'istanbul', addressAr: 'ميدان آيا صوفيا، الفاتح، إسطنبول', hasJumuah: true, hasWomenSection: true, hasParking: false },
];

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

export async function fetchNearbyMosques(userLat: number, userLng: number, cityId?: string): Promise<Mosque[]> {
  // Sort curated mosques by distance first
  const mappedCurated: Mosque[] = CURATED_MOSQUES.map((m, index) => {
    const dist = haversineDistanceMeters(userLat, userLng, m.lat, m.lng);
    return {
      id: `curated-${index}`,
      nameAr: m.nameAr,
      distanceMeters: dist,
      lat: m.lat,
      lng: m.lng,
      addressAr: m.addressAr,
      hasJumuah: m.hasJumuah,
      hasWomenSection: m.hasWomenSection,
      hasParking: m.hasParking,
    };
  });

  // Try Overpass API for live nearby mosques within 3km
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const query = `[out:json][timeout:3];(node["amenity"="place_of_worship"]["religion"="muslim"](around:3500,${userLat},${userLng}););out 15;`;
    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (data.elements && data.elements.length > 0) {
        const liveMosques: Mosque[] = data.elements.map((el: { id: number; lat: number; lon: number; tags?: { name?: string; 'name:ar'?: string; address?: string } }) => {
          const name = el.tags?.['name:ar'] || el.tags?.name || 'مسجد';
          const dist = haversineDistanceMeters(userLat, userLng, el.lat, el.lon);
          return {
            id: `osm-${el.id}`,
            nameAr: name.includes('مسجد') || name.includes('جامع') ? name : `مسجد ${name}`,
            distanceMeters: dist,
            lat: el.lat,
            lng: el.lon,
            addressAr: el.tags?.address || 'بالقرب من موقعك الحالي',
            hasJumuah: true,
            hasWomenSection: true,
            hasParking: true,
          };
        });

        // Combine and sort by distance
        const combined = [...liveMosques, ...mappedCurated];
        combined.sort((a, b) => a.distanceMeters - b.distanceMeters);
        return combined.slice(0, 15);
      }
    }
  } catch {
    // network failure or timeout - use curated
  }

  // Filter curated mosques matching city or closest 10
  mappedCurated.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return mappedCurated.slice(0, 10);
}
