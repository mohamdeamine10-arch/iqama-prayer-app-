import { App as CapacitorApp } from '@capacitor/app';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BookOpen } from 'lucide-react';
import { Header } from './components/Header';
import { NextPrayerCard } from './components/NextPrayerCard';
import { PrayerList } from './components/PrayerList';
import { QiyamCard } from './components/QiyamCard';
import { BottomNav, MainTab } from './components/BottomNav';
import { QuranView } from './components/QuranView';
import { MosquesAndQiblaView } from './components/MosquesAndQiblaView';
import { SettingsView } from './components/SettingsView';
import { CitySelectorModal } from './components/CitySelectorModal';
import { MonthlyCalendarModal } from './components/MonthlyCalendarModal';
import { AndroidWidgetView } from './components/AndroidWidgetView';
import { AdhanSelectorModal } from './components/AdhanSelectorModal';
import { AdhkarLibrary } from './components/AdhkarLibrary';

import { City, CustomMosque, PrayerId, UserPreferences, AutoSilentSettings } from './types';
import { findCityById, getRecommendedMethodForCountry } from './data/cities';
import { findMuezzinById } from './data/adhanMuezzins';
import { loadUserPreferences, saveUserPreferences } from './utils/storage';
import {
  calculateDayPrayerTimes,
  CALCULATION_METHODS,
  getProcessedPrayerTimes,
} from './utils/prayerEngine';
import { getHijriDate, formatGregorianArabic } from './utils/hijriCalendar';
import {
  playAdhanByType,
  playIqamaAudio,
  stopAnyActiveAudio,
  triggerHaptic,
  showPrayerNotification,
  subscribeAudioState,
} from './utils/audioNotification';
import { getPreciseDevicePosition, LocationResult } from './utils/locationService';
import { evaluateMosqueGeofence } from './utils/silentModeService';
import { fetchNearbyMosques } from './data/mosquesData';
import { VolumeX } from 'lucide-react';

export default function App() {
  // Preferences
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadUserPreferences());

  // Navigation
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showQuranMushafChooser, setShowQuranMushafChooser] = useState(false);
  const [quranMushaf, setQuranMushaf] = useState<'hafs' | 'warsh'>(() => {
    try { return localStorage.getItem('iqama_quran_mushaf') === 'warsh' ? 'warsh' : 'hafs'; } catch { return 'hafs'; }
  });
  const openQuranMushafChooser = () => setShowQuranMushafChooser(true);
  useEffect(() => {
    const closeQuranChooserOnBack = (event: Event) => {
      if (!showQuranMushafChooser) return;
      event.preventDefault();
      setShowQuranMushafChooser(false);
    };
    window.addEventListener('iqama:back', closeQuranChooserOnBack);
    return () => window.removeEventListener('iqama:back', closeQuranChooserOnBack);
  }, [showQuranMushafChooser]);
  const chooseQuranMushaf = (mushaf: 'hafs' | 'warsh') => {
    setQuranMushaf(mushaf);
    try { localStorage.setItem('iqama_quran_mushaf', mushaf); } catch {}
    setShowQuranMushafChooser(false);
    setActiveTab('quran');
  };
  const [showWelcome, setShowWelcome] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowWelcome(false), 3200);
    return () => window.clearTimeout(timer);
  }, []);

  // Keep the latest tab available to one stable native/browser Back listener.
  const activeTabRef = useRef<MainTab>(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // Android hardware Back and browser Back return to home; Back on home exits Android.
  useEffect(() => {
    let mounted = true;
    let nativeBackListener: { remove: () => Promise<void> } | undefined;
    const pushAppHistory = () => window.history.pushState({ iqamaApp: true }, '', window.location.href);
    const handleNestedBack = () => {
      const nestedBack = new CustomEvent('iqama:back', { cancelable: true });
      window.dispatchEvent(nestedBack);
      if (nestedBack.defaultPrevented) return true;
      if ((window as any).__iqamaPrayerModalOpen) {
        window.dispatchEvent(new Event('iqama:close-prayer-modal'));
        return true;
      }
      return false;
    };
    const handleBrowserBack = () => {
      if (!handleNestedBack() && activeTabRef.current !== 'home') setActiveTab('home');
      pushAppHistory();
    };

    pushAppHistory();
    window.addEventListener('popstate', handleBrowserBack);

    CapacitorApp.addListener('backButton', () => {
      if (handleNestedBack()) return;
      if (activeTabRef.current !== 'home') setActiveTab('home');
      else void CapacitorApp.exitApp();
    }).then((listener) => {
      if (mounted) nativeBackListener = listener;
      else void listener.remove();
    }).catch(() => {
      // Native bridge is unavailable in a browser preview.
    });

    return () => {
      mounted = false;
      window.removeEventListener('popstate', handleBrowserBack);
      if (nativeBackListener) void nativeBackListener.remove();
    };
  }, []);

  // Modals
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isMonthlyCalendarOpen, setIsMonthlyCalendarOpen] = useState(false);
  const [isAdhanModalOpen, setIsAdhanModalOpen] = useState(false);
  useEffect(() => {
    (window as any).__iqamaPrayerModalOpen = isAdhanModalOpen;
  }, [isAdhanModalOpen]);
  useEffect(() => {
    const closePrayerModal = () => setIsAdhanModalOpen(false);
    window.addEventListener('iqama:close-prayer-modal', closePrayerModal);
    return () => window.removeEventListener('iqama:close-prayer-modal', closePrayerModal);
  }, []);
  const [adhanModalPrayerId, setAdhanModalPrayerId] = useState<PrayerId | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showDndPermissionPrompt, setShowDndPermissionPrompt] = useState(false);
  const [systemRingerSilent, setSystemRingerSilent] = useState(false);
  const [showBackgroundLocationPrompt, setShowBackgroundLocationPrompt] = useState(false);
  const [geofenceSyncNonce, setGeofenceSyncNonce] = useState(0);
  const [gpsWatchNonce, setGpsWatchNonce] = useState(0);
  const lastResumeRefreshRef = useRef(0);

  // Live Time
  const [currentTime, setCurrentTime] = useState(new Date());

  // Audio preview state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Auto-Silent geofence state & simulation
  const [isSimulatedInsideMosque, setIsSimulatedInsideMosque] = useState(false);
  const [mosquesList, setMosquesList] = useState<any[]>([]);
  const [mosqueDataReady, setMosqueDataReady] = useState(false);
  // Live device GPS is used only for mosque geofencing; prayer-time coordinates remain unchanged.
  const [liveGpsFix, setLiveGpsFix] = useState<{ lat: number; lng: number; accuracy: number; timestamp: number } | null>(null);
  const [confirmedGeofenceInside, setConfirmedGeofenceInside] = useState(false);
  // Location is authoritative only after three consecutive accurate samples.
  // Unknown/stale GPS must never be interpreted as a confirmed mosque exit.
  const [geofenceEvaluationReady, setGeofenceEvaluationReady] = useState(false);
  const geofenceSamplesRef = useRef(0);


  // Prayer alarm fired tracking
  const lastTriggeredPrayerRef = useRef<string | null>(null);
  const lastTriggeredIqamaRef = useRef<string | null>(null);


  // Stop both WebView and native Adhan playback when Android reports a call or volume-key stop.
  useEffect(() => {
    const stopAdhan = () => stopAnyActiveAudio();
    window.addEventListener('iqama:stop-adhan', stopAdhan);
    return () => window.removeEventListener('iqama:stop-adhan', stopAdhan);
  }, []);

  // Subscribe to audio state
  useEffect(() => {
    const unsub = subscribeAudioState((playing) => {
      setIsPlayingAudio(playing);
    });
    return unsub;
  }, []);

  // Save preferences whenever they change
  useEffect(() => {
    saveUserPreferences(preferences);
    try { (window as any).AndroidNative?.setAdhanMotionStopSettings?.(preferences.stopAdhanOnFlip === true, preferences.stopAdhanOnShake === true); } catch { /* Native bridge unavailable in browser preview. */ }
  }, [preferences]);

  // Live timer tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Determine current active coordinates & city
  const currentCity = useMemo(() => {
    return findCityById(preferences.selectedCityId);
  }, [preferences.selectedCityId]);

  const activeLat = preferences.customCoords?.lat ?? currentCity.lat;
  const activeLng = preferences.customCoords?.lng ?? currentCity.lng;
  const customCoordsName = preferences.customCoords?.cityName ?? null;
  const currentCountryName = preferences.customCoords?.countryName || currentCity.countryAr;
  const currentCountryCode = preferences.customCoords?.countryCode || currentCity.countryCode;

  // Recommended official calculation method for current country
  const recommendedMethodId = useMemo(() => {
    return getRecommendedMethodForCountry(currentCountryCode, currentCountryName);
  }, [currentCountryCode, currentCountryName]);

  // If auto method selection is enabled and country changes, auto-set method
  useEffect(() => {
    if (preferences.autoMethodSelection && preferences.methodId !== recommendedMethodId) {
      setPreferences((prev) => ({
        ...prev,
        methodId: recommendedMethodId,
      }));
    }
  }, [preferences.autoMethodSelection, recommendedMethodId]);

  // Selected calculation method
  const currentMethod = useMemo(() => {
    return (
      CALCULATION_METHODS.find((m) => m.id === preferences.methodId) ||
      CALCULATION_METHODS[0]
    );
  }, [preferences.methodId]);

  // Astronomical calculations
  const prayerTimesData = useMemo(() => {
    const tzOffsetHours = -currentTime.getTimezoneOffset() / 60;

    // Today
    const todayRaw = calculateDayPrayerTimes(
      currentTime,
      activeLat,
      activeLng,
      tzOffsetHours,
      currentMethod,
      preferences.asrMethod
    );

    // Tomorrow
    const tomorrowDate = new Date(currentTime);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowTimezoneOffsetHours = -tomorrowDate.getTimezoneOffset() / 60;
    const tomorrowRaw = calculateDayPrayerTimes(
      tomorrowDate,
      activeLat,
      activeLng,
      tomorrowTimezoneOffsetHours,
      currentMethod,
      preferences.asrMethod
    );

    // Yesterday
    const yesterdayDate = new Date(currentTime);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayTimezoneOffsetHours = -yesterdayDate.getTimezoneOffset() / 60;
    const yesterdayRaw = calculateDayPrayerTimes(
      yesterdayDate,
      activeLat,
      activeLng,
      yesterdayTimezoneOffsetHours,
      currentMethod,
      preferences.asrMethod
    );

    return getProcessedPrayerTimes(
      currentTime,
      todayRaw,
      tomorrowRaw,
      yesterdayRaw,
      preferences
    );
  }, [currentTime, activeLat, activeLng, currentMethod, preferences]);

  // Dates
  const hijriDate = useMemo(() => {
    return getHijriDate(currentTime, preferences.hijriOffset);
  }, [currentTime, preferences.hijriOffset]);

  const gregorianDate = useMemo(() => {
    return formatGregorianArabic(currentTime);
  }, [currentTime]);

  // Foreground GPS polling is deliberately rate-limited to once per minute.
  // Android background mosque entry/exit remains handled by native GeofencingClient.
  const shouldTrackMosqueLocation = preferences.autoSilent.enabled || activeTab === 'mosques';
  useEffect(() => {
    if (!shouldTrackMosqueLocation) {
      setLiveGpsFix(null);
      setConfirmedGeofenceInside(false);
      setGeofenceEvaluationReady(false);
      geofenceSamplesRef.current = 0;
      return;
    }

    let cancelled = false;
    let timer: number | null = null;
    let requestInFlight = false;

    const stopTimer = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    };

    const pollLocation = async () => {
      if (cancelled || document.visibilityState !== 'visible' || requestInFlight) return;
      requestInFlight = true;
      try {
        const position = await getPreciseDevicePosition(30000);
        if (!cancelled && Number.isFinite(position.accuracy) && position.accuracy <= 150) {
          setLiveGpsFix({
            lat: position.latitude,
            lng: position.longitude,
            accuracy: position.accuracy,
            timestamp: Date.now(),
          });
        }
      } catch {
        // Preserve the last verified fix after a temporary GPS failure.
      } finally {
        requestInFlight = false;
        if (!cancelled && document.visibilityState === 'visible') {
          timer = window.setTimeout(pollLocation, 60000);
        }
      }
    };

    const handleVisibility = () => {
      stopTimer();
      if (document.visibilityState === 'visible') void pollLocation();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    void pollLocation();

    return () => {
      cancelled = true;
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [shouldTrackMosqueLocation, gpsWatchNonce]);

  // Load mosque boundaries around the live device GPS, never the prayer-time city coordinates.
  // Refresh only after meaningful movement or five minutes to avoid repeated Overpass requests.
  const lastGeofenceMosqueFetchRef = useRef<{ lat: number; lng: number; timestamp: number } | null>(null);
  const geofenceMosqueRequestRef = useRef(0);
  useEffect(() => {
    if (!liveGpsFix || !Number.isFinite(liveGpsFix.lat) || !Number.isFinite(liveGpsFix.lng)) {
      // No live GPS means no nearby lookup, but custom mosque geofences can still be synchronized.
      setMosqueDataReady(true);
      return;
    }

    const previous = lastGeofenceMosqueFetchRef.current;
    const distanceFromPrevious = previous
      ? 6371000 * 2 * Math.asin(Math.sqrt(
          Math.sin(((liveGpsFix.lat - previous.lat) * Math.PI) / 360) ** 2 +
          Math.cos((previous.lat * Math.PI) / 180) *
          Math.cos((liveGpsFix.lat * Math.PI) / 180) *
          Math.sin(((liveGpsFix.lng - previous.lng) * Math.PI) / 360) ** 2
        ))
      : Number.POSITIVE_INFINITY;
    const elapsedMs = previous ? Date.now() - previous.timestamp : Number.POSITIVE_INFINITY;
    if (previous && distanceFromPrevious < 750 && elapsedMs < 5 * 60 * 1000) return;

    let cancelled = false;
    const requestId = ++geofenceMosqueRequestRef.current;
    setMosqueDataReady(false);
    fetchNearbyMosques(liveGpsFix.lat, liveGpsFix.lng)
      .then((data) => {
        if (cancelled || requestId !== geofenceMosqueRequestRef.current) return;
        setMosquesList(data);
        lastGeofenceMosqueFetchRef.current = {
          lat: liveGpsFix.lat,
          lng: liveGpsFix.lng,
          timestamp: Date.now(),
        };
        geofenceSamplesRef.current = 0;
        setGeofenceEvaluationReady(false);
        setMosqueDataReady(true);
      })
      .catch(() => {
        if (cancelled || requestId !== geofenceMosqueRequestRef.current) return;
        // Do not evaluate stale mosque boundaries as if they belonged to the new GPS area.
        setMosquesList([]);
        setMosqueDataReady(true);
      });
    return () => { cancelled = true; };
  }, [liveGpsFix?.lat, liveGpsFix?.lng, liveGpsFix?.timestamp]);

  // Evaluate Mosque Geofence (Auto Silent Mode)
  const geofenceStatus = useMemo(() => {
    if (isSimulatedInsideMosque) {
      return {
        isInsideMosque: true,
        closestMosque: preferences.customMosques[0] || mosquesList[0] || { nameAr: 'مسجد الحي' },
        distanceMeters: 25,
        shouldSilence: true,
        activePrayerName: 'وقت الصلاة المفروضة',
        restoreAt: new Date(Date.now() + preferences.autoSilent.durationMinutes * 60000),
      };
    }
    const gpsIsFresh = !!liveGpsFix && Date.now() - liveGpsFix.timestamp < 90000 && liveGpsFix.accuracy <= 100;
    if (!gpsIsFresh) {
      return {
        isInsideMosque: false, closestMosque: null, distanceMeters: null,
        shouldSilence: false, activePrayerName: null, restoreAt: null,
      };
    }
    return evaluateMosqueGeofence(
      liveGpsFix!.lat,
      liveGpsFix!.lng,
      mosquesList,
      preferences.customMosques,
      prayerTimesData.prayers,
      preferences.autoSilent,
      currentTime,
      confirmedGeofenceInside,
      liveGpsFix!.accuracy
    );
  }, [
    isSimulatedInsideMosque,
    activeLat,
    activeLng,
    mosquesList,
    preferences.customMosques,
    prayerTimesData.prayers,
    preferences.autoSilent,
    currentTime,
    liveGpsFix,
    confirmedGeofenceInside,
  ]);

  // Require three consecutive valid GPS evaluations before changing the geofence state.
  useEffect(() => {
    if (isSimulatedInsideMosque) {
      geofenceSamplesRef.current = 3;
      setConfirmedGeofenceInside(true);
      setGeofenceEvaluationReady(true);
      return;
    }
    if (!preferences.autoSilent.enabled) {
      geofenceSamplesRef.current = 0;
      setConfirmedGeofenceInside(false);
      setGeofenceEvaluationReady(true);
      return;
    }
    const gpsAgeMs = liveGpsFix ? Date.now() - liveGpsFix.timestamp : Number.POSITIVE_INFINITY;
    if (!mosqueDataReady || !liveGpsFix || gpsAgeMs < 0 || gpsAgeMs >= 90000 || liveGpsFix.accuracy > 100) {
      geofenceSamplesRef.current = 0;
      // Missing, stale, inaccurate GPS or not-yet-loaded mosque boundaries are unknown,
      // never evidence that the user has left a mosque.
      setGeofenceEvaluationReady(false);
      return;
    }
    const lastSample = (geofenceSamplesRef as any).lastTimestamp || 0;
    if (liveGpsFix.timestamp === lastSample) return;
    (geofenceSamplesRef as any).lastTimestamp = liveGpsFix.timestamp;
    const candidateInside = geofenceStatus.isInsideMosque;
    geofenceSamplesRef.current = candidateInside ? Math.max(0, geofenceSamplesRef.current) + 1 : Math.min(0, geofenceSamplesRef.current) - 1;
    if (geofenceSamplesRef.current >= 3) {
      setConfirmedGeofenceInside(true);
      setGeofenceEvaluationReady(true);
    }
    if (geofenceSamplesRef.current <= -3) {
      setConfirmedGeofenceInside(false);
      setGeofenceEvaluationReady(true);
    }
  }, [geofenceStatus.isInsideMosque, liveGpsFix, preferences.autoSilent.enabled, isSimulatedInsideMosque, mosqueDataReady]);

  // Expose only the confirmed state to the automatic ringer controller.
  const stableGeofenceStatus = useMemo(() => {
    const isInsideMosque = isSimulatedInsideMosque || confirmedGeofenceInside;
    const prayerWindowAllowsSilence = !!geofenceStatus.activePrayerName;
    return {
      ...geofenceStatus,
      isInsideMosque,
      // Both conditions are mandatory: confirmed mosque presence AND active prayer time.
      shouldSilence: confirmedGeofenceInside && prayerWindowAllowsSilence,
    };
  }, [geofenceStatus, confirmedGeofenceInside]);

  // Precompute seven days of prayer windows so native geofencing keeps working
  // even if the app stays closed for several days in a row.
  const nativeFuturePrayerTimes = useMemo(() => {
    const timestamps: number[] = [];
    for (let offset = 1; offset <= 7; offset += 1) {
      const date = new Date(currentTime);
      date.setDate(date.getDate() + offset);
      const raw = calculateDayPrayerTimes(
        date,
        activeLat,
        activeLng,
        -date.getTimezoneOffset() / 60,
        currentMethod,
        preferences.asrMethod
      );
      timestamps.push(raw.fajr.getTime(), raw.dhuhr.getTime(), raw.asr.getTime(), raw.maghrib.getTime(), raw.isha.getTime());
    }
    return timestamps;
  }, [
    currentTime.getFullYear(),
    currentTime.getMonth(),
    currentTime.getDate(),
    activeLat,
    activeLng,
    currentMethod,
    preferences.asrMethod,
  ]);

  // Register mosque boundaries with Android so entry/exit can be detected while the WebView is backgrounded.
  // Stable timestamp keys prevent a geofence re-registration on every one-second clock tick.
  const nativePrayerWindowsKey = [
    ...prayerTimesData.prayers.filter((prayer) => prayer.isPrayer).map((prayer) => prayer.time.getTime()),
    ...nativeFuturePrayerTimes,
  ].join(',');

  useEffect(() => {
    const native = (window as any).AndroidNative;
    if (!native?.syncMosqueGeofences) return;
    // Do not send an empty, not-yet-loaded mosque list to Android: that would
    // remove valid registrations and clear persisted manual-dismissal state.
    if (preferences.autoSilent.enabled && !mosqueDataReady) return;

    const prayerTimestamps = new Set([
      ...prayerTimesData.prayers.filter((prayer) => prayer.isPrayer).map((prayer) => prayer.time.getTime()),
      ...nativeFuturePrayerTimes,
    ]);
    const prayerWindows = Array.from(prayerTimestamps).map((time) => ({
      startMs: time,
      endMs: time + preferences.autoSilent.durationMinutes * 60 * 1000,
    }));

    const customPlaces = preferences.customMosques.map((mosque) => ({
      id: `custom-${mosque.id}`,
      name: mosque.nameAr,
      lat: mosque.lat,
      lng: mosque.lng,
      radiusMeters: mosque.radiusMeters || preferences.autoSilent.radiusMeters,
    }));
    const nearbyPlaces = mosquesList
      .filter((mosque) => mosque.id != null && mosque.lat != null && mosque.lng != null && Number.isFinite(Number(mosque.lat)) && Number.isFinite(Number(mosque.lng)))
      .map((mosque) => ({
        id: `nearby-${String(mosque.id)}`,
        name: mosque.nameAr || mosque.name || 'مسجد',
        lat: Number(mosque.lat),
        lng: Number(mosque.lng),
        radiusMeters: preferences.autoSilent.radiusMeters,
      }));
    const uniquePlaces = new Map<string, { id: string; name: string; lat: number; lng: number; radiusMeters: number }>();
    [...customPlaces, ...nearbyPlaces].forEach((place) => uniquePlaces.set(place.id, place));

    const config = {
      enabled: preferences.autoSilent.enabled,
      onlyDuringPrayerTimes: true,
      ringerMode: preferences.autoSilent.mode,
      durationMinutes: preferences.autoSilent.durationMinutes,
      mosques: Array.from(uniquePlaces.values()).slice(0, 90),
      prayerWindows,
    };

    try {
      const result = native.syncMosqueGeofences(JSON.stringify(config));
      if (result === 'NEEDS_BACKGROUND_LOCATION_PERMISSION') {
        // Keep the first-run location gate visible until Android grants background access.
        setShowBackgroundLocationPrompt(true);
      } else if (result === 'NEEDS_FINE_LOCATION_PERMISSION') {
        setToastMessage('يلزم السماح باستخدام الموقع الدقيق أثناء استعمال التطبيق لتفعيل اكتشاف المساجد تلقائياً. اختر الموقع الدقيق وليس التقريبي.');
        setTimeout(() => setToastMessage(null), 4000);
      } else if (typeof result === 'string' && result.startsWith('REGISTERING:')) {
        // REGISTERING only means the async Play Services request was started.
        // Confirm the final native result before declaring background geofencing ready.
        const verifyNativeRegistration = (attempt = 0) => {
          window.setTimeout(() => {
            try {
              if (!native.getMosqueGeofenceStatus) return;
              const status = JSON.parse(native.getMosqueGeofenceStatus());
              if (status.status === 'REGISTERED' && Number(status.registeredCount) > 0) {
                setShowBackgroundLocationPrompt(false);
                return;
              }
              if (status.status === 'FAILED') {
                console.warn('Native mosque geofence registration failed:', status.lastError || 'Unknown error');
                setToastMessage('تعذر تسجيل مواقع المساجد في الخلفية. تحقق من أذونات الموقع وخدمات Google.');
                window.setTimeout(() => setToastMessage(null), 5000);
                return;
              }
              if (attempt < 3) verifyNativeRegistration(attempt + 1);
            } catch (statusError) {
              console.warn('Could not verify native mosque geofence registration:', statusError);
            }
          }, attempt === 0 ? 1000 : 1500);
        };
        verifyNativeRegistration();
      } else if (typeof result === 'string' && result.startsWith('ERROR:')) {
        console.warn('Native mosque geofence registration failed:', result);
      }
    } catch (error) {
      console.warn('Native mosque geofence bridge is unavailable:', error);
    }
  }, [
    preferences.autoSilent.enabled,
    preferences.autoSilent.durationMinutes,
    preferences.autoSilent.radiusMeters,
    preferences.autoSilent.mode,
    preferences.customMosques,
    mosquesList,
    mosqueDataReady,
    nativePrayerWindowsKey,
    nativeFuturePrayerTimes,
    geofenceSyncNonce,
  ]);

  // Re-register native geofences after the user returns from Android's background-location settings.
  useEffect(() => {
    const retryRegistration = () => {
      if (document.visibilityState !== 'visible') return;
      // Android may suspend WebView GPS callbacks in the background. On resume,
      // discard the old fix and restart the watcher so an old location cannot
      // be counted as a fresh mosque entry/exit sample.
      const now = Date.now();
      if (now - lastResumeRefreshRef.current < 1500) return;
      lastResumeRefreshRef.current = now;
      setLiveGpsFix(null);
      setGpsWatchNonce((value) => value + 1);
      setGeofenceSyncNonce((value) => value + 1);
    };
    document.addEventListener('visibilitychange', retryRegistration);
    window.addEventListener('focus', retryRegistration);
    return () => {
      document.removeEventListener('visibilitychange', retryRegistration);
      window.removeEventListener('focus', retryRegistration);
    };
  }, []);

  // Ask for special DND access during first app setup, before the user enters a mosque.
  useEffect(() => {
    const native = (window as any).AndroidNative;
    if (preferences.autoSilent.enabled && native?.hasDndPermission) {
      try {
        if (native.hasDndPermission() === false) setShowDndPermissionPrompt(true);
      } catch {}
    }
  }, [preferences.autoSilent.enabled]);

  // Native ringer state is independent from the selected Adhan sound.
  const ringerSilentByMosqueRef = useRef(false);
  const dndPromptedRef = useRef(false);
  // Manual cancellation stays in effect until the user leaves this mosque/prayer window.
  const manualSilentDismissedRef = useRef(false);
  const nativeDismissalClearedOutsideRef = useRef(false);
  const [manualSilentDismissed, setManualSilentDismissed] = useState(false);

  const handleCancelMosqueSilent = () => {
    const native = (window as any).AndroidNative;
    if (!native?.setRingerSilent) {
      setToastMessage('تعذر التحكم في وضع الرنين على هذا الجهاز');
      return;
    }
    try {
      // Persist the manual override in Android too, otherwise a later native
      // geofence/window refresh could silently re-enable the ringer mode.
      if (typeof native.dismissMosqueSilent === 'function') {
        native.dismissMosqueSilent();
      }
      const result = typeof native.setRingerModeByMosque === 'function'
          ? native.setRingerModeByMosque(false, preferences.autoSilent.mode)
          : 'UNSUPPORTED_RINGER_MODE';
      if (result === 'OK') {
        ringerSilentByMosqueRef.current = false;
        manualSilentDismissedRef.current = true;
        setManualSilentDismissed(true);
        setToastMessage('تم إلغاء الصامت يدوياً واستعادة وضع الرنين');
      } else if (result === 'NEEDS_DND_PERMISSION') {
        setShowDndPermissionPrompt(true);
      } else {
        setToastMessage('لم يتم تغيير وضع الرنين. تحقق من صلاحية عدم الإزعاج');
      }
    } catch {
      setToastMessage('تعذر إلغاء الصامت. حاول مرة أخرى');
    }
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    const native = (window as any).AndroidNative;
    if (!stableGeofenceStatus.shouldSilence) setSystemRingerSilent(false);
    // A missing/low-accuracy GPS fix is unknown, not proof that the user left.
    if (stableGeofenceStatus.isInsideMosque) {
      nativeDismissalClearedOutsideRef.current = false;
    } else if (geofenceEvaluationReady) {
      manualSilentDismissedRef.current = false;
      setManualSilentDismissed(false);
      // Only a confirmed physical exit clears native INSIDE markers. The end of a
      // prayer window while still in the mosque must preserve geofence membership.
      if (mosqueDataReady && !nativeDismissalClearedOutsideRef.current &&
          typeof native?.clearMosqueSilentDismissal === 'function') {
        try {
          native.clearMosqueSilentDismissal();
          nativeDismissalClearedOutsideRef.current = true;
        } catch {}
      }
    }
    // Restore the persisted native override after an app restart or WebView recreation.
    let nativeManualDismissed = false;
    if (stableGeofenceStatus.shouldSilence && typeof native?.isMosqueSilentDismissed === 'function') {
      try {
        nativeManualDismissed = native.isMosqueSilentDismissed() === true;
      } catch {}
    }
    if (nativeManualDismissed) {
      manualSilentDismissedRef.current = true;
      setManualSilentDismissed(true);
    }
    if (stableGeofenceStatus.shouldSilence && !manualSilentDismissedRef.current && !nativeManualDismissed) {
      const alreadySilencedNatively = typeof native?.isRingerSilentByMosque === 'function' && native.isRingerSilentByMosque() === true;
      if (alreadySilencedNatively) {
        ringerSilentByMosqueRef.current = true;
        setSystemRingerSilent(true);
      } else if (native?.setRingerModeByMosque && !ringerSilentByMosqueRef.current) {
        try {
          const result = typeof native.setRingerModeByMosque === 'function'
            ? native.setRingerModeByMosque(true, preferences.autoSilent.mode)
            : 'UNSUPPORTED_RINGER_MODE';
          if (result === 'OK' && !ringerSilentByMosqueRef.current) {
            const verifiedSilent = typeof native.isRingerSilentByMosque === 'function' && native.isRingerSilentByMosque() === true;
            ringerSilentByMosqueRef.current = verifiedSilent;
            setSystemRingerSilent(verifiedSilent);
            if (!verifiedSilent) {
              setToastMessage('لم يؤكد Android تفعيل صامت الهاتف. تحقق من وضع الرنين في الجهاز.');
              setTimeout(() => setToastMessage(null), 4000);
              return;
            }
            dndPromptedRef.current = false;
            setShowDndPermissionPrompt(false);
            triggerHaptic('silent');
            showPrayerNotification(
              '🕌 تم تفعيل الصامت داخل المسجد',
              `أنت الآن في ${stableGeofenceStatus.closestMosque?.nameAr || 'المسجد'}. تم حفظ وضع الرنين السابق وسيُستعاد عند الخروج.`
            );
          } else if (result === 'UNSUPPORTED_RINGER_MODE') {
          setToastMessage('يلزم تحديث مكوّن Android لدعم نمط الصامت المختار.');
          setTimeout(() => setToastMessage(null), 4000);
        } else if (result === 'NEEDS_DND_PERMISSION' && !dndPromptedRef.current) {
            dndPromptedRef.current = true;
            setShowDndPermissionPrompt(true);
          }
        } catch {}
      }
    } else if (geofenceEvaluationReady && native?.setRingerSilent && (
      ringerSilentByMosqueRef.current ||
      (typeof native.isRingerSilentByMosque === 'function' && native.isRingerSilentByMosque() === true)
    )) {
      try {
        const result = typeof native.setRingerModeByMosque === 'function' ? native.setRingerModeByMosque(false, preferences.autoSilent.mode) : 'UNSUPPORTED_RINGER_MODE';
        if (result === 'OK') {
          ringerSilentByMosqueRef.current = false;
          setSystemRingerSilent(false);
          dndPromptedRef.current = false;
          triggerHaptic('tap');
          setShowDndPermissionPrompt(false);
          showPrayerNotification(
            'انتهت فترة الصامت التلقائي',
            'انتهت خدمة الصامت داخل المسجد، وتمت استعادة وضع الرنين السابق للهاتف.'
          );
        } else if (result === 'NEEDS_DND_PERMISSION' && !dndPromptedRef.current) {
          dndPromptedRef.current = true;
          setShowDndPermissionPrompt(true);
        }
      } catch {}
    }
  }, [stableGeofenceStatus.shouldSilence, currentTime, geofenceEvaluationReady, mosqueDataReady]);

  // Send live prayer information to the native Android home-screen widget.
  useEffect(() => {
    const native = (window as any).AndroidNative;
    if (!native?.updatePrayerWidget) return;
    if (currentTime.getSeconds() !== 0 && currentTime.getTime() - (window as any).__iqamaWidgetLastUpdate < 55000) return;
    const next = prayerTimesData.nextPrayer;
    const data = {
      currentTime: currentTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      gregorianDate: gregorianDate.formatted,
      hijriDate: hijriDate.formatted,
      cityName: customCoordsName || currentCity.nameAr,
      prayerName: next.nameAr,
      prayerTime: next.timeFormatted,
      iqamaTime: next.iqamaFormatted,
      fajrTime: prayerTimesData.prayers.find((p) => p.id === 'fajr')?.timeFormatted || '--:--',
      dhuhrTime: prayerTimesData.prayers.find((p) => p.id === 'dhuhr')?.timeFormatted || '--:--',
      asrTime: prayerTimesData.prayers.find((p) => p.id === 'asr')?.timeFormatted || '--:--',
      maghribTime: prayerTimesData.prayers.find((p) => p.id === 'maghrib')?.timeFormatted || '--:--',
      ishaTime: prayerTimesData.prayers.find((p) => p.id === 'isha')?.timeFormatted || '--:--',
      prayerSchedule: (() => {
        const schedule: Array<{ name: string; timeMs: number; iqamaMs: number; time: string; iqama: string }> = [];
        const prayerIds: Array<{ id: PrayerId; name: string }> = [
          { id: 'fajr', name: 'الفجر' }, { id: 'dhuhr', name: 'الظهر' },
          { id: 'asr', name: 'العصر' }, { id: 'maghrib', name: 'المغرب' },
          { id: 'isha', name: 'العشاء' },
        ];
        for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
          const day = new Date(currentTime);
          day.setDate(day.getDate() + dayOffset);
          day.setHours(12, 0, 0, 0);
          const dayRaw = calculateDayPrayerTimes(
            day, activeLat, activeLng, -day.getTimezoneOffset() / 60,
            currentMethod, preferences.asrMethod
          );
          for (const prayer of prayerIds) {
            const prayerDate = dayRaw[prayer.id];
            const iqamaDate = new Date(prayerDate.getTime() + (preferences.iqamaOffsets[prayer.id] || 0) * 60000);
            schedule.push({
              name: prayer.name,
              timeMs: prayerDate.getTime(),
              iqamaMs: iqamaDate.getTime(),
              time: prayerDate.getHours().toString().padStart(2, '0') + ':' + prayerDate.getMinutes().toString().padStart(2, '0'),
              iqama: iqamaDate.getHours().toString().padStart(2, '0') + ':' + iqamaDate.getMinutes().toString().padStart(2, '0'),
            });
          }
        }
        return schedule;
      })(),
      // Count down to iqama while the current prayer's iqama is still ahead.
      // Otherwise keep the normal countdown to the next prayer.
      countdownMs: (() => {
        const now = currentTime.getTime();
        const prayerAt = next.time.getTime();
        const iqamaAt = prayerAt + (next.iqamaMinutes || 0) * 60000;
        const targetAt = now >= prayerAt && now < iqamaAt ? iqamaAt : next.time.getTime();
        return Math.max(0, targetAt - now);
      })(),
      progressPercent: Math.max(0, Math.min(100, Math.round(prayerTimesData.progressRatio * 100))),
      silentActive: systemRingerSilent && stableGeofenceStatus.shouldSilence && !manualSilentDismissed,
      mosqueName: stableGeofenceStatus.closestMosque?.nameAr || '',
      adhanAudio: (findMuezzinById(preferences.adhanSound)?.audioPath || '/audio/makkah.mp3').replace('/audio/', ''),
    };
    try {
      native.updatePrayerWidget(JSON.stringify(data));
      (window as any).__iqamaWidgetLastUpdate = currentTime.getTime();
    } catch {}
  }, [currentTime, prayerTimesData.nextPrayer, prayerTimesData.countdownFormatted, prayerTimesData.progressRatio, gregorianDate.formatted, hijriDate.formatted, stableGeofenceStatus.shouldSilence, manualSilentDismissed, stableGeofenceStatus.closestMosque?.nameAr, preferences.adhanSound]);

  // Keep a stable key for the day's prayer times. The clock ticks every second,
  // but native alarms must only be replaced when a prayer time or setting changes.
  const prayerScheduleKey = prayerTimesData.prayers
    .filter((p) => p.isPrayer)
    .map((p) => `${p.id}:${p.time.getTime()}`)
    .join('|');

  useEffect(() => {
    const native = (window as any).AndroidNative;
    if (!native?.scheduleAlarms) return;

    // Keep a rolling 14-day native schedule so reminders survive WebView closure.
    // The schedule is refreshed whenever the app opens or relevant settings/location change.
    const nowMs = Date.now();
    try { native.setAdhanVolume?.(Math.max(0, Math.min(100, preferences.adhanVolume ?? 100))); } catch {}
    const cityName = customCoordsName || currentCity.nameAr;
    const scheduled: any[] = [];
    const prayerNames: Record<string, string> = {
      fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر',
      asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
    };
    const prayerOrder = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
    const scheduleDays = 14;

    for (let dayOffset = 0; dayOffset < scheduleDays; dayOffset++) {
      const targetDate = new Date();
      targetDate.setHours(12, 0, 0, 0);
      targetDate.setDate(targetDate.getDate() + dayOffset);
      const timezoneOffsetHours = -targetDate.getTimezoneOffset() / 60;
      const raw = calculateDayPrayerTimes(
        targetDate,
        activeLat,
        activeLng,
        timezoneOffsetHours,
        currentMethod,
        preferences.asrMethod
      );
      const idFor = (eventIndex: number) => 10000 + dayOffset * 16 + eventIndex;

      prayerOrder.forEach((prayerId, prayerIndex) => {
        const prayerTime = raw[prayerId];
        const prayerMs = prayerTime.getTime();
        if (prayerId !== 'sunrise' && (preferences.prayerAlarmToggles[prayerId] ?? true)) {
          if (preferences.advanceReminderMinutes > 0) {
            const reminderAt = prayerMs - preferences.advanceReminderMinutes * 60000;
            if (reminderAt > nowMs + 5000) scheduled.push({
              id: idFor(prayerIndex * 2),
              triggerAtMs: reminderAt,
              title: `⏳ اقترب موعد صلاة ${prayerNames[prayerId]}`,
              body: `بقي ${preferences.advanceReminderMinutes} دقائق على أذان ${prayerNames[prayerId]} — ${cityName}`,
              isAdhan: false,
              audioFile: '',
            });
          }
          if (prayerMs > nowMs + 2000 && (preferences.prayerAdhans?.[prayerId] || preferences.adhanSound) !== 'silent') {
            const selectedSound = preferences.prayerAdhans?.[prayerId] || preferences.adhanSound;
            const muezzin = findMuezzinById(selectedSound);
            scheduled.push({
              id: idFor(prayerIndex * 2 + 1),
              triggerAtMs: prayerMs,
              title: `🕌 حان الآن موعد أذان ${prayerNames[prayerId]}`,
              body: `الله أكبر، حان وقت صلاة ${prayerNames[prayerId]} في ${cityName}`,
              isAdhan: true,
              audioFile: (muezzin?.audioPath || '/audio/makkah.mp3').replace('/audio/', ''),
            });
          }
        }
      });

      {
        const fajrMs = raw.fajr.getTime();
        const asrMs = raw.asr.getTime();
        const sunriseMs = raw.sunrise.getTime();
        const adhkarMorningAt = fajrMs + preferences.adhkarMorningReminderOffset * 60000;
        const adhkarEveningAt = asrMs + preferences.adhkarEveningReminderOffset * 60000;
        const sunriseAt = sunriseMs - preferences.sunriseReminderOffset * 60000;

        if (preferences.adhkarMorningReminderEnabled && adhkarMorningAt > nowMs + 5000) {
          scheduled.push({
            id: idFor(12), triggerAtMs: adhkarMorningAt,
            title: '🌅 أذكار الصباح',
            body: 'حان وقت أذكار الصباح، ابدأ يومك بذكر الله.',
            isAdhan: false, audioFile: '',
          });
        }
        if (preferences.adhkarEveningReminderEnabled && adhkarEveningAt > nowMs + 5000) {
          scheduled.push({
            id: idFor(13), triggerAtMs: adhkarEveningAt,
            title: '🌇 أذكار المساء',
            body: 'حان وقت أذكار المساء، اجعل لسانك رطباً بذكر الله.',
            isAdhan: false, audioFile: '',
          });
        }
        if (preferences.sunriseReminderEnabled && sunriseAt > nowMs + 5000) {
          scheduled.push({
            id: idFor(14), triggerAtMs: sunriseAt,
            title: '☀️ تذكير الشروق',
            body: `موعد شروق الشمس اليوم: ${raw.sunrise.getHours().toString().padStart(2, '0')}:${raw.sunrise.getMinutes().toString().padStart(2, '0')}`,
            isAdhan: false, audioFile: '',
          });
        }
      }
    }

    try { native.scheduleAlarms(JSON.stringify(scheduled)); } catch {}
  }, [
    prayerScheduleKey,
    activeLat,
    activeLng,
    currentMethod,
    preferences.asrMethod,
    preferences.advanceReminderMinutes,
    preferences.adhanSound,
    preferences.adhanVolume,
    preferences.prayerAdhans,
    preferences.prayerAlarmToggles,
    preferences.notificationEnabled,
    preferences.adhkarMorningReminderEnabled,
    preferences.adhkarEveningReminderEnabled,
    preferences.sunriseReminderEnabled,
    preferences.adhkarMorningReminderOffset,
    preferences.adhkarEveningReminderOffset,
    preferences.sunriseReminderOffset,
    currentCity.nameAr,
    customCoordsName,
  ]);

  // Foreground Prayer Alarm Checker
  useEffect(() => {
    const next = prayerTimesData.nextPrayer;
    const diffSeconds = prayerTimesData.nextPrayerCountdownSeconds;

    if (diffSeconds <= 2 && diffSeconds >= 0) {
      const triggerKey = `${next.id}-${next.time.toISOString()}`;
      if (lastTriggeredPrayerRef.current !== triggerKey) {
        lastTriggeredPrayerRef.current = triggerKey;

        const isAlarmOn = preferences.prayerAlarmToggles[next.id] ?? true;
        const soundForNextPrayer = preferences.prayerAdhans?.[next.id] || preferences.adhanSound;
        if (isAlarmOn && soundForNextPrayer !== 'silent') {
          const title = `حان الآن موعد أذان ${next.nameAr}`;
          const body = `الله أكبر، حان وقت صلاة ${next.nameAr} في ${customCoordsName || currentCity.nameAr}`;
          const native = (window as any).AndroidNative;
          let callActive = false;
          try { callActive = native?.isCallActive?.() === true; } catch {}
          if (callActive) {
            // During cellular or VoIP calls, keep the call uninterrupted and show a notification only.
            try {
              if (typeof native?.showNotification === 'function') native.showNotification(title, body);
              else showPrayerNotification(title, body);
            } catch { showPrayerNotification(title, body); }
          } else {
            playAdhanByType(
              soundForNextPrayer,
              preferences.customAdhanAudio?.dataUrl,
              preferences.adhanVolume ?? 100
            );
            if (preferences.vibrate) triggerHaptic('alarm');
            if (preferences.notificationEnabled) showPrayerNotification(title, body);
          }
        }
      }
    }
  }, [prayerTimesData, preferences, currentCity.nameAr, customCoordsName]);


  // Foreground Iqama audio checker: play once when each configured iqama time arrives.
  useEffect(() => {
    if (preferences.iqamaSoundEnabled === false) return;

    for (const prayer of prayerTimesData.prayers) {
      if (!prayer.isPrayer) continue;
      const iqamaAt = new Date(prayer.time.getTime() + prayer.iqamaMinutes * 60_000);
      const delta = currentTime.getTime() - iqamaAt.getTime();
      if (delta >= 0 && delta < 2_000) {
        const triggerKey = `${prayer.id}-${iqamaAt.toISOString()}`;
        if (lastTriggeredIqamaRef.current !== triggerKey) {
          lastTriggeredIqamaRef.current = triggerKey;
          playIqamaAudio().catch(() => {
            if (preferences.notificationEnabled) {
              showPrayerNotification('موعد الإقامة', `حان وقت إقامة صلاة ${prayer.nameAr}`);
            }
          });
          if (preferences.vibrate) triggerHaptic('alarm');
          if (preferences.notificationEnabled) {
            showPrayerNotification('موعد الإقامة', `حان وقت إقامة صلاة ${prayer.nameAr}`);
          }
        }
      }
    }
  }, [currentTime, prayerTimesData, preferences.iqamaSoundEnabled, preferences.notificationEnabled, preferences.vibrate]);

  // Today's prayer completion logs
  const todayDateKey = useMemo(() => {
    return new Date().toISOString().split('T')[0];
  }, [currentTime]);

  const todayPrayerLogs = preferences.prayerLogs?.[todayDateKey] || {};

  const handleTogglePrayerCompleted = (prayerId: PrayerId) => {
    setPreferences((prev) => {
      const currentDayLogs = prev.prayerLogs?.[todayDateKey] || {};
      const updatedDayLogs = {
        ...currentDayLogs,
        [prayerId]: !currentDayLogs[prayerId],
      };
      return {
        ...prev,
        prayerLogs: {
          ...prev.prayerLogs,
          [todayDateKey]: updatedDayLogs,
        },
      };
    });
  };

  const handleShareTimes = () => {
    const cityName = customCoordsName || currentCity.nameAr;
    const shareText = `🕌 مواقيت الصلاة اليوم في ${cityName} (${hijriDate.formatted}):
الفجر: ${prayerTimesData.prayers.find((p) => p.id === 'fajr')?.timeFormatted}
الشروق: ${prayerTimesData.sunriseFormatted}
الظهر: ${prayerTimesData.prayers.find((p) => p.id === 'dhuhr')?.timeFormatted}
العصر: ${prayerTimesData.prayers.find((p) => p.id === 'asr')?.timeFormatted}
المغرب: ${prayerTimesData.prayers.find((p) => p.id === 'maghrib')?.timeFormatted}
العشاء: ${prayerTimesData.prayers.find((p) => p.id === 'isha')?.timeFormatted}
قيام الليل (الثلث الأخير): ${prayerTimesData.lastThirdFormatted}
— تطبيق إقامة لمواقيت الصلاة`;

    if (navigator.share) {
      navigator.share({ title: `مواقيت الصلاة - ${cityName}`, text: shareText }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText);
      setToastMessage('تم نسخ جدول مواقيت الصلاة بنجاح لمشاركته!');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Handlers
  const handleSelectCity = (city: City) => {
    const recommended = city.recommendedMethodId;
    setPreferences((prev) => ({
      ...prev,
      selectedCityId: city.id,
      customCoords: null,
      useGps: false,
      methodId: prev.autoMethodSelection ? recommended : prev.methodId,
    }));
  };

  const handleAutoLocated = (loc: LocationResult) => {
    if (loc.source === 'gps' && Number.isFinite(loc.accuracy) && (loc.accuracy || 0) <= 150) {
      setLiveGpsFix({ lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy || 0, timestamp: Date.now() });
    }
    setPreferences((prev) => ({
      ...prev,
      useGps: loc.source === 'gps',
      customCoords: {
        lat: loc.lat,
        lng: loc.lng,
        cityName: loc.cityName,
        countryName: loc.countryName,
        countryCode: loc.countryCode,
      },
      methodId: prev.autoMethodSelection ? loc.recommendedMethodId : prev.methodId,
    }));
  };

  const handleSetCustomCoords = (lat: number, lng: number, name: string) => {
    setPreferences((prev) => ({
      ...prev,
      useGps: false,
      customCoords: {
        lat,
        lng,
        cityName: name,
      },
    }));
  };

  const handleToggleAlarm = (id: PrayerId) => {
    triggerHaptic('tap');
    setPreferences((prev) => ({
      ...prev,
      prayerAlarmToggles: {
        ...prev.prayerAlarmToggles,
        [id]: !prev.prayerAlarmToggles[id],
      },
    }));
  };

  const handleToggleNextPrayerAlarm = () => {
    handleToggleAlarm(prayerTimesData.nextPrayer.id);
  };

  const nextPrayerSoundId =
    prayerTimesData.nextPrayer.id === 'fajr' && preferences.prayerAdhans?.fajr
      ? preferences.prayerAdhans.fajr
      : preferences.adhanSound;

  const activeMuezzinName = useMemo(() => {
    if (nextPrayerSoundId === 'silent') return 'صامت';
    if (nextPrayerSoundId === 'chime') return 'جرس إسلامي';
    if (nextPrayerSoundId === 'beep') return 'تنبيه رقمي';
    if (nextPrayerSoundId === 'custom') {
      return preferences.customAdhanAudio?.name || 'ملف صوتي خاص';
    }
    return findMuezzinById(nextPrayerSoundId)?.nameAr || 'المسجد الحرام بمكة';
  }, [nextPrayerSoundId, preferences.customAdhanAudio]);

  const handlePlayAdhanPreview = async () => {
    if (preferences.adhanSound === 'silent') {
      triggerHaptic('tap');
      setToastMessage('وضع الصوت الحالي صامت');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }
    triggerHaptic('tap');
    await playAdhanByType(nextPrayerSoundId, preferences.customAdhanAudio?.dataUrl, preferences.adhanVolume ?? 100);
  };

  const handleSelectAdhanSound = (
    soundId: string,
    customAudio?: { name: string; dataUrl: string } | null
  ) => {
    const selectedName =
      soundId === 'custom'
        ? customAudio?.name || 'ملف صوتي خاص'
        : findMuezzinById(soundId)?.nameAr || '';

    if (adhanModalPrayerId) {
      const prayerNames: Record<PrayerId, string> = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
      setPreferences((prev) => ({
        ...prev,
        prayerAdhans: {
          ...(prev.prayerAdhans || {}),
          [adhanModalPrayerId]: soundId,
        },
        ...(customAudio !== undefined ? { customAdhanAudio: customAudio } : {}),
      }));
      setToastMessage(`تم حفظ صوت أذان ${prayerNames[adhanModalPrayerId]}: ${selectedName}`);
    } else {
      setPreferences((prev) => ({
        ...prev,
        adhanSound: soundId,
        ...(customAudio !== undefined ? { customAdhanAudio: customAudio } : {}),
      }));
      setToastMessage(`تم حفظ المؤذن: ${selectedName}`);
    }
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleStopAudio = () => {
    stopAnyActiveAudio();
  };

  const handleToggleGlobalMute = () => {
    triggerHaptic('tap');
    // Muting during an active Adhan must stop the actual WebView/native playback now.
    // Turning sound back on only changes the preference; it must not restart the dismissed Adhan.
    if (preferences.adhanSound !== 'silent') {
      stopAnyActiveAudio();
    }
    setPreferences((prev) => ({
      ...prev,
      adhanSound: prev.adhanSound === 'silent' ? 'qatami' : 'silent',
    }));
  };

  const handleCurrentLocationForMosque = (lat: number, lng: number, accuracy: number) => {
    // Keep the mosque's GPS fix separate from prayer-time coordinates.
    // This also makes the just-captured fix the distance origin immediately,
    // instead of comparing the new mosque against a stale/network-derived fix.
    setLiveGpsFix({ lat, lng, accuracy, timestamp: Date.now() });
  };

  const handleAddCustomMosque = (mosque: CustomMosque) => {
    setPreferences((prev) => {
      const customMosques = [mosque, ...prev.customMosques.filter((item) => item.id !== mosque.id)];
      const updated = { ...prev, customMosques };
      // Persist the mosque immediately as well as through the normal preferences effect.
      saveUserPreferences(updated);
      return updated;
    });
  };

  const handleDeleteCustomMosque = (id: string) => {
    setPreferences((prev) => {
      const updated = { ...prev, customMosques: prev.customMosques.filter((m) => m.id !== id) };
      saveUserPreferences(updated);
      return updated;
    });
  };

  const handleUpdateAutoSilentSettings = (newSettings: AutoSilentSettings) => {
    setPreferences((prev) => ({
      ...prev,
      autoSilent: newSettings,
    }));
  };

  // System OS AppWidget Host Mode (Only rendered when Android OS Widget Host loads ?system_widget=1)
  const isSystemOsWidgetHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('system_widget') === '1';
  }, []);

  if (isSystemOsWidgetHost) {
    return (
      <AndroidWidgetView
        currentTime={currentTime}
        hijriDate={hijriDate}
        nextPrayer={prayerTimesData.nextPrayer}
        countdown={prayerTimesData.countdownFormatted}
        progressRatio={prayerTimesData.progressRatio}
        isSilentActive={systemRingerSilent && stableGeofenceStatus.shouldSilence}
        mosqueName={stableGeofenceStatus.closestMosque?.nameAr || null}
        isPlayingAudio={isPlayingAudio}
        onToggleAdhan={isPlayingAudio ? handleStopAudio : handlePlayAdhanPreview}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#07130F] text-[#FAF8F5] flex flex-col font-cairo">
      {showWelcome && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#07130F] via-[#103326] to-[#07130F] px-8 text-center animate-in fade-in duration-500" dir="rtl">
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="relative mb-7 flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[#D4AF37]/60 bg-[#123D30] shadow-[0_0_55px_rgba(212,175,55,0.16)]">
            <span className="font-amiri text-6xl font-bold text-[#E5C358]">إ</span>
            <span className="absolute -bottom-2 h-1 w-12 rounded-full bg-[#D4AF37]" />
          </div>
          <h1 className="relative text-4xl font-extrabold tracking-wide text-[#FAF8F5]">إقامة</h1>
          <p className="relative mt-3 text-sm tracking-wide text-[#D9CCA7]">رفيقك لمواقيت الصلاة والسكينة</p>
          <div className="relative mt-9 h-1 w-24 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-[#D4AF37]" /></div>
        </div>
      )}
      {/* Top Application Bar with Distinctive Logo */}
      <Header
        currentCity={currentCity}
        customCoordsName={customCoordsName}
        useGps={preferences.useGps}
        onOpenCitySelector={() => setIsCityModalOpen(true)}
        onOpenMonthlyCalendar={() => setIsMonthlyCalendarOpen(true)}
        isMuted={preferences.adhanSound === 'silent'}
        onToggleMute={handleToggleGlobalMute}
      />

      {activeTab === 'home' && (window as any).AndroidNative?.requestAddWidget && (
        <div className="px-4 pt-2">
          <button
            onClick={() => {
              try {
                const result = (window as any).AndroidNative.requestAddWidget();
                setToastMessage(result === 'OK'
                  ? 'تم إرسال طلب إضافة ودجة إقامة إلى الشاشة الرئيسية'
                  : result === 'UNSUPPORTED' || result === 'UNAVAILABLE'
                    ? 'يمكنك إضافة الودجة من قائمة التطبيقات المصغّرة في الشاشة الرئيسية'
                    : 'تعذر طلب إضافة الودجة');
              } catch {
                setToastMessage('تعذر طلب إضافة الودجة');
              }
              setTimeout(() => setToastMessage(null), 3500);
            }}
            className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#103326] px-3 py-2 text-xs font-bold text-[#E5C358]"
          >
            ＋ إضافة ودجة إقامة إلى الشاشة الرئيسية
          </button>
        </div>
      )}

      {showBackgroundLocationPrompt && (
        <div className="fixed inset-0 z-[101] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5" dir="rtl">
          <div className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/50 bg-[#0D221A] p-5 shadow-2xl">
            <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#184232] border border-[#D4AF37]/40 flex items-center justify-center text-[#E5C358] text-3xl">📍</div>
            <h3 className="text-lg font-extrabold text-[#FAF8F5] text-center">السماح بالموقع في الخلفية</h3>
            <p className="mt-2 text-sm leading-7 text-[#D9CCA7] text-center">حتى يكتشف إقامة دخولك إلى المسجد عندما تكون الشاشة مغلقة أو التطبيق في الخلفية، ستفتح صفحة إذن الموقع مباشرةً؛ اختر «السماح طوال الوقت» لتفعيل اكتشاف المساجد في الخلفية. لن يعمل الاكتشاف في الخلفية دون هذا الإذن.</p>
            <img src="/assets/location-permission-guide.svg" alt="شرح خطوات تفعيل السماح بالموقع طوال الوقت من إعدادات تطبيق إقامة" className="mt-3 w-full rounded-2xl border border-[#D4AF37]/30" />
            <button onClick={() => { try { (window as any).AndroidNative?.requestBackgroundLocationPermission?.(); } catch {} }} className="mt-4 w-full rounded-xl bg-[#D4AF37] py-3 font-bold text-[#07130F]">السماح بالموقع طوال الوقت</button>
          </div>
        </div>
      )}

      {showDndPermissionPrompt && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5" dir="rtl">
          <div className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/50 bg-[#0D221A] p-5 shadow-2xl">
            <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#184232] border border-[#D4AF37]/40 flex items-center justify-center text-[#E5C358] text-3xl">🕌</div>
            <h3 className="text-lg font-extrabold text-[#FAF8F5] text-center">تفعيل الصامت التلقائي</h3>
            <p className="mt-2 text-sm leading-7 text-[#D9CCA7] text-center">حتى يتمكن تطبيق إقامة من تحويل الهاتف إلى صامت داخل المسجد ثم استعادة الرنين، يحتاج إلى إذن «عدم الإزعاج» من أندرويد. لن يتم تغيير هذا الإعداد دون موافقتك.</p>
            <button onClick={() => { try { (window as any).AndroidNative?.requestDndPermission?.(); } catch {} }} className="mt-4 w-full rounded-xl bg-[#D4AF37] py-3 font-bold text-[#07130F]">فتح شاشة السماح</button>
            <button onClick={() => setShowDndPermissionPrompt(false)} className="mt-2 w-full rounded-xl border border-[#315744] py-2.5 text-[#D9CCA7]">لاحقاً</button>
          </div>
        </div>
      )}

      {/* Floating Toast Message */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#143327] border border-[#D4AF37] text-[#FAF8F5] text-xs font-bold shadow-xl animate-in fade-in duration-150">
          {toastMessage}
        </div>
      )}

      {/* Persistent Auto-Silent Banner if inside mosque */}
      {systemRingerSilent && stableGeofenceStatus.shouldSilence && !manualSilentDismissed && (
        <div className="bg-gradient-to-r from-emerald-950 via-[#103023] to-emerald-950 border-b border-emerald-500/50 px-4 py-2 text-xs flex items-center justify-between text-emerald-200 shadow-md">
          <div className="flex items-center gap-2">
            <VolumeX className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
            <div>
              <span className="font-bold text-white block">
                وضع المسجد الصامت مفعّل ({stableGeofenceStatus.closestMosque?.nameAr})
              </span>
              <span className="text-[10px] text-emerald-300/80">
                تم كتم الهاتف تلقائياً لوجودك داخل نطاق المسجد أثناء الصلاة
              </span>
            </div>
          </div>

          <button
            onClick={handleCancelMosqueSilent}
            className="px-2.5 py-1 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-[11px] font-bold text-emerald-200 border border-emerald-600/40 shrink-0"
          >
            إلغاء الصامت
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-24 max-w-md w-full mx-auto">
        {/* TAB 1: HOME SCREEN (الرئيسية) */}
        {activeTab === 'home' && (
          <div className="px-3 sm:px-4 py-3 sm:py-4 space-y-3 sm:space-y-4 animate-in fade-in duration-200">
            {/* Hero Next Prayer Card with Countdown & Progress Ring */}
            <NextPrayerCard
              cityName={customCoordsName || currentCity.nameAr}
              currentTime={currentTime}
              hijriDate={hijriDate}
              gregorianDateString={gregorianDate.formatted}
              nextPrayer={prayerTimesData.nextPrayer}
              countdown={prayerTimesData.countdownFormatted}
              progressRatio={prayerTimesData.progressRatio}
              isPlayingAudio={isPlayingAudio}
              onPlayAdhanPreview={handlePlayAdhanPreview}
              onStopAudio={handleStopAudio}
              isPrayerAlarmActive={
                preferences.prayerAlarmToggles[prayerTimesData.nextPrayer.id] ?? true
              }
              onToggleAlarm={handleToggleNextPrayerAlarm}
              activeMuezzinName={activeMuezzinName}
              onOpenAdhanSelector={() => {
                setAdhanModalPrayerId(
                  prayerTimesData.nextPrayer.id === 'fajr' ? 'fajr' : null
                );
                setIsAdhanModalOpen(true);
              }}
            />

            {/* Five Daily Prayers & Sunrise List */}
            <PrayerList
              prayers={prayerTimesData.prayers}
              alarms={preferences.prayerAlarmToggles}
              onToggleAlarm={handleToggleAlarm}
              adhanSounds={preferences.prayerAdhans}
              onOpenAdhanSelector={(prayer) => {
                setAdhanModalPrayerId(prayer.id);
                setIsAdhanModalOpen(true);
              }}
              onPrayerClick={(prayer) => {
                if (prayer.isPrayer) {
                  setAdhanModalPrayerId(prayer.id);
                  setIsAdhanModalOpen(true);
                }
              }}
            />

            {/* Morning & Evening Adhkar (أذكار الصباح والمساء) */}
            <AdhkarLibrary />

            {/* Night Prayers Timing & Daily Ayah */}
            <QiyamCard
              midnightFormatted={prayerTimesData.midnightFormatted}
              lastThirdFormatted={prayerTimesData.lastThirdFormatted}
              onOpenQuran={openQuranMushafChooser}
            />
          </div>
        )}

        {/* TAB 2: QURAN SCREEN (القرآن الكريم) */}
        {activeTab === 'quran' && <QuranView key={quranMushaf} mushaf={quranMushaf} />}

        {/* TAB 3: MOSQUES, AUTO-SILENT & QIBLA */}
        {activeTab === 'mosques' && (
          <MosquesAndQiblaView
            userLat={activeLat}
            userLng={activeLng}
            liveUserLat={liveGpsFix?.lat ?? null}
            liveUserLng={liveGpsFix?.lng ?? null}
            cityName={customCoordsName || currentCity.nameAr}
            prayers={prayerTimesData.prayers}
            autoSilentSettings={preferences.autoSilent}
            onUpdateAutoSilentSettings={handleUpdateAutoSilentSettings}
            customMosques={preferences.customMosques}
            onAddCustomMosque={handleAddCustomMosque}
            onCurrentLocationDetected={handleCurrentLocationForMosque}
            onDeleteCustomMosque={handleDeleteCustomMosque}
            isSimulatedInsideMosque={isSimulatedInsideMosque}
            isSystemRingerSilent={systemRingerSilent}
            onToggleSimulateInside={() => setIsSimulatedInsideMosque((prev) => !prev)}
          />
        )}

        {/* TAB 4: SETTINGS SCREEN (الإعدادات) */}
        {activeTab === 'settings' && (
          <SettingsView
            preferences={preferences}
            onUpdatePreferences={setPreferences}
            onOpenCitySelector={() => setIsCityModalOpen(true)}
            onOpenAdhanModal={(prayerId) => {
              setAdhanModalPrayerId(prayerId || null);
              setIsAdhanModalOpen(true);
            }}
            currentCountryName={currentCountryName}
            recommendedMethodId={recommendedMethodId}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} onChangeTab={(tab) => tab === 'quran' ? openQuranMushafChooser() : setActiveTab(tab)} />

      {showQuranMushafChooser && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/75 p-5" onClick={() => setShowQuranMushafChooser(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="quran-mushaf-title" className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/60 bg-[#0D221A] p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/50 bg-[#143327] text-[#E5C358]"><BookOpen className="h-7 w-7" /></div>
              <h2 id="quran-mushaf-title" className="text-xl font-bold text-[#FAF8F5]">اختر رواية المصحف</h2>
              <p className="mt-2 text-sm text-[#D9CCA7]">اختر الرواية التي تريد القراءة بها</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => chooseQuranMushaf('hafs')} className="rounded-2xl border border-[#D4AF37]/50 bg-[#143327] p-4 text-center text-[#FAF8F5] transition hover:bg-[#1A4434]">
                <BookOpen className="mx-auto mb-2 h-7 w-7 text-[#E5C358]" /><span className="block text-lg font-bold">حفص</span><span className="mt-1 block text-xs text-[#D9CCA7]">المصحف الحالي</span>
              </button>
              <button type="button" onClick={() => chooseQuranMushaf('warsh')} className="rounded-2xl border border-[#D4AF37]/50 bg-[#143327] p-4 text-center text-[#FAF8F5] transition hover:bg-[#1A4434]">
                <BookOpen className="mx-auto mb-2 h-7 w-7 text-[#E5C358]" /><span className="block text-lg font-bold">ورش</span><span className="mt-1 block text-xs text-[#D9CCA7]">ورش عن نافع</span>
              </button>
            </div>
            <button type="button" onClick={() => setShowQuranMushafChooser(false)} className="mt-4 w-full rounded-xl border border-[#D4AF37]/30 py-2.5 text-sm text-[#D9CCA7]">إلغاء</button>
          </section>
        </div>
      )}

      {/* MODALS */}
      {/* 1. Authentic Adhan Selector Modal (Matching Salaat First 32+ Muezzins) */}
      <AdhanSelectorModal
        isOpen={isAdhanModalOpen}
        onClose={() => setIsAdhanModalOpen(false)}
        selectedSoundId={
          adhanModalPrayerId
            ? preferences.prayerAdhans?.[adhanModalPrayerId] || preferences.adhanSound
            : preferences.adhanSound
        }
        customAudio={preferences.customAdhanAudio}
        volumePercent={preferences.adhanVolume ?? 100}
        prayerId={adhanModalPrayerId}
        onSelectSound={handleSelectAdhanSound}
      />

      {/* 4. City & GPS Selector Modal */}
      <CitySelectorModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        selectedCityId={preferences.selectedCityId}
        onSelectCity={handleSelectCity}
        onAutoLocated={handleAutoLocated}
        onSetCustomCoords={handleSetCustomCoords}
        customCoordsName={customCoordsName}
      />

      {/* 5. Monthly Calendar Modal */}
      <MonthlyCalendarModal
        isOpen={isMonthlyCalendarOpen}
        onClose={() => setIsMonthlyCalendarOpen(false)}
        city={currentCity}
        method={currentMethod}
        asrMethod={preferences.asrMethod}
        hijriOffset={preferences.hijriOffset}
        timeFormat={preferences.timeFormat}
      />
    </div>
  );
}
