from pathlib import Path
import re

main_path = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
service_path = Path("android/app/src/main/java/com/iqama/prayertimes/AdhanPlaybackService.java")
if not main_path.exists() or not service_path.exists():
    raise SystemExit("Generated Android sources are missing; refusing to patch.")

main = main_path.read_text(encoding="utf-8")
bridge_anchor = '        @JavascriptInterface\n        public void showNotification(String title, String body) {'
methods = """        @JavascriptInterface
        public boolean isCallActive() {
            try {
                android.media.AudioManager audio = (android.media.AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
                if (audio == null) return false;
                int mode = audio.getMode();
                return mode == android.media.AudioManager.MODE_IN_CALL
                    || mode == android.media.AudioManager.MODE_IN_COMMUNICATION
                    || mode == android.media.AudioManager.MODE_RINGTONE;
            } catch (Exception ignored) { return false; }
        }

        @JavascriptInterface
        public double getMagneticDeclination(double latitude, double longitude) {
            try {
                android.hardware.GeomagneticField field = new android.hardware.GeomagneticField(
                    (float) latitude, (float) longitude, 0f, System.currentTimeMillis());
                return field.getDeclination();
            } catch (Exception ignored) { return 0.0; }
        }

        @JavascriptInterface
        public String loadCustomMosques() {
            return context.getSharedPreferences("iqama_custom_data", Context.MODE_PRIVATE)
                .getString("custom_mosques_json", "[]");
        }

        @JavascriptInterface
        public boolean saveCustomMosques(String json) {
            if (json == null || json.trim().isEmpty()) json = "[]";
            try {
                new org.json.JSONArray(json);
                return context.getSharedPreferences("iqama_custom_data", Context.MODE_PRIVATE)
                    .edit().putString("custom_mosques_json", json).commit();
            } catch (Exception ignored) { return false; }
        }

"""
if "public boolean isCallActive()" not in main:
    if bridge_anchor not in main:
        raise SystemExit("Could not locate IqamaNativeBridge insertion point.")
    main = main.replace(bridge_anchor, methods + bridge_anchor, 1)
main_path.write_text(main, encoding="utf-8")

service = service_path.read_text(encoding="utf-8")
call_method = """    private boolean isCallAudioModeActive() {
        try {
            android.media.AudioManager audio = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            if (audio == null) return false;
            int mode = audio.getMode();
            return mode == android.media.AudioManager.MODE_IN_CALL
                || mode == android.media.AudioManager.MODE_IN_COMMUNICATION
                || mode == android.media.AudioManager.MODE_RINGTONE;
        } catch (Exception ignored) { return false; }
    }

"""
if "private boolean isCallAudioModeActive()" not in service:
    anchor = "    private void playAsset(String file) {"
    if anchor not in service:
        raise SystemExit("Could not locate Adhan service playAsset() method.")
    service = service.replace(anchor, call_method + anchor, 1)
guard = """    private void playAsset(String file) {
        if (isCallAudioModeActive()) {
            // Alarm notification is already delivered by PrayerAlarmReceiver; never interrupt a call.
            finishPlayback();
            return;
        }
"""
if "if (isCallAudioModeActive())" not in service:
    service = service.replace("    private void playAsset(String file) {", guard, 1)
service_path.write_text(service, encoding="utf-8")

checks = [
    "public boolean isCallActive()",
    "public double getMagneticDeclination(double latitude, double longitude)",
    "public String loadCustomMosques()",
    "public boolean saveCustomMosques(String json)",
]
for check in checks:
    if check not in main:
        raise SystemExit("MainActivity native bridge validation failed: " + check)
if "isCallAudioModeActive()" not in service:
    raise SystemExit("Adhan call-suppression validation failed")
print("Native call detection, call-safe Adhan playback, true-north declination, and persistent custom-mosque storage injected.")
