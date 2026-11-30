import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  Navigation,
  MapPin,
  RefreshCw,
  CheckCircle2,
  ShieldAlert,
  VolumeX,
  Volume2,
  Plus,
  Trash2,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { AutoSilentSettings, CustomMosque, Mosque, PrayerItem } from '../types';
import { calculateQibla, QiblaInfo } from '../utils/qibla';
import { fetchNearbyMosques } from '../data/mosquesData';
import { triggerHaptic } from '../utils/audioNotification';
import { evaluateMosqueGeofence, GeofenceEvaluation } from '../utils/silentModeService';
import { AddMosqueModal } from './AddMosqueModal';
import { MosqueMap } from './MosqueMap';

// Collapse duplicate OpenStreetMap nodes/ways for presentation only.
// The raw mosque array remains untouched because geofencing uses it independently.
const normalizeMosqueName = (value: string): string => value
  .toLocaleLowerCase()
  .replace(/[ًٌٍَُِّْـ]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim()
  .replace(/\s+/g, ' ');

const mosqueNameSimilarity = (left: string, right: string): number => {
  const a = new Set(normalizeMosqueName(left).split(' ').filter((word) => word.length > 2 && !['مسجد', 'جامع', 'المسجد', 'الجامع'].includes(word)));
  const b = new Set(normalizeMosqueName(right).split(' ').filter((word) => word.length > 2 && !['مسجد', 'جامع', 'المسجد', 'الجامع'].includes(word)));
  if (a.size === 0 || b.size === 0) return 0;
  const overlap = [...a].filter((word) => b.has(word)).length;
  return overlap / Math.max(a.size, b.size);
};

const distanceBetweenMosques = (a: Mosque, b: Mosque): number => {
  const radians = Math.PI / 180;
  const dLat = (b.lat - a.lat) * radians;
  const dLng = (b.lng - a.lng) * radians;
  const value = Math.sin(dLat / 2) ** 2
    + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
};

const isUsefulMosqueName = (name: string): boolean => {
  const normalized = normalizeMosqueName(name);
  return !!normalized && normalized !== 'مسجد قريب' && normalized !== 'جامع قريب';
};

const deduplicateMosquesForDisplay = (items: Mosque[]): Mosque[] => {
  const result: Mosque[] = [];
  for (const candidate of [...items].sort((a, b) => a.distanceMeters - b.distanceMeters)) {
    const duplicateIndex = result.findIndex((existing) => {
      // User-created entries are kept distinct unless their coordinates practically match.
      const distance = distanceBetweenMosques(existing, candidate);
      if (distance <= 12) return true;
      if (distance > 40 || !isUsefulMosqueName(existing.nameAr) || !isUsefulMosqueName(candidate.nameAr)) return false;
      return mosqueNameSimilarity(existing.nameAr, candidate.nameAr) >= 0.6;
    });
    if (duplicateIndex < 0) {
      result.push(candidate);
      continue;
    }

    const existing = result[duplicateIndex];
    const existingUseful = isUsefulMosqueName(existing.nameAr);
    const candidateUseful = isUsefulMosqueName(candidate.nameAr);
    const existingArabic = /[\u0600-\u06FF]/.test(existing.nameAr);
    const candidateArabic = /[\u0600-\u06FF]/.test(candidate.nameAr);
    const preferred = (!existingUseful && candidateUseful)
      || (existingUseful === candidateUseful && !existingArabic && candidateArabic)
      ? candidate
      : existing;
    result[duplicateIndex] = {
      ...preferred,
      distanceMeters: Math.min(existing.distanceMeters, candidate.distanceMeters),
      hasJumuah: existing.hasJumuah || candidate.hasJumuah,
      hasWomenSection: existing.hasWomenSection || candidate.hasWomenSection,
      hasParking: existing.hasParking || candidate.hasParking,
    };
  }
  return result.sort((a, b) => a.distanceMeters - b.distanceMeters);
};

interface MosquesAndQiblaViewProps {
  userLat: number;
  userLng: number;
  liveUserLat: number | null;
  liveUserLng: number | null;
  cityName: string;
  prayers: PrayerItem[];
  autoSilentSettings: AutoSilentSettings;
  onUpdateAutoSilentSettings: (settings: AutoSilentSettings) => void;
  customMosques: CustomMosque[];
  onAddCustomMosque: (mosque: CustomMosque) => void;
  onCurrentLocationDetected: (lat: number, lng: number, accuracy: number) => void;
  onDeleteCustomMosque: (id: string) => void;
  isSimulatedInsideMosque: boolean;
  isSystemRingerSilent: boolean;
  onToggleSimulateInside: () => void;
}

export const MosquesAndQiblaView: React.FC<MosquesAndQiblaViewProps> = ({
  userLat,
  userLng,
  liveUserLat,
  liveUserLng,
  cityName,
  prayers,
  autoSilentSettings,
  onUpdateAutoSilentSettings,
  customMosques,
  onAddCustomMosque,
  onCurrentLocationDetected,
  onDeleteCustomMosque,
  isSimulatedInsideMosque,
  isSystemRingerSilent,
  onToggleSimulateInside,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'qibla' | 'mosques' | 'silent'>('mosques');
  const [qiblaInfo, setQiblaInfo] = useState<QiblaInfo>(() => calculateQibla(userLat, userLng));

  // Compass state
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [hasCompassSensor, setHasCompassSensor] = useState<boolean>(false);
  const [magneticDeclination, setMagneticDeclination] = useState<number>(0);

  // Mosques state
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [isLoadingMosques, setIsLoadingMosques] = useState<boolean>(true);
  const [mosqueSearchError, setMosqueSearchError] = useState<string | null>(null);
  const [filterJumuahOnly, setFilterJumuahOnly] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  // Use the live device GPS for distances and geofencing; prayer-time coordinates remain independent.
  const hasLiveLocation = liveUserLat !== null && liveUserLng !== null;
  const distanceOriginLat = liveUserLat ?? userLat;
  const distanceOriginLng = liveUserLng ?? userLng;

  // Use the live GPS position for Qibla and magnetic declination when available.
  // Prayer-time city coordinates remain independent from the device's current position.
  const qiblaLat = liveUserLat ?? userLat;
  const qiblaLng = liveUserLng ?? userLng;

  useEffect(() => {
    setQiblaInfo(calculateQibla(qiblaLat, qiblaLng));
  }, [qiblaLat, qiblaLng]);

  useEffect(() => {
    let active = true;
    try {
      const native = (window as any).AndroidNative;
      const value = native?.getMagneticDeclination?.(qiblaLat, qiblaLng);
      if (typeof value === 'number' && Number.isFinite(value) && active) {
        setMagneticDeclination(value);
      } else if (active) {
        setMagneticDeclination(0);
      }
    } catch {
      if (active) setMagneticDeclination(0);
    }
    return () => { active = false; };
  }, [qiblaLat, qiblaLng]);

  // Load nearby mosques around live GPS. Re-query after 750m of movement or five minutes.
  const lastMosqueFetchRef = useRef<{ lat: number; lng: number; timestamp: number } | null>(null);
  const mosqueRequestRef = useRef(0);
  const loadMosques = async (latitude: number, longitude: number) => {
    const requestId = ++mosqueRequestRef.current;
    setIsLoadingMosques(true);
    try {
      const data = await fetchNearbyMosques(latitude, longitude);
      if (requestId !== mosqueRequestRef.current) return;
      setMosques(data);
      setMosqueSearchError(data.searchError ?? null);
      lastMosqueFetchRef.current = { lat: latitude, lng: longitude, timestamp: Date.now() };
    } catch (error) {
      if (requestId === mosqueRequestRef.current) {
        setMosqueSearchError(error instanceof Error ? error.message : 'تعذر إكمال البحث عن المساجد');
      }
      // Keep the last successful nearby list if a refresh temporarily fails.
    } finally {
      if (requestId === mosqueRequestRef.current) setIsLoadingMosques(false);
    }
  };

  useEffect(() => {
    if (liveUserLat === null || liveUserLng === null) {
      setIsLoadingMosques(false);
      return;
    }
    const previous = lastMosqueFetchRef.current;
    const distance = previous
      ? 6371000 * 2 * Math.asin(Math.sqrt(
          Math.sin(((liveUserLat - previous.lat) * Math.PI) / 360) ** 2 +
          Math.cos((previous.lat * Math.PI) / 180) *
          Math.cos((liveUserLat * Math.PI) / 180) *
          Math.sin(((liveUserLng - previous.lng) * Math.PI) / 360) ** 2
        ))
      : Number.POSITIVE_INFINITY;
    const elapsed = previous ? Date.now() - previous.timestamp : Number.POSITIVE_INFINITY;
    if (!previous || distance >= 750 || elapsed >= 5 * 60 * 1000) {
      void loadMosques(liveUserLat, liveUserLng);
    }
  // GPS samples are intentionally checked, but fetches are rate-limited above.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveUserLat, liveUserLng]);

  // Smooth compass samples with a circular moving average so 359°/0° does not jump.
  const headingSamplesRef = useRef<number[]>([]);
  const wasAlignedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let nativePollId: number | null = null;

    const publishHeading = (magneticHeading: number) => {
      // East magnetic declination is positive: convert magnetic heading to true north.
      const heading = (magneticHeading + magneticDeclination + 360) % 360;
      headingSamplesRef.current = [...headingSamplesRef.current, heading].slice(-7);
      const radians = headingSamplesRef.current.map((value) => value * Math.PI / 180);
      const sin = radians.reduce((sum, value) => sum + Math.sin(value), 0);
      const cos = radians.reduce((sum, value) => sum + Math.cos(value), 0);
      const smoothed = (Math.atan2(sin, cos) * 180 / Math.PI + 360) % 360;

      setHasCompassSensor(true);
      setDeviceHeading((previous) => {
        const delta = Math.abs(((smoothed - previous + 540) % 360) - 180);
        return delta < 0.8 ? previous : smoothed;
      });

      const difference = Math.abs(((smoothed - qiblaInfo.bearing + 540) % 360) - 180);
      const aligned = difference <= 5;
      if (aligned && !wasAlignedRef.current) triggerHaptic('qibla');
      wasAlignedRef.current = aligned;
    };

    const native = (window as any).AndroidNative;
    let hasNativeCompass = false;
    try {
      hasNativeCompass = typeof native?.isCompassSensorAvailable === 'function'
        && typeof native?.getCompassHeading === 'function'
        && native.isCompassSensorAvailable() === true;
    } catch {
      hasNativeCompass = false;
    }

    if (hasNativeCompass) {
      const pollNativeCompass = () => {
        if (!active) return;
        try {
          const heading = Number(native.getCompassHeading());
          if (Number.isFinite(heading) && heading >= 0 && heading < 360) {
            publishHeading(heading);
          } else {
            headingSamplesRef.current = [];
            wasAlignedRef.current = false;
            setHasCompassSensor(false);
          }
        } catch {
          headingSamplesRef.current = [];
          wasAlignedRef.current = false;
          setHasCompassSensor(false);
        }
      };
      pollNativeCompass();
      nativePollId = window.setInterval(pollNativeCompass, 150);
      return () => {
        active = false;
        if (nativePollId !== null) window.clearInterval(nativePollId);
      };
    }

    const handleOrientation = (event: Event) => {
      const e = event as DeviceOrientationEvent & { webkitCompassHeading?: number };
      let heading: number | null = null;

      // Relative alpha has no reliable north reference and must not be used as a compass.
      if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
        heading = e.webkitCompassHeading;
      } else if (e.absolute === true && e.alpha !== null && Number.isFinite(e.alpha)) {
        const screenAngle = Number(window.screen?.orientation?.angle || 0);
        heading = (360 - e.alpha + screenAngle + 360) % 360;
      }
      if (heading === null) {
        setHasCompassSensor(false);
        return;
      }
      publishHeading(heading);
    };

    const supportsAbsolute = 'ondeviceorientationabsolute' in window;
    const eventName = supportsAbsolute ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(eventName, handleOrientation as EventListener, true);
    return () => {
      active = false;
      window.removeEventListener(eventName, handleOrientation as EventListener, true);
    };
  }, [qiblaInfo.bearing, magneticDeclination]);

  // Without a verified compass reading, keep the dial referenced to true north
  // but never claim that the device is physically facing the Qibla.
  const currentHeading = hasCompassSensor ? deviceHeading : 0;
  const needleRotation = (qiblaInfo.bearing - currentHeading + 360) % 360;
  const isAlignedWithQibla = hasCompassSensor && (Math.abs(needleRotation) <= 4 || Math.abs(needleRotation - 360) <= 4);

  // Real Geofence Evaluation
  const simulatedClosestMosque: Mosque = customMosques[0]
    ? {
        id: customMosques[0].id,
        nameAr: customMosques[0].nameAr,
        distanceMeters: 25,
        lat: customMosques[0].lat,
        lng: customMosques[0].lng,
        addressAr: customMosques[0].addressAr,
        hasJumuah: customMosques[0].hasJumuah,
        hasWomenSection: customMosques[0].hasWomenSection,
        hasParking: customMosques[0].hasParking,
        isCustom: true,
      }
    : mosques[0] || {
        id: 'mock',
        nameAr: 'مسجد الحي',
        distanceMeters: 25,
        lat: userLat,
        lng: userLng,
        hasJumuah: true,
        hasWomenSection: true,
        hasParking: true,
      };

  const geofenceResult: GeofenceEvaluation = isSimulatedInsideMosque
    ? {
        isInsideMosque: true,
        closestMosque: simulatedClosestMosque,
        distanceMeters: 25,
        shouldSilence: true,
        activePrayerName: 'وقت الصلاة المفروضة',
        restoreAt: new Date(Date.now() + autoSilentSettings.durationMinutes * 60000),
      }
    : hasLiveLocation
      ? evaluateMosqueGeofence(distanceOriginLat, distanceOriginLng, mosques, customMosques, prayers, autoSilentSettings)
      : {
          isInsideMosque: false,
          closestMosque: null,
          distanceMeters: null,
          shouldSilence: false,
          activePrayerName: null,
          restoreAt: null,
        };

  const systemSilentConfirmed = geofenceResult.shouldSilence && isSystemRingerSilent;

  const combinedMosques: Mosque[] = [
    ...customMosques.map((cm) => ({
      id: cm.id,
      nameAr: cm.nameAr,
      distanceMeters: 0,
      lat: cm.lat,
      lng: cm.lng,
      addressAr: cm.addressAr,
      hasJumuah: cm.hasJumuah,
      hasWomenSection: cm.hasWomenSection,
      hasParking: cm.hasParking,
      isCustom: true,
    })),
    ...mosques,
  ].map((mosque) => ({
    ...mosque,
    distanceMeters: hasLiveLocation
      ? Math.round(6371000 * 2 * Math.asin(Math.sqrt(
          Math.sin(((mosque.lat - distanceOriginLat) * Math.PI) / 360) ** 2 +
          Math.cos((distanceOriginLat * Math.PI) / 180) *
          Math.cos((mosque.lat * Math.PI) / 180) *
          Math.sin(((mosque.lng - distanceOriginLng) * Math.PI) / 360) ** 2
        )))
      : mosque.distanceMeters,
  })).sort((a, b) => a.distanceMeters - b.distanceMeters);

  // Deduplicate only the visible list and map. Never pass this reduced set to geofencing.
  const displayMosques = deduplicateMosquesForDisplay(combinedMosques);
  const filteredMosques = filterJumuahOnly
    ? displayMosques.filter((m) => m.hasJumuah)
    : displayMosques;

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Segmented Sub-Tab Switcher */}
      <div className="flex items-center p-1 rounded-2xl bg-[#0D221A] border border-[#1F4536]">
        <button
          onClick={() => setActiveSubTab('mosques')}
          className={`flex-1 py-2 px-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'mosques'
              ? 'bg-[#184232] text-[#D4AF37] shadow-md border border-[#D4AF37]/30'
              : 'text-[#D9CCA7]/70 hover:text-[#FAF8F5]'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>المساجد</span>
        </button>

        <button
          onClick={() => setActiveSubTab('silent')}
          className={`flex-1 py-2 px-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'silent'
              ? 'bg-[#184232] text-[#D4AF37] shadow-md border border-[#D4AF37]/30'
              : 'text-[#D9CCA7]/70 hover:text-[#FAF8F5]'
          }`}
        >
          <VolumeX className="w-4 h-4 text-[#D4AF37]" />
          <span>الصامت التلقائي</span>
          {geofenceResult.shouldSilence && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('qibla')}
          className={`flex-1 py-2 px-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'qibla'
              ? 'bg-[#184232] text-[#D4AF37] shadow-md border border-[#D4AF37]/30'
              : 'text-[#D9CCA7]/70 hover:text-[#FAF8F5]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>القبلة</span>
        </button>
      </div>

      {/* VIEW 1: NEARBY MOSQUES & ADD MOSQUE */}
      {activeSubTab === 'mosques' && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Header Controls */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[#FAF8F5]">المساجد والمصليات</span>
              <span className="text-xs text-[#D9CCA7]/60 mr-1.5">({filteredMosques.length})</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-1 text-xs font-bold text-[#07130F] bg-gradient-to-r from-[#D4AF37] to-[#E5C358] px-3 py-1.5 rounded-xl active:scale-95 transition-all shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة مسجد</span>
              </button>

              <button
                onClick={() => { if (liveUserLat !== null && liveUserLng !== null) void loadMosques(liveUserLat, liveUserLng); }}
                disabled={isLoadingMosques}
                className="p-1.5 rounded-xl bg-[#0D221A] border border-[#1B4031] text-[#D9CCA7] hover:text-white"
                title="تحديث المساجد"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMosques ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setFilterJumuahOnly(!filterJumuahOnly)}
              className={`px-3 py-1 rounded-lg border transition-all ${
                filterJumuahOnly
                  ? 'bg-[#184232] text-[#D4AF37] border-[#D4AF37]/50 font-bold'
                  : 'bg-[#0D221A] text-[#D9CCA7]/70 border-[#1B4031]'
              }`}
            >
              جوامع الجمعة فقط
            </button>

            <span className="text-[11px] text-[#D9CCA7]/50 mr-auto text-left">
              بحث المساجد: 10 كم
              <span className="mx-1 opacity-60">•</span>
              نطاق الصامت: {autoSilentSettings.radiusMeters}م
            </span>
          </div>

          <MosqueMap mosques={displayMosques} currentLat={distanceOriginLat} currentLng={distanceOriginLng} showUserLocation={hasLiveLocation} />

          {/* Mosques List */}
          {isLoadingMosques ? (
            <div className="text-center py-12 text-xs text-[#D9CCA7]/70 flex flex-col items-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#D4AF37]" />
              <span>جاري استكشاف المساجد المحيطة بك...</span>
            </div>
          ) : filteredMosques.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-[#0D221A] border border-[#1F4536] text-xs text-[#D9CCA7]/70">
              {mosqueSearchError ? (
                <>
                  <p className="font-bold text-amber-300">تعذّر الاتصال بخدمة البحث عن المساجد.</p>
                  <p className="mt-2">تحقق من اتصال الإنترنت ثم اضغط زر التحديث. لم يتم اعتبار هذه الحالة نتيجة بحث فارغة.</p>
                  <p className="mt-2 text-[10px] opacity-60 break-words" dir="ltr">{mosqueSearchError}</p>
                </>
              ) : (
                <>لم يتم العثور على مساجد مسجلة في OpenStreetMap ضمن نطاق 10 كم. يمكنك إضافة مسجد حيك بالنقر على زر &quot;إضافة مسجد&quot;.</>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredMosques.map((mosque) => {
                const isWithinMosqueRadius = hasLiveLocation && mosque.distanceMeters <= autoSilentSettings.radiusMeters;
                const distanceText = !hasLiveLocation
                  ? '...'
                  : mosque.distanceMeters < 1000
                    ? `${mosque.distanceMeters} م`
                    : `${(mosque.distanceMeters / 1000).toFixed(1)} كم`;

                return (
                  <div
                    key={mosque.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 text-[#FAF8F5] ${
                      isWithinMosqueRadius
                        ? 'bg-gradient-to-r from-[#173D2F] to-[#10271E] border-emerald-500/60 shadow-lg shadow-emerald-950/40'
                        : mosque.isCustom
                        ? 'bg-[#0F281E] border-[#D4AF37]/40'
                        : 'bg-[#0D221A] border-[#1F4536] hover:border-[#D4AF37]/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isWithinMosqueRadius
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/50'
                            : mosque.isCustom
                            ? 'bg-[#1C473A] text-[#D4AF37] border border-[#D4AF37]/40'
                            : 'bg-[#143327] border border-[#1D4A39] text-[#D4AF37]'
                        }`}
                      >
                        <MapPin className="w-5 h-5" />
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-sm font-bold text-[#FAF8F5] leading-snug">
                            {mosque.nameAr}
                          </h4>
                          {mosque.isCustom && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#184232] text-[#D4AF37] border border-[#D4AF37]/30">
                              مسجدك المخصص
                            </span>
                          )}
                          {isWithinMosqueRadius && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-900 text-emerald-300 font-bold">
                              أنت داخل المسجد الآن
                            </span>
                          )}
                        </div>

                        {mosque.addressAr && (
                          <p className="text-[11px] text-[#D9CCA7]/60 mt-0.5">
                            {mosque.addressAr}
                          </p>
                        )}

                        {/* Badges */}
                        <div className="flex items-center gap-2 text-[10px] text-[#D9CCA7]/80 mt-1.5">
                          {mosque.hasJumuah && (
                            <span className="text-[#E5C358]">✓ جامع جمعة</span>
                          )}
                          {mosque.hasWomenSection && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>مصلى نساء</span>
                            </>
                          )}
                          {mosque.hasParking && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>مواقف</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums">
                        {distanceText}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {mosque.isCustom && (
                          <button
                            onClick={() => onDeleteCustomMosque(mosque.id)}
                            className="p-1.5 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900/60 transition-colors"
                            title="حذف هذا المسجد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: AUTO-SILENT MODE SETTINGS & ACTIVE GEOFENCE STATUS */}
      {activeSubTab === 'silent' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Active Silent Geofence Status Card */}
          <div
            className={`p-4 rounded-3xl border transition-all ${
              systemSilentConfirmed
                ? 'bg-gradient-to-br from-[#123829] via-[#0E2C20] to-[#081812] border-emerald-400/60 shadow-xl shadow-emerald-950/50'
                : 'bg-[#0D221A] border-[#1F4536]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    systemSilentConfirmed
                      ? 'bg-emerald-500 text-[#07130F] shadow-md shadow-emerald-500/40 animate-pulse'
                      : 'bg-[#143327] text-[#D4AF37]'
                  }`}
                >
                  <VolumeX className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#FAF8F5]">
                    {systemSilentConfirmed ? 'صامت الهاتف مفعّل الآن' : geofenceResult.shouldSilence ? 'تم اكتشاف المسجد — جارٍ التحقق من صامت الهاتف' : 'الوضع الصامت التلقائي بالمسجد'}
                  </h4>
                  <span className="text-[11px] text-[#D9CCA7]/70">
                    {autoSilentSettings.enabled ? 'النظام في وضع الرصد والاستعداد' : 'الخدمة معطلة يدوياً'}
                  </span>
                </div>
              </div>

              {/* Toggle Enable/Disable */}
              <button
                onClick={() => {
                  onUpdateAutoSilentSettings({
                    ...autoSilentSettings,
                    enabled: !autoSilentSettings.enabled,
                  });
                  triggerHaptic('tap');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  autoSilentSettings.enabled
                    ? 'bg-emerald-500 text-[#07130F]'
                    : 'bg-[#183B2E] text-[#D9CCA7]/60'
                }`}
              >
                {autoSilentSettings.enabled ? 'مفعّل ✓' : 'معطّل'}
              </button>
            </div>

            {/* Dynamic Status Details */}
            {systemSilentConfirmed ? (
              <div className="p-3 rounded-2xl bg-[#092218] border border-emerald-500/40 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>أنت متواجد الآن في: {geofenceResult.closestMosque?.nameAr}</span>
                </div>
                <p className="text-[11px] text-emerald-200/80">
                  أكد Android أن وضع رنين الهاتف أصبح صامتاً لمنع الإزعاج أثناء الصلاة.
                  {geofenceResult.restoreAt && (
                    <span className="block mt-0.5 text-[#E5C358] font-bold">
                      ستتم استعادة وضع هاتفك السابق تلقائياً عند المغادرة أو بعد انتهاء وقت الصلاة.
                    </span>
                  )}
                </p>
              </div>
            ) : geofenceResult.shouldSilence ? (
              <div className="p-3 rounded-2xl bg-[#081812] border border-amber-500/40 space-y-1 text-xs text-amber-200">
                <p>تم اكتشاف وجودك داخل نطاق المسجد ووقت الصلاة، لكن لم يتم تأكيد كتم رنين الهاتف من نظام Android بعد.</p>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-[#081812] border border-[#193B2D] space-y-1 text-xs text-[#D9CCA7]/80">
                <p>• يعمل التطبيق على قياس المسافة بين موقعك وأقرب مسجد لمحيطك.</p>
                <p>• عند الدخول لنطاق {autoSilentSettings.radiusMeters} متر من المسجد أثناء وقت الصلاة، يُكتم الهاتف تلقائياً.</p>
                <p>• تُستعاد إعدادات الصوت السابقة فور خروجك من المسجد أو بعد {autoSilentSettings.durationMinutes} دقيقة.</p>
              </div>
            )}

            {/* Simulator Button for Instant Verification */}
            <div className="mt-3 pt-3 border-t border-[#1C4233] flex items-center justify-between">
              <span className="text-[11px] text-[#D9CCA7]/70">محاكاة الدخول للمسجد للتجربة:</span>
              <button
                onClick={onToggleSimulateInside}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isSimulatedInsideMosque
                    ? 'bg-red-950 text-red-300 border border-red-700/50'
                    : 'bg-[#153A2D] text-[#D4AF37] border border-[#D4AF37]/40 hover:bg-[#1C473A]'
                }`}
              >
                {isSimulatedInsideMosque ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>إنهاء المحاكاة والخروج</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>تجربة تفعيل الصامت الآن</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Configurable Parameters */}
          <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3.5 text-xs">
            <h4 className="font-bold text-sm text-[#E5C358] flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-[#D4AF37]" />
              <span>خيارات وضوابط الصامت التلقائي</span>
            </h4>

            {/* Radius */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#FAF8F5]">نصف قطر محيط المسجد:</span>
                <span className="font-mono font-bold text-[#D4AF37]">{autoSilentSettings.radiusMeters} متر</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[5, 10, 50, 100, 150, 200].map((r) => (
                  <button
                    key={r}
                    onClick={() => onUpdateAutoSilentSettings({ ...autoSilentSettings, radiusMeters: r })}
                    className={`py-1.5 rounded-xl font-bold transition-all ${
                      autoSilentSettings.radiusMeters === r
                        ? 'bg-[#D4AF37] text-[#07130F]'
                        : 'bg-[#081812] border border-[#1A3D2F] text-[#D9CCA7]/70'
                    }`}
                  >
                    {r} م
                  </button>
                ))}
              </div>
            </div>

            {/* Automatic ringer mode */}
            <div className="space-y-2 pt-2 border-t border-[#17382B]">
              <span className="text-[#FAF8F5] block font-semibold">طريقة كتم الهاتف:</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateAutoSilentSettings({ ...autoSilentSettings, mode: 'silent' })}
                  aria-pressed={autoSilentSettings.mode === 'silent'}
                  className={`rounded-xl border px-3 py-3 text-center transition-all ${autoSilentSettings.mode === 'silent' ? 'bg-[#D4AF37] text-[#07130F] border-[#D4AF37] font-bold' : 'bg-[#081812] border-[#1A3D2F] text-[#D9CCA7]/80'}`}
                >
                  <span className="block">صامت فقط</span>
                  <span className="block text-[10px] mt-1 opacity-75">من دون اهتزاز</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAutoSilentSettings({ ...autoSilentSettings, mode: 'vibrate' })}
                  aria-pressed={autoSilentSettings.mode === 'vibrate'}
                  className={`rounded-xl border px-3 py-3 text-center transition-all ${autoSilentSettings.mode === 'vibrate' ? 'bg-[#D4AF37] text-[#07130F] border-[#D4AF37] font-bold' : 'bg-[#081812] border-[#1A3D2F] text-[#D9CCA7]/80'}`}
                >
                  <span className="block">صامت + اهتزاز</span>
                  <span className="block text-[10px] mt-1 opacity-75">كتم الرنين مع الاهتزاز</span>
                </button>
              </div>
              <span className="text-[10px] text-[#D9CCA7]/60 block">يُحفظ اختيارك ويُطبّق تلقائياً عند دخول نطاق المسجد خلال وقت الصلاة.</span>
            </div>

            {/* Duration */}
            <div className="space-y-1.5 pt-2 border-t border-[#17382B]">
              <div className="flex items-center justify-between">
                <span className="text-[#FAF8F5]">مدة الصامت بعد دخول وقت الصلاة:</span>
                <span className="font-mono font-bold text-[#D4AF37]">{autoSilentSettings.durationMinutes} دقيقة</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[20, 30, 40, 50].map((d) => (
                  <button
                    key={d}
                    onClick={() => onUpdateAutoSilentSettings({ ...autoSilentSettings, durationMinutes: d })}
                    className={`py-1.5 rounded-xl font-bold transition-all ${
                      autoSilentSettings.durationMinutes === d
                        ? 'bg-[#D4AF37] text-[#07130F]'
                        : 'bg-[#081812] border border-[#1A3D2F] text-[#D9CCA7]/70'
                    }`}
                  >
                    {d} دقيقة
                  </button>
                ))}
              </div>
            </div>

            {/* Both mosque presence and an active prayer time are always required. */}
            <div className="pt-2 border-t border-[#17382B]">
              <span className="text-[#FAF8F5] block">تفعيل الصامت عند اجتماع شرطَي المسجد ووقت الصلاة</span>
              <span className="text-[10px] text-[#D9CCA7]/60 block">
                لن يتحول الهاتف إلى الصامت إلا بعد تأكيد وجودك داخل مسجد وبدء وقت الأذان.
              </span>
            </div>
          </div>

          {/* Android Permissions & Background Geofencing Notice */}
          <div className="p-3.5 rounded-2xl bg-[#091812] border border-[#1C4233] space-y-1.5 text-xs text-[#D9CCA7]/80">
            <div className="flex items-center gap-1.5 text-[#E5C358] font-bold">
              <ShieldAlert className="w-4 h-4 text-[#D4AF37]" />
              <span>صلاحيات نظام أندرويد والعمل في الخلفية</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#D9CCA7]/70">
              داخل متصفح الويب، يعمل رصد الموقع أثناء استخدام التطبيق. ولتفعيل ميزة وضع المسجد الصامت في خلفية نظام أندرويد بالكامل أثناء قفل الهاتف:
              <br />
              عند تحويل التطبيق لـ APK عبر Capacitor، يتكامل النظام مع خدمة <code>GeofencingClient</code> وصلاحية الوصول لسياسة عدم الإزعاج (<code>ACCESS_NOTIFICATION_POLICY</code>) ليتحول هاتف أندرويد بالكامل لوضع الصامت (Do Not Disturb) عند عبور عتبة المسجد دون الحاجة لفتح الشاشة.
            </p>
          </div>
        </div>
      )}

      {/* VIEW 3: QIBLA COMPASS */}
      {activeSubTab === 'qibla' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-3xl bg-gradient-to-b from-[#122E23] via-[#0E261D] to-[#0A1A14] border border-[#D4AF37]/30 p-6 shadow-2xl flex flex-col items-center text-center relative overflow-hidden">
            <div className="mb-2">
              <span className="text-xs text-[#D9CCA7]/80 block mb-0.5">زاوية القبلة من {hasLiveLocation ? 'موقعك الحالي' : cityName}</span>
              <div className="flex items-center justify-center gap-2">
                <span className="text-3xl font-extrabold font-mono text-[#E5C358] tabular-nums">
                  {qiblaInfo.bearingRounded}°
                </span>
                <span className="text-sm font-bold text-[#FAF8F5]">
                  {qiblaInfo.directionNameAr}
                </span>
              </div>
              <span className="text-[11px] text-[#D9CCA7]/60 block mt-1">
                {qiblaInfo.distanceKm.toLocaleString('en-US')} كم إلى الكعبة المشرفة
              </span>
            </div>

            <div
              className={`my-2 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                isAlignedWithQibla
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 scale-105'
                  : 'bg-[#081812] text-[#D9CCA7]/60 border border-[#1C4233]'
              }`}
            >
              {isAlignedWithQibla ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>أنت تواجه القبلة الآن بشكل دقيق</span>
                </>
              ) : (
                <span>قم بتدوير الهاتف باتجاه السهم الذهبي</span>
              )}
            </div>

            {/* Compass Dial */}
            <div className="relative w-64 h-64 my-4 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-2 border-[#1E4D3B] bg-[#071610] shadow-inner shadow-black"
                style={{
                  transform: `rotate(${-currentHeading}deg)`,
                  transition: hasCompassSensor ? 'transform 0.15s ease-out' : 'none',
                }}
              >
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-xs font-extrabold text-red-500">
                  ش
                </div>
                <div className="absolute top-1/2 right-2 -translate-y-1/2 text-xs font-bold text-[#D9CCA7]/60">
                  ش
                </div>
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs font-bold text-[#D9CCA7]/60">
                  ج
                </div>
                <div className="absolute top-1/2 left-2 -translate-y-1/2 text-xs font-bold text-[#D9CCA7]/60">
                  غ
                </div>
              </div>

              {/* Kaaba Center Icon */}
              <div
                className={`relative z-10 w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
                  isAlignedWithQibla
                    ? 'bg-[#D4AF37] text-[#07130F] shadow-lg shadow-[#D4AF37]/50 scale-110'
                    : 'bg-[#15382B] text-[#D4AF37] border border-[#D4AF37]/40'
                }`}
              >
                <div className="w-7 h-7 bg-[#1A1A1A] border-t-2 border-[#D4AF37] rounded-sm flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-2.5 bg-[#D4AF37]/80 rounded-t-xs" />
                </div>
              </div>

              {/* Rotating Needle */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{
                  transform: `rotate(${needleRotation}deg)`,
                  transition: hasCompassSensor ? 'transform 0.15s ease-out' : 'transform 0.3s ease-out',
                }}
              >
                <div className="relative h-56 flex flex-col items-center">
                  <div
                    className={`w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[36px] ${
                      isAlignedWithQibla ? 'border-b-[#F3E5AB] drop-shadow-[0_0_8px_#D4AF37]' : 'border-b-[#D4AF37]'
                    }`}
                  />
                  <div className="w-1.5 h-16 bg-gradient-to-b from-[#D4AF37] to-transparent" />
                  <div className="flex-1" />
                  <div className="w-2 h-2 rounded-full bg-[#1A382C]" />
                </div>
              </div>
            </div>

            {!hasCompassSensor ? (
              <div className="w-full mt-2 p-3 rounded-2xl bg-[#091812] border border-[#1B4031] text-xs text-[#D9CCA7]/80">
                <div className="flex items-center gap-1.5 text-[#E5C358] mb-1 font-semibold">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>حساس البوصلة غير متاح حالياً</span>
                </div>
                <p>يظهر اتجاه القبلة محسوباً من الشمال الحقيقي، لكن لا يمكن تحديد اتجاه الهاتف أو تأكيد مواجهة القبلة دون قراءة موثوقة من الحساس.</p>
              </div>
            ) : (
              <div className="text-[11px] text-emerald-400/90 flex items-center gap-1 mt-1">
                <Navigation className="w-3.5 h-3.5 animate-pulse" />
                <span>حساس اتجاه الهاتف نشط ومباشر</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Mosque Modal */}
      <AddMosqueModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddMosque={onAddCustomMosque}
        onCurrentLocationDetected={onCurrentLocationDetected}
        defaultLat={userLat}
        defaultLng={userLng}
      />
    </div>
  );
};
