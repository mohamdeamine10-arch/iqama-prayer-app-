from pathlib import Path

workflow = Path(".github/workflows/apk.yml").read_text(encoding="utf-8")
component = Path("src/components/QuranEnhancements.tsx").read_text(encoding="utf-8")
location_service = Path("src/utils/locationService.ts").read_text(encoding="utf-8")
mosque_modal = Path("src/components/AddMosqueModal.tsx").read_text(encoding="utf-8")
mosque_view = Path("src/components/MosquesAndQiblaView.tsx").read_text(encoding="utf-8")
mosque_map = Path("src/components/MosqueMap.tsx").read_text(encoding="utf-8")
adhan_controls = Path("scripts/fix-adhan-controls.py").read_text(encoding="utf-8")

required_workflow = {
    "Android Handler import": "import android.os.Handler;",
    "Android main looper import": "import android.os.Looper;",
    "microphone runtime permission": "Manifest.permission.RECORD_AUDIO",
    "native recognizer": "SpeechRecognizer.createSpeechRecognizer(this)",
    "Arabic recognition locale": 'RecognizerIntent.EXTRA_LANGUAGE, "ar-SA"',
    "hard timeout if WebView timers pause": "scheduleQuranSpeechTimeout(pendingQuranSpeechSeconds + 3)",
    "exact timeout after recognizer is ready": "scheduleQuranSpeechTimeout(pendingQuranSpeechSeconds)",
    "result watchdog": "speech-result-timeout",
    "native cancellation bridge": "public void cancelQuranSpeechRecognition()",
    "background cancellation": 'cancelQuranSpeechRecognitionInternal("speech-cancelled-background", true)',
    "stop lifecycle guard": "public void onStop()",
    "permission denial event": "microphone-permission-denied",
    "native partial transcript feedback": 'sendQuranSpeechEvent(quranPartialTranscript, "", "partial")',
    "single recognition result for faster response": "RecognizerIntent.EXTRA_MAX_RESULTS, 1",
    "fixed five-second native capture": "final int requestedSeconds = 5",
    "satellite-only GPS provider": "LocationManager.GPS_PROVIDER",
    "native precise GPS bridge": "public void requestPreciseGpsLocation()",
    "GPS listener cleanup": "stopPreciseGpsUpdates();",
    "native Adhan stop bridge": "public void stopAdhan()",
    "native Adhan service stop": "context.stopService(new Intent(context, AdhanPlaybackService.class))",
    "Adhan stopped state callback": "MainActivity.dispatchAdhanPlaybackState(false)",
}
required_component = {
    "manual native start": "nativeBridge.startQuranSpeechRecognition(duration)",
    "native stop": "nativeBridge.stopQuranSpeechRecognition()",
    "native cancel": "nativeBridge.cancelQuranSpeechRecognition()",
    "page/unmount cancellation": "const cancelListening = (updateUi = true) =>",
    "native result event": "iqama:quran-speech-result",
    "indexed Quran candidate matching": "for (const ayahIndex of candidateIndexes)",
    "Quran phrase index": "getQuranSearchIndex(searchAyahsRef.current)",
    "fixed five-second voice capture": "const duration = 5;",
    "full Quran corpus loader": "loadFullQuranCorpus()",
    "complete Quran corpus validation": "corpus.length !== 6236",
    "contextual phrase minimum": "queryWords.length < 3",
    "wait for recognizer readiness": "setIsStarting(true)",
    "do not claim listening before ready": "setIsListening(false)",
    "partial speech feedback": "detail.status === 'partial'",
}

missing = [f"workflow: {label}" for label, token in required_workflow.items() if token not in workflow]
missing += [f"component: {label}" for label, token in required_component.items() if token not in component]

required_location_service = {
    "native satellite GPS helper": "native.requestPreciseGpsLocation()",
    "reject coarse GPS fixes": "position.accuracy > 250",
    "no IP fallback": "fetchIpLocation",
    "no nearest-city fallback": "findClosestCity",
}
for label, token in required_location_service.items():
    present = token in location_service
    if label in ("no IP fallback", "no nearest-city fallback"):
        present = not present
    if not present:
        missing.append(f"location service: {label}")

required_mosque_modal = {
    "precise GPS acquisition": "getPreciseDevicePosition(35000)",
    "prevent saving unconfirmed defaults": "gpsLocationConfirmed",
    "validate latitude and longitude": "latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180",
    "manual coordinate confirmation": "latitudeEdited && longitudeEdited",
    "protect manual coordinates from late GPS": "if (!active || manualCoordinatesRef.current) return;",
    "manual coordinate edit lock": "manualCoordinatesRef.current = true;",
    "explicit GPS refresh unlock": "manualCoordinatesRef.current = false;",
}
missing += [f"mosque modal: {label}" for label, token in required_mosque_modal.items() if token not in mosque_modal]

required_mosque_view = {
    "nearby search requires live GPS": "if (liveUserLat === null || liveUserLng === null)",
    "nearby search uses exact live GPS": "void loadMosques(liveUserLat, liveUserLng)",
}
missing += [f"mosque view: {label}" for label, token in required_mosque_view.items() if token not in mosque_view]

required_mosque_map = {
    "map markers use exact stored longitude and latitude": "setLngLat([mosque.lng, mosque.lat])",
}
missing += [f"mosque map: {label}" for label, token in required_mosque_map.items() if token not in mosque_map]

required_adhan_controls = {
    "asynchronous MediaPlayer start callback": "Could not locate asynchronous MediaPlayer start callback.",
    "set active state after native player starts": "active = true;",
    "use indentation-tolerant async start matcher": "re.subn(pattern, mark_player_active, service, count=1)",
    "insert stop bridge only when missing": 'if "public void stopAdhan()" not in main:',
    "insert start bridge independently": 'if "public void startAdhanAudio()" not in main:',
}
missing += [f"Adhan controls: {label}" for label, token in required_adhan_controls.items() if token not in adhan_controls]
if missing:
    raise SystemExit("Quran speech bridge structural validation failed:\n- " + "\n- ".join(missing))

print("Quran speech, precise GPS, and mosque-coordinate structural checks passed.")
print("This validates generated-source wiring only; it does not replace Java/Gradle compilation or Android device testing.")
