from pathlib import Path

workflow = Path(".github/workflows/apk.yml").read_text(encoding="utf-8")
component = Path("src/components/QuranEnhancements.tsx").read_text(encoding="utf-8")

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
}
required_component = {
    "manual native start": "nativeBridge.startQuranSpeechRecognition(duration)",
    "native stop": "nativeBridge.stopQuranSpeechRecognition()",
    "native cancel": "nativeBridge.cancelQuranSpeechRecognition()",
    "page/unmount cancellation": "const cancelListening = (updateUi = true) =>",
    "native result event": "iqama:quran-speech-result",
    "page-scoped matching": "ayah.page !== searchPageRef.current",
    "bounded voice duration": "useState<5 | 10>(10)",
}

missing = [f"workflow: {label}" for label, token in required_workflow.items() if token not in workflow]
missing += [f"component: {label}" for label, token in required_component.items() if token not in component]
if missing:
    raise SystemExit("Quran speech bridge structural validation failed:\n- " + "\n- ".join(missing))

print("Quran speech bridge structural checks passed.")
print("This validates generated-source wiring only; it does not replace Java/Gradle compilation or Android device testing.")
