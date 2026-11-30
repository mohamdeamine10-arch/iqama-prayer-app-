#!/usr/bin/env python3
"""Inject native Android geofencing support after Capacitor creates the Android project."""
from pathlib import Path
import re

root = Path("android/app/src/main")
java_dir = root / "java/com/iqama/prayertimes"
java_dir.mkdir(parents=True, exist_ok=True)

gradle = Path("android/app/build.gradle")
if not gradle.exists():
    raise SystemExit("Android app Gradle file was not generated")
gradle_text = gradle.read_text(encoding="utf-8")
dependency = "implementation 'com.google.android.gms:play-services-location:21.3.0'"
if dependency not in gradle_text:
    match = re.search(r"dependencies\s*\{", gradle_text)
    if not match:
        raise SystemExit("Could not find dependencies block in android/app/build.gradle")
    insert_at = match.end()
    gradle_text = gradle_text[:insert_at] + "\n    " + dependency + gradle_text[insert_at:]
    gradle.write_text(gradle_text, encoding="utf-8")

manifest = root / "AndroidManifest.xml"
xml = manifest.read_text(encoding="utf-8")
# Fail early instead of silently generating an Android app without location permissions.
if 'android.permission.ACCESS_FINE_LOCATION' not in xml:
    application_tag = xml.find("<application")
    if application_tag < 0:
        raise SystemExit("Could not find application element in AndroidManifest.xml")
    xml = xml[:application_tag] + '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n    ' + xml[application_tag:]

required_permissions = [
    '    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />',
    '    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />',
]
for permission in required_permissions:
    permission_name = re.search(r'android:name="([^"]+)"', permission).group(1)
    if permission_name not in xml:
        application_tag = xml.find("<application")
        if application_tag < 0:
            raise SystemExit("Could not find application element in AndroidManifest.xml")
        xml = xml[:application_tag] + permission + "\n    " + xml[application_tag:]

receiver = '''        <receiver
            android:name=".MosqueGeofenceReceiver"
            android:enabled="true"
            android:exported="false" />'''
boot_receiver_manifest = '''        <receiver
            android:name=".MosqueGeofenceBootReceiver"
            android:enabled="true"
            android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>'''
if "</application>" not in xml:
    raise SystemExit("Could not find closing application element in AndroidManifest.xml")
if 'android:name=".MosqueGeofenceReceiver"' not in xml:
    xml = xml.replace("    </application>", receiver + "\n    </application>", 1)
if 'android:name=".MosqueGeofenceBootReceiver"' not in xml:
    xml = xml.replace("    </application>", boot_receiver_manifest + "\n    </application>", 1)
manifest.write_text(xml, encoding="utf-8")

manager = r'''package com.iqama.prayertimes;

import android.Manifest;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingClient;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

public final class MosqueGeofenceManager {
    private static final String PREFS = "iqama_mosque_geofences";
    private static final String CONFIG = "config_json";
    private static final int REQUEST_CODE = 7319;

    private MosqueGeofenceManager() {}

    static PendingIntent geofencePendingIntent(Context context) {
        Intent intent = new Intent(context, MosqueGeofenceReceiver.class)
            .setAction(MosqueGeofenceReceiver.ACTION_TRANSITION);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
        return PendingIntent.getBroadcast(context, REQUEST_CODE, intent, flags);
    }

    public static String sync(Context context, String json) {
        return syncInternal(context, json, null);
    }

    public static void syncAfterBoot(Context context, String json, BroadcastReceiver.PendingResult pending) {
        String result = syncInternal(context, json, pending);
        if (pending != null && !result.startsWith("REGISTERING:") &&
            !result.startsWith("CLEANING:")) pending.finish();
    }

    private static String syncInternal(Context context, String json, BroadcastReceiver.PendingResult pending) {
        try {
            JSONObject config = new JSONObject(json);
            SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            if (!config.optBoolean("enabled", false)) {
                GeofencingClient client = LocationServices.getGeofencingClient(context);
                client.removeGeofences(geofencePendingIntent(context));
                prefs.edit().putString(CONFIG, config.toString())
                    .putString("registration_status", "DISABLED")
                    .putInt("registered_count", 0)
                    .remove("last_error")
                    .putStringSet("inside_ids", new java.util.HashSet<>())
                    .putBoolean("manual_silent_dismissed", false).apply();
                MosqueGeofenceReceiver.refreshSilentState(context);
                return "DISABLED";
            }
            JSONArray places = config.optJSONArray("mosques");
            if (places == null || places.length() == 0) {
                GeofencingClient client = LocationServices.getGeofencingClient(context);
                client.removeGeofences(geofencePendingIntent(context));
                prefs.edit().putString(CONFIG, config.toString())
                    .putString("registration_status", "NO_GEOFENCES")
                    .putInt("registered_count", 0)
                    .remove("last_error")
                    .putStringSet("inside_ids", new java.util.HashSet<>())
                    .putBoolean("manual_silent_dismissed", false).apply();
                MosqueGeofenceReceiver.refreshSilentState(context);
                return "NO_GEOFENCES";
            }
            boolean hasFineLocation = ContextCompat.checkSelfPermission(
                context, Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED;
            boolean hasBackgroundLocation = Build.VERSION.SDK_INT < 29 ||
                ContextCompat.checkSelfPermission(
                    context, Manifest.permission.ACCESS_BACKGROUND_LOCATION
                ) == PackageManager.PERMISSION_GRANTED;

            if (!hasFineLocation || !hasBackgroundLocation) {
                // Permissions may be revoked while the app is in the background.
                // Persist the latest user configuration, remove stale registrations,
                // clear stale INSIDE state, and restore any ringer state owned by this feature.
                prefs.edit().putString(CONFIG, config.toString()).apply();
                GeofencingClient client = LocationServices.getGeofencingClient(context);
                client.removeGeofences(geofencePendingIntent(context)).addOnCompleteListener(task -> {
                    prefs.edit().putStringSet("inside_ids", new java.util.HashSet<>())
                        .putBoolean("manual_silent_dismissed", false)
                        .putBoolean("awaiting_geofence_after_boot", false).apply();
                    MosqueGeofenceReceiver.refreshSilentState(context);
                    if (pending != null) pending.finish();
                });
                if (pending != null) return "CLEANING:LOCATION_PERMISSION";
                return !hasFineLocation
                    ? "NEEDS_FINE_LOCATION_PERMISSION"
                    : "NEEDS_BACKGROUND_LOCATION_PERMISSION";
            }

            List<Geofence> fences = new ArrayList<>();
            if (places != null) {
                for (int i = 0; i < places.length() && fences.size() < 90; i++) {
                    JSONObject place = places.optJSONObject(i);
                    if (place == null) continue;
                    String id = place.optString("id", "");
                    double lat = place.optDouble("lat", Double.NaN);
                    double lng = place.optDouble("lng", Double.NaN);
                    float radius = (float) Math.max(50, Math.min(1000, place.optDouble("radiusMeters", 100)));
                    if (id.isEmpty() || (Double.isNaN(lat) || Double.isInfinite(lat)) || (Double.isNaN(lng) || Double.isInfinite(lng)) ||
                        lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
                    fences.add(new Geofence.Builder()
                        .setRequestId(id)
                        .setCircularRegion(lat, lng, radius)
                        .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER |
                            Geofence.GEOFENCE_TRANSITION_EXIT | Geofence.GEOFENCE_TRANSITION_DWELL)
                        .setLoiteringDelay(60000)
                        .setNotificationResponsiveness(10000)
                        .setExpirationDuration(Geofence.NEVER_EXPIRE)
                        .build());
                }
            }
            prefs.edit().putString(CONFIG, config.toString())
                .putString("registration_status", "REGISTERING")
                .putInt("requested_count", fences.size())
                .putInt("registered_count", 0)
                .remove("last_error").apply();
            GeofencingClient client = LocationServices.getGeofencingClient(context);
            PendingIntent pi = geofencePendingIntent(context);
            client.removeGeofences(pi).addOnCompleteListener(task -> {
                if (fences.isEmpty()) {
                    prefs.edit().putString("registration_status", "NO_VALID_GEOFENCES")
                        .putInt("registered_count", 0)
                        .putLong("registration_updated_at", System.currentTimeMillis())
                        .putStringSet("inside_ids", new java.util.HashSet<>()).apply();
                    MosqueGeofenceReceiver.refreshSilentState(context);
                    if (pending != null) pending.finish();
                    return;
                }
                GeofencingRequest request = new GeofencingRequest.Builder()
                    .setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER | GeofencingRequest.INITIAL_TRIGGER_DWELL)
                    .addGeofences(fences)
                    .build();
                boolean fineStillGranted = ContextCompat.checkSelfPermission(
                    context, Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED;
                boolean backgroundStillGranted = Build.VERSION.SDK_INT < 29 ||
                    ContextCompat.checkSelfPermission(
                        context, Manifest.permission.ACCESS_BACKGROUND_LOCATION
                    ) == PackageManager.PERMISSION_GRANTED;
                if (!fineStillGranted || !backgroundStillGranted) {
                    prefs.edit().putStringSet("inside_ids", new java.util.HashSet<>()).apply();
                    MosqueGeofenceReceiver.refreshSilentState(context);
                    if (pending != null) pending.finish();
                    return;
                }
                client.addGeofences(request, pi).addOnCompleteListener(addTask -> {
                    if (!addTask.isSuccessful()) {
                        Exception error = addTask.getException();
                        prefs.edit().putString("registration_status", "FAILED")
                            .putInt("registered_count", 0)
                            .putString("last_error", error == null ? "Geofence registration failed" :
                                error.getClass().getSimpleName() + ": " + error.getMessage())
                            .putLong("registration_updated_at", System.currentTimeMillis()).apply();
                    } else {
                        prefs.edit().putString("registration_status", "REGISTERED")
                            .putInt("registered_count", fences.size())
                            .remove("last_error")
                            .putLong("registration_updated_at", System.currentTimeMillis()).apply();
                    }
                    if (pending != null) pending.finish();
                });
            });
            return "REGISTERING:" + fences.size();
        } catch (Exception error) {
            return "ERROR:" + error.getMessage();
        }
    }
}
'''
(java_dir / "MosqueGeofenceManager.java").write_text(manager, encoding="utf-8")

receiver_java = r'''package com.iqama.prayertimes;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.app.NotificationManager;
import android.os.Build;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Set;

public class MosqueGeofenceReceiver extends BroadcastReceiver {
    public static final String ACTION_TRANSITION = "com.iqama.prayertimes.MOSQUE_GEOFENCE_TRANSITION";
    public static final String ACTION_REFRESH = "com.iqama.prayertimes.MOSQUE_GEOFENCE_REFRESH";
    private static final String PREFS = "iqama_mosque_geofences";

    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            refreshSilentState(context);
            return;
        }
        GeofencingEvent event = GeofencingEvent.fromIntent(intent);
        if (event == null) {
            recordEventError(prefs, "NULL_EVENT", "GeofencingEvent.fromIntent returned null");
            return;
        }
        if (event.hasError()) {
            recordEventError(prefs, "GEOFENCE_ERROR", "code=" + event.getErrorCode());
            return;
        }
        Set<String> inside = new HashSet<>(prefs.getStringSet("inside_ids", new HashSet<>()));
        if (event.getTriggeringGeofences() == null) {
            recordEventError(prefs, "EMPTY_TRIGGER", "No triggering geofences");
            return;
        }
        int transition = event.getGeofenceTransition();
        if (transition == Geofence.GEOFENCE_TRANSITION_ENTER || transition == Geofence.GEOFENCE_TRANSITION_DWELL) {
            for (Geofence fence : event.getTriggeringGeofences()) inside.add(fence.getRequestId());
        } else if (transition == Geofence.GEOFENCE_TRANSITION_EXIT) {
            for (Geofence fence : event.getTriggeringGeofences()) inside.remove(fence.getRequestId());
        } else {
            recordEventError(prefs, "UNKNOWN_TRANSITION", "transition=" + transition);
            return;
        }
        StringBuilder triggered = new StringBuilder();
        for (Geofence fence : event.getTriggeringGeofences()) {
            if (triggered.length() > 0) triggered.append(",");
            triggered.append(fence.getRequestId());
        }
        prefs.edit().putStringSet("inside_ids", inside)
            .putLong("last_event_at", System.currentTimeMillis())
            .putInt("last_transition", transition)
            .putString("last_triggered_ids", triggered.toString())
            .putInt("last_inside_count", inside.size())
            .remove("last_event_error")
            .putBoolean("awaiting_geofence_after_boot", false).apply();
        refreshSilentState(context);
    }

    private static void recordEventError(SharedPreferences prefs, String code, String detail) {
        prefs.edit().putLong("last_event_at", System.currentTimeMillis())
            .putString("last_event_error", code + ": " + detail).apply();
        android.util.Log.w("MosqueGeofence", code + ": " + detail);
    }

    public static void refreshSilentState(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean shouldSilence = false;
        String requestedMode = "silent";
        try {
            JSONObject config = new JSONObject(prefs.getString("config_json", "{}"));
            requestedMode = config.optString("ringerMode", "silent");
            if (!config.optBoolean("enabled", false)) {
                setRingerSilent(context, false, config.optString("ringerMode", "silent"));
                return;
            }
            Set<String> inside = prefs.getStringSet("inside_ids", new HashSet<>());
            JSONArray places = config.optJSONArray("mosques");
            boolean insideEligibleMosque = false;
            if (places != null) {
                for (int i = 0; i < places.length(); i++) {
                    JSONObject place = places.optJSONObject(i);
                    if (place != null && inside.contains(place.optString("id"))) {
                        insideEligibleMosque = true;
                        break;
                    }
                }
            }
            if (insideEligibleMosque) {
                if (!config.optBoolean("onlyDuringPrayerTimes", true)) {
                    shouldSilence = true;
                } else {
                    JSONArray windows = config.optJSONArray("prayerWindows");
                    long now = System.currentTimeMillis();
                    if (windows != null) {
                        for (int i = 0; i < windows.length(); i++) {
                            JSONObject window = windows.optJSONObject(i);
                            if (window != null && now >= window.optLong("startMs") && now <= window.optLong("endMs")) {
                                shouldSilence = true;
                                break;
                            }
                        }
                    }
                    scheduleWindowRefreshes(context, windows);
                }
            }
            // A manual dismissal remains effective until the current eligible period ends.
            boolean awaitingInitialGeofence = prefs.getBoolean("awaiting_geofence_after_boot", false);
            if (shouldSilence && prefs.getBoolean("manual_silent_dismissed", false)) {
                shouldSilence = false;
            } else if (!shouldSilence && !awaitingInitialGeofence) {
                prefs.edit().putBoolean("manual_silent_dismissed", false).apply();
            }
        } catch (Exception error) {
            android.util.Log.e("MosqueGeofence", "Unable to evaluate silent-mode state", error);
            prefs.edit().putString("last_state_error", error.getClass().getSimpleName() + ": " + error.getMessage()).apply();
        }
        setRingerSilent(context, shouldSilence, requestedMode);
    }

    public static void dismissMosqueSilent(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putBoolean("manual_silent_dismissed", true).apply();
        setRingerSilent(context, false, "silent");
    }

    public static boolean isMosqueSilentDismissed(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean("manual_silent_dismissed", false);
    }

    public static void clearMosqueSilentDismissal(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putBoolean("manual_silent_dismissed", false)
            .putBoolean("awaiting_geofence_after_boot", false)
            .putStringSet("inside_ids", new java.util.HashSet<>()).apply();
        refreshSilentState(context);
    }

    private static void scheduleWindowRefreshes(Context context, JSONArray windows) {
        if (windows == null) return;
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarm == null) return;
        long now = System.currentTimeMillis();
        long nextRefresh = Long.MAX_VALUE;
        for (int i = 0; i < windows.length(); i++) {
            JSONObject window = windows.optJSONObject(i);
            if (window == null) continue;
            long start = window.optLong("startMs");
            long end = window.optLong("endMs") + 1000;
            // If currently inside a prayer window, wake at its end; otherwise wake at the next start.
            if (now >= start && now <= end) {
                nextRefresh = Math.min(nextRefresh, end);
                break;
            }
            if (start > now) nextRefresh = Math.min(nextRefresh, start);
        }
        if (nextRefresh != Long.MAX_VALUE) scheduleRefresh(context, alarm, nextRefresh, 7400);
    }

    private static void scheduleRefresh(Context context, AlarmManager alarm, long at, int requestCode) {
        if (at <= System.currentTimeMillis()) return;
        Intent intent = new Intent(context, MosqueGeofenceReceiver.class).setAction(ACTION_REFRESH);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getBroadcast(context, requestCode, intent, flags);
        if (Build.VERSION.SDK_INT >= 23) alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else alarm.set(AlarmManager.RTC_WAKEUP, at, pi);
    }

    private static void setRingerSilent(Context context, boolean enable, String requestedMode) {
        try {
            AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
            NotificationManager notifications = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (audio == null) return;
            SharedPreferences state = context.getSharedPreferences("iqama_audio_state", Context.MODE_PRIVATE);
            boolean hasDndAccess = Build.VERSION.SDK_INT < 23 || notifications == null || notifications.isNotificationPolicyAccessGranted();
            if (enable && !hasDndAccess) {
                state.edit().putBoolean("last_silent_error_dnd", true)
                    .putString("last_silent_error", "Notification Policy Access is not granted")
                    .putLong("last_audio_attempt_at", System.currentTimeMillis()).apply();
                android.util.Log.w("MosqueGeofence", "Cannot enable silent mode: Notification Policy Access missing");
                return;
            }
            state.edit().putBoolean("last_silent_error_dnd", false).apply();
            if (enable) {
                if (!state.getBoolean("silent_active", false)) {
                    state.edit().putInt("previous_ringer_mode", audio.getRingerMode()).apply();
                }
                int targetMode = "vibrate".equalsIgnoreCase(requestedMode)
                    ? AudioManager.RINGER_MODE_VIBRATE : AudioManager.RINGER_MODE_SILENT;
                audio.setRingerMode(targetMode);
                boolean applied = audio.getRingerMode() == targetMode;
                state.edit().putBoolean("silent_active", applied)
                    .putBoolean("last_silent_error_dnd", false)
                    .putInt("applied_ringer_mode", targetMode)
                    .putString("last_audio_action", applied ? (targetMode == AudioManager.RINGER_MODE_VIBRATE ? "VIBRATE_APPLIED" : "SILENT_APPLIED") : "SILENT_NOT_APPLIED")
                    .putInt("last_audio_mode_after", audio.getRingerMode())
                    .putLong("last_audio_attempt_at", System.currentTimeMillis())
                    .apply();
                if (!applied) {
                    state.edit().putString("last_silent_error", "Ringer mode did not change to SILENT").apply();
                    android.util.Log.w("MosqueGeofence", "Ringer mode request was not applied");
                    return;
                }
            } else if (state.getBoolean("silent_active", false)) {
                // Restore only if the phone is still in the silent mode set by this feature.
                // If the user changed the ringer mode manually, preserve that newer choice.
                int appliedMode = state.getInt("applied_ringer_mode", AudioManager.RINGER_MODE_SILENT);
                if (audio.getRingerMode() == appliedMode) {
                    audio.setRingerMode(state.getInt("previous_ringer_mode", AudioManager.RINGER_MODE_NORMAL));
                }
                int restoredMode = audio.getRingerMode();
                boolean restored = restoredMode != appliedMode;
                state.edit().putBoolean("silent_active", !restored)
                    .remove("applied_ringer_mode")
                    .putString("last_audio_action", restored ? "RESTORED" : "RESTORE_NOT_APPLIED")
                    .putInt("last_audio_mode_after", restoredMode)
                    .putLong("last_audio_attempt_at", System.currentTimeMillis())
                    .apply();
                if (!restored) {
                    state.edit().putString("last_silent_error", "Ringer mode remained SILENT after restore request").apply();
                    android.util.Log.w("MosqueGeofence", "Ringer mode restore request was not applied");
                }
            }
        } catch (SecurityException error) {
            SharedPreferences state = context.getSharedPreferences("iqama_audio_state", Context.MODE_PRIVATE);
            state.edit().putString("last_audio_action", "SECURITY_EXCEPTION")
                .putString("last_silent_error", error.getClass().getSimpleName() + ": " + error.getMessage())
                .putLong("last_audio_attempt_at", System.currentTimeMillis()).apply();
            android.util.Log.e("MosqueGeofence", "Audio policy access rejected by Android", error);
        } catch (Exception error) {
            SharedPreferences state = context.getSharedPreferences("iqama_audio_state", Context.MODE_PRIVATE);
            state.edit().putString("last_audio_action", "AUDIO_EXCEPTION")
                .putString("last_silent_error", error.getClass().getSimpleName() + ": " + error.getMessage())
                .putLong("last_audio_attempt_at", System.currentTimeMillis()).apply();
            android.util.Log.e("MosqueGeofence", "Unable to change ringer mode", error);
        }
    }
}
'''
(java_dir / "MosqueGeofenceReceiver.java").write_text(receiver_java, encoding="utf-8")

boot_receiver = r'''package com.iqama.prayertimes;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class MosqueGeofenceBootReceiver extends BroadcastReceiver {
    private static final String PREFS = "iqama_mosque_geofences";
    private static final String CONFIG = "config_json";

    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) &&
            !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String config = prefs.getString(CONFIG, null);
        if (config == null || config.isEmpty()) return;
        // A reboot invalidates the in-memory geofence state. Clear stale INSIDE markers and
        // restore the pre-mosque ringer mode before Android reports fresh initial ENTER events.
        prefs.edit().putStringSet("inside_ids", new java.util.HashSet<>())
            .putBoolean("awaiting_geofence_after_boot", true).apply();
        MosqueGeofenceReceiver.refreshSilentState(context);
        BroadcastReceiver.PendingResult pending = goAsync();
        MosqueGeofenceManager.syncAfterBoot(context, config, pending);
    }
}
'''
(java_dir / "MosqueGeofenceBootReceiver.java").write_text(boot_receiver, encoding="utf-8")

main = java_dir / "MainActivity.java"
source = main.read_text(encoding="utf-8")
bridge_anchor = '        @JavascriptInterface\n        public void showNotification(String title, String body) {'
if bridge_anchor not in source:
    raise SystemExit("Could not find IqamaNativeBridge.showNotification() insertion point")

# Inject each bridge method independently to keep repeated preparation idempotent.
bridge_methods = {
    "syncMosqueGeofences": '''        @JavascriptInterface
        public String syncMosqueGeofences(String configJson) {
            return MosqueGeofenceManager.sync(context, configJson);
        }
''',
    "getMosqueGeofenceStatus": '''        @JavascriptInterface
        public String getMosqueGeofenceStatus() {
            android.content.SharedPreferences prefs = context.getSharedPreferences("iqama_mosque_geofences", Context.MODE_PRIVATE);
            org.json.JSONObject status = new org.json.JSONObject();
            try {
                status.put("status", prefs.getString("registration_status", "NOT_REGISTERED"));
                status.put("registeredCount", prefs.getInt("registered_count", 0));
                status.put("requestedCount", prefs.getInt("requested_count", 0));
                status.put("lastError", prefs.getString("last_error", ""));
                status.put("updatedAt", prefs.getLong("registration_updated_at", 0));
                status.put("hasFineLocation", ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED);
                status.put("hasBackgroundLocation", Build.VERSION.SDK_INT < 29 || ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED);
            } catch (Exception ignored) {}
            return status.toString();
        }
''',
    "dismissMosqueSilent": '''        @JavascriptInterface
        public void dismissMosqueSilent() {
            MosqueGeofenceReceiver.dismissMosqueSilent(context);
        }
''',
    "isMosqueSilentDismissed": '''        @JavascriptInterface
        public boolean isMosqueSilentDismissed() {
            return MosqueGeofenceReceiver.isMosqueSilentDismissed(context);
        }
''',
    "clearMosqueSilentDismissal": '''        @JavascriptInterface
        public void clearMosqueSilentDismissal() {
            MosqueGeofenceReceiver.clearMosqueSilentDismissal(context);
        }
''',
    "isRingerSilentByMosque": '''        @JavascriptInterface
        public boolean isRingerSilentByMosque() {
            AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
            return audio != null &&
                context.getSharedPreferences("iqama_audio_state", Context.MODE_PRIVATE).getBoolean("silent_active", false) &&
                audio.getRingerMode() == AudioManager.RINGER_MODE_SILENT;
        }
''',
    "hasBackgroundLocationPermission": '''        @JavascriptInterface
        public boolean hasBackgroundLocationPermission() {
            return Build.VERSION.SDK_INT < 29 ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED;
        }
''',
    "requestBackgroundLocationPermission": '''        @JavascriptInterface
        public void requestBackgroundLocationPermission() {
            Intent settings = new Intent("android.intent.action.MANAGE_APP_PERMISSION");
            settings.putExtra(Intent.EXTRA_PACKAGE_NAME, context.getPackageName());
            settings.putExtra("android.intent.extra.PERMISSION_NAME", Manifest.permission.ACCESS_BACKGROUND_LOCATION);
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                if (settings.resolveActivity(context.getPackageManager()) != null) {
                    context.startActivity(settings);
                    return;
                }
            } catch (Exception ignored) {}
            Intent appSettings = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                android.net.Uri.parse("package:" + context.getPackageName()));
            appSettings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(appSettings);
        }
''',
}

for method_name, method_source in bridge_methods.items():
    declaration = re.compile(r"\bpublic\s+(?:String|void|boolean)\s+" + re.escape(method_name) + r"\s*\(")
    matches = list(declaration.finditer(source))
    if len(matches) > 1:
        raise SystemExit("Duplicate IqamaNativeBridge method already exists: " + method_name)
    if not matches:
        source = source.replace(bridge_anchor, method_source + bridge_anchor, 1)

main.write_text(source, encoding="utf-8")
required_bridge_methods = (
    "syncMosqueGeofences",
    "getMosqueGeofenceStatus",
    "dismissMosqueSilent",
    "isMosqueSilentDismissed",
    "clearMosqueSilentDismissal",
    "isRingerSilentByMosque",
    "hasBackgroundLocationPermission",
    "requestBackgroundLocationPermission",
)
for method_name in required_bridge_methods:
    declaration = re.compile(r"\bpublic\s+(?:String|void|boolean)\s+" + re.escape(method_name) + r"\s*\(")
    if len(declaration.findall(source)) != 1:
        raise SystemExit("AndroidNative bridge method must exist exactly once: " + method_name)

# Structural checks catch incomplete generation, but do not replace Java/Gradle compilation.
generated_sources = {
    "MosqueGeofenceManager.java": "public final class MosqueGeofenceManager",
    "MosqueGeofenceReceiver.java": "public class MosqueGeofenceReceiver",
    "MosqueGeofenceBootReceiver.java": "public class MosqueGeofenceBootReceiver",
}
for filename, class_declaration in generated_sources.items():
    generated_path = java_dir / filename
    if not generated_path.exists() or class_declaration not in generated_path.read_text(encoding="utf-8"):
        raise SystemExit("Generated Android source validation failed: " + filename)

receiver_source = (java_dir / "MosqueGeofenceReceiver.java").read_text(encoding="utf-8")
if ("manual_silent_dismissed" not in receiver_source or
        "dismissMosqueSilent(Context context)" not in receiver_source or
        "isMosqueSilentDismissed(Context context)" not in receiver_source or
        "clearMosqueSilentDismissal(Context context)" not in receiver_source or
        "awaiting_geofence_after_boot" not in receiver_source or
        'getBoolean("silent_active", false)' not in source):
    raise SystemExit("Generated native receiver is missing persisted manual-dismiss handling")
if ("getMosqueGeofenceStatus()" not in source or
        "dismissMosqueSilent()" not in source or
        "isMosqueSilentDismissed()" not in source or
        "clearMosqueSilentDismissal()" not in source or
        "isRingerSilentByMosque()" not in source):
    raise SystemExit("MainActivity bridge is missing persisted mosque-silent state methods")

for required in (
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.ACCESS_BACKGROUND_LOCATION",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    'android:name=".MosqueGeofenceReceiver"',
    'android:name=".MosqueGeofenceBootReceiver"',
):
    if required not in xml:
        raise SystemExit("AndroidManifest validation failed: missing " + required)

if dependency not in gradle_text:
    raise SystemExit("Gradle dependency validation failed: Play Services Location missing")

print("Geofencing Java files, AndroidManifest, Gradle dependency and AndroidNative bridge passed structural checks; compilation was not run.")
