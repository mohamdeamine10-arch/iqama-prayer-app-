from pathlib import Path
import re

main_path = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
service_path = Path("android/app/src/main/java/com/iqama/prayertimes/AdhanPlaybackService.java")
if not main_path.exists() or not service_path.exists():
    raise SystemExit("Generated Android sources are missing; refusing to patch.")

main = main_path.read_text(encoding="utf-8")
# Native Android compass: expose a true device azimuth to the WebView.
imports_anchor = "import android.content.Context;"
imports = """import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.Surface;
"""
if "import android.hardware.SensorManager;" not in main:
    if imports_anchor not in main:
        raise SystemExit("Could not locate MainActivity Android imports.")
    main = main.replace(imports_anchor, imports_anchor + "\n" + imports, 1)

class_anchor = "public class MainActivity extends BridgeActivity {"
class_replacement = "public class MainActivity extends BridgeActivity implements SensorEventListener {"
if "implements SensorEventListener" not in main:
    if class_anchor not in main:
        raise SystemExit("Could not locate MainActivity class declaration.")
    main = main.replace(class_anchor, class_replacement, 1)

sensor_fields_anchor = "private Runnable preciseGpsTimeoutRunnable;"
sensor_fields = """
    private SensorManager compassSensorManager;
    private Sensor compassRotationSensor;
    private volatile float compassHeadingDegrees = -1f;
    private volatile long compassLastUpdateMillis = 0L;
    private final float[] compassRotationMatrix = new float[9];
    private final float[] compassRemappedMatrix = new float[9];
    private final float[] compassOrientation = new float[3];
"""
if "private SensorManager compassSensorManager;" not in main:
    if sensor_fields_anchor not in main:
        raise SystemExit("Could not locate MainActivity sensor field insertion point.")
    main = main.replace(sensor_fields_anchor, sensor_fields_anchor + "\n" + sensor_fields, 1)

compass_methods_anchor = "public static void dispatchAdhanPlaybackState(boolean playing) {"
compass_methods = """private void startCompassSensor() {
    try {
        if (compassSensorManager == null) {
            compassSensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        }
        if (compassSensorManager == null) return;
        if (compassRotationSensor == null) {
            compassRotationSensor = compassSensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        }
        if (compassRotationSensor == null) {
            compassHeadingDegrees = -1f;
            return;
        }
        compassSensorManager.registerListener(this, compassRotationSensor, SensorManager.SENSOR_DELAY_UI);
    } catch (Exception ignored) {
        compassHeadingDegrees = -1f;
    }
}

private void stopCompassSensor() {
    if (compassSensorManager != null) {
        try { compassSensorManager.unregisterListener(this); } catch (Exception ignored) {}
    }
}

@Override
public void onSensorChanged(SensorEvent event) {
    if (event == null || event.sensor.getType() != Sensor.TYPE_ROTATION_VECTOR) return;
    try {
        SensorManager.getRotationMatrixFromVector(compassRotationMatrix, event.values);
        int rotation = getWindowManager().getDefaultDisplay().getRotation();
        int axisX = SensorManager.AXIS_X;
        int axisY = SensorManager.AXIS_Y;
        if (rotation == Surface.ROTATION_90) {
            axisX = SensorManager.AXIS_Y;
            axisY = SensorManager.AXIS_MINUS_X;
        } else if (rotation == Surface.ROTATION_180) {
            axisX = SensorManager.AXIS_MINUS_X;
            axisY = SensorManager.AXIS_MINUS_Y;
        } else if (rotation == Surface.ROTATION_270) {
            axisX = SensorManager.AXIS_MINUS_Y;
            axisY = SensorManager.AXIS_X;
        }
        if (!SensorManager.remapCoordinateSystem(compassRotationMatrix, axisX, axisY, compassRemappedMatrix)) return;
        SensorManager.getOrientation(compassRemappedMatrix, compassOrientation);
        double degrees = Math.toDegrees(compassOrientation[0]);
        compassHeadingDegrees = (float) ((degrees + 360.0) % 360.0);
        compassLastUpdateMillis = System.currentTimeMillis();
    } catch (Exception ignored) {
        compassHeadingDegrees = -1f;
    }
}

@Override
public void onAccuracyChanged(Sensor sensor, int accuracy) {
    if (sensor != null && sensor.getType() == Sensor.TYPE_ROTATION_VECTOR
        && accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE) {
        compassHeadingDegrees = -1f;
    }
}

"""
if "private void startCompassSensor()" not in main:
    if compass_methods_anchor not in main:
        raise SystemExit("Could not locate MainActivity compass method insertion point.")
    main = main.replace(compass_methods_anchor, compass_methods + compass_methods_anchor, 1)

if "startCompassSensor();" not in main:
    main = main.replace("public void onResume() {\n                   super.onResume();", "public void onResume() {\n                   super.onResume();\n                   startCompassSensor();", 1)
# Capacitor's generated MainActivity is normally an empty BridgeActivity subclass.
# The previous string replacements silently did nothing when lifecycle methods were absent,
# leaving the rotation-vector listener registered nowhere. Add explicit lifecycle hooks.
if not re.search(r"\\bvoid\\s+onResume\\s*\\(", main):
    lifecycle_resume = """    @Override
    public void onResume() {
        super.onResume();
        startCompassSensor();
    }

"""
    class_line = "public class MainActivity extends BridgeActivity implements SensorEventListener {"
    if class_line not in main:
        raise SystemExit("Could not insert compass onResume lifecycle hook.")
    main = main.replace(class_line, class_line + "\\n" + lifecycle_resume, 1)
elif "startCompassSensor();" not in main:
    main = re.sub(r"(public\\s+void\\s+onResume\\s*\\(\\s*\\)\\s*\\{\\s*super\\.onResume\\(\\)\\s*;)",
                  r"\\1\\n        startCompassSensor();", main, count=1)

if not re.search(r"\\bvoid\\s+onPause\\s*\\(", main):
    lifecycle_pause = """    @Override
    public void onPause() {
        stopCompassSensor();
        super.onPause();
    }

"""
    class_line = "public class MainActivity extends BridgeActivity implements SensorEventListener {"
    main = main.replace(class_line, class_line + "\\n" + lifecycle_pause, 1)
elif "stopCompassSensor();" not in main:
    main = re.sub(r"(public\\s+void\\s+onPause\\s*\\(\\s*\\)\\s*\\{)",
                  r"\\1\\n        stopCompassSensor();", main, count=1)

if "startCompassSensor();" not in main or "stopCompassSensor();" not in main:
    raise SystemExit("Compass lifecycle registration validation failed.")

bridge_compass = """        @JavascriptInterface
        public boolean isCompassSensorAvailable() {
            try {
                SensorManager manager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
                return manager != null && manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) != null;
            } catch (Exception ignored) { return false; }
        }

        @JavascriptInterface
        public float getCompassHeading() {
            if (compassLastUpdateMillis == 0L || System.currentTimeMillis() - compassLastUpdateMillis > 2000L) return -1f;
            return compassHeadingDegrees;
        }

"""
bridge_marker = '        @JavascriptInterface\n        public void showNotification(String title, String body) {'
if "public float getCompassHeading()" not in main:
    if bridge_marker not in main:
        raise SystemExit("Could not locate native bridge insertion point for compass.")
    main = main.replace(bridge_marker, bridge_compass + bridge_marker, 1)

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
    "implements SensorEventListener",
    "private void startCompassSensor()",
    "public boolean isCompassSensorAvailable()",
    "public float getCompassHeading()",
    "SensorManager.remapCoordinateSystem",
]
for check in checks:
    if check not in main:
        raise SystemExit("MainActivity native bridge validation failed: " + check)
if "isCallAudioModeActive()" not in service:
    raise SystemExit("Adhan call-suppression validation failed")
print("Native call detection, call-safe Adhan playback, true-north declination, and persistent custom-mosque storage injected.")
