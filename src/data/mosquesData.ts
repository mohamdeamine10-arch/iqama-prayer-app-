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

export type NearbyMosqueResults = Mosque[] & { searchError?: string };

export async function fetchNearbyMosques(userLat: number, userLng: number, cityId?: string): Promise<NearbyMosqueResults> {
  const radiusMeters = 10000;
  const mappedCurated: Mosque[] = CURATED_MOSQUES
    .filter((m) => !cityId || m.cityId === cityId)
    .map((m, index) => {
      const dist = haversineDistanceMeters(userLat, userLng, m.lat, m.lng);
      return {
        id: `curated-${m.cityId}-${index}`,
        nameAr: m.nameAr,
        distanceMeters: dist,
        lat: m.lat,
        lng: m.lng,
        addressAr: m.addressAr,
        hasJumuah: m.hasJumuah,
        hasWomenSection: m.hasWomenSection,
        hasParking: m.hasParking,
      };
    })
    .filter((mosque) => mosque.distanceMeters <= radiusMeters);

  // OpenStreetMap tagging varies between operators; query common mosque tags.
  const query = `[out:json][timeout:18];(
    nwr(around:${radiusMeters},${userLat},${userLng})["amenity"="mosque"];
    nwr(around:${radiusMeters},${userLat},${userLng})["amenity"="place_of_worship"]["religion"="muslim"];
    nwr(around:${radiusMeters},${userLat},${userLng})["building"="mosque"];
   );out center 300;`;
  // Prefer the Africa regional extract for Algeria, then try independent global mirrors.
  // The regional server documents open CORS and no API key; it has no availability guarantee.
  // Keep requests sequential and cache results in the caller to respect the public service.
  const endpoints = [
    'https://ovp.dresel.systems/api-af/interpreter',           // Africa regional extract
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter', // VK Maps public instance
    'https://overpass.private.coffee/api/interpreter',        // Private.coffee multi-server instance
    'https://overpass-api.de/api/interpreter',                // Official FOSSGIS fallback
  ];

  const requestEndpoint = async (endpoint: string, method: 'GET' | 'POST'): Promise<any> => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    try {
      const requestUrl = method === 'GET'
        ? `${endpoint}?data=${encodeURIComponent(query)}`
        : endpoint;
      const response = await fetch(requestUrl, method === 'GET'
        ? {
            method: 'GET',
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          }
        : {
            method: 'POST',
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            },
            body: new URLSearchParams({ data: query }).toString(),
          });

      if (!response.ok) {
        const retryAfter = response.headers.get('Retry-After');
        throw new Error(`HTTP ${response.status} ${response.statusText || ''}${retryAfter ? ` (Retry-After: ${retryAfter})` : ''}`.trim());
      }
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.elements)) {
        const remark = typeof payload?.remark === 'string' ? payload.remark : '';
        throw new Error(remark || 'Invalid response: elements array missing');
      }
      if (payload.remark) {
        throw new Error(String(payload.remark));
      }
      return payload;
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const endpointErrors: string[] = [];
  let data: any = null;
  let emptyResponse: any = null;

  // Try GET first to avoid POST preflight issues in restrictive mobile networks.
  // Fall back to POST for servers or intermediaries that reject GET requests.
  for (let index = 0; index < endpoints.length && !data; index++) {
    const endpoint = endpoints[index];
    for (const method of ['GET', 'POST'] as const) {
      try {
        const payload = await requestEndpoint(endpoint, method);
        if (payload.elements.length > 0) {
          data = payload;
          break;
        }
        // An empty regional extract is valid, but another mirror may have broader coverage.
        emptyResponse = payload;
        break;
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        endpointErrors.push(`${endpoint} [${method}] — ${detail}`);
        console.warn(`[MosqueSearch] Endpoint ${index + 1}/${endpoints.length} ${method} failed:`, detail);
      }
    }
    if (!data && index < endpoints.length - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 700 * (index + 1)));
    }
  }

  try {
    // If every reachable endpoint returned a valid empty result, report "no mapped mosques"
    // rather than a network failure. Preserve real errors only when no endpoint answered.
    if (!data && emptyResponse) data = emptyResponse;
    if (!data) {
      throw new Error(endpointErrors.join(' | ') || 'All mosque search endpoints failed');
    }

    const liveMosques: Mosque[] = (Array.isArray(data.elements) ? data.elements : [])

      .map((element: any) => {
        const lat = typeof element.lat === 'number' ? element.lat : element.center?.lat;
        const lng = typeof element.lon === 'number' ? element.lon : element.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') return null;
        const distanceMeters = haversineDistanceMeters(userLat, userLng, lat, lng);
        if (distanceMeters > radiusMeters) return null;
        const rawName = element.tags?.['name:ar'] || element.tags?.name || element.tags?.['name:en'];
        const name = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : 'مسجد قريب';
        return {
          id: `osm-${element.type}-${element.id}`,
          nameAr: name.includes('مسجد') || name.includes('جامع') ? name : `مسجد ${name}`,
          distanceMeters,
          lat,
          lng,
          addressAr: element.tags?.['addr:full'] || element.tags?.['addr:street'] || 'بالقرب من موقعك',
          hasJumuah: true,
          hasWomenSection: false,
          hasParking: false,
        } as Mosque;
      })
      .filter((mosque: Mosque | null): mosque is Mosque => mosque !== null);

    const unique = new Map<string, Mosque>();
    [...liveMosques, ...mappedCurated]
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .forEach((mosque) => {
        const key = `${mosque.lat.toFixed(5)},${mosque.lng.toFixed(5)}`;
        if (!unique.has(key)) unique.set(key, mosque);
      });
    return Object.assign(
      [...unique.values()].sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 100),
      { searchError: undefined }
    );
  } catch (error) {
    // Preserve curated entries, but expose the live-search failure instead of silently hiding it.
    const fallback = mappedCurated.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 100);
    const detail = endpointErrors.length
      ? endpointErrors.join(' | ')
      : error instanceof Error ? error.message : String(error);
    console.warn('[MosqueSearch] All OpenStreetMap endpoints failed:', detail);
    return Object.assign(fallback, { searchError: detail });
  }
}
