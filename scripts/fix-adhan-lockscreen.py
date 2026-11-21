import re
from pathlib import Path

root = Path("android/app/src/main")
java_dir = root / "java/com/iqama/prayertimes"
manifest_path = root / "AndroidManifest.xml"
service_path = java_dir / "AdhanPlaybackService.java"
receiver_path = java_dir / "PrayerAlarmReceiver.java"
main_path = java_dir / "MainActivity.java"

for path in (manifest_path, service_path, receiver_path, main_path):
    if not path.exists():
        raise SystemExit("Required generated Android file is missing: " + str(path))

manifest = manifest_path.read_text(encoding="utf-8")
permission = '    <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />'
if "android.permission.USE_FULL_SCREEN_INTENT" not in manifest:
    marker = '    <application'
    if marker not in manifest:
        raise SystemExit("AndroidManifest application insertion point not found.")
    manifest = manifest.replace(marker, permission + "\n" + marker, 1)

activity_declaration = '''    <activity
        android:name=".AdhanLockScreenActivity"
        android:exported="false"
        android:excludeFromRecents="true"
        android:showWhenLocked="true"
        android:turnScreenOn="true"
        android:theme="@android:style/Theme.Material.NoActionBar" />'''
if 'android:name=".AdhanLockScreenActivity"' not in manifest:
    if "</application>" not in manifest:
        raise SystemExit("AndroidManifest application closing tag not found.")
    manifest = manifest.replace("</application>", activity_declaration + "\n    </application>", 1)
manifest_path.write_text(manifest, encoding="utf-8")

activity_source = r'''package com.iqama.prayertimes;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class AdhanLockScreenActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            );
        }

        Window window = getWindow();
        window.setStatusBarColor(Color.rgb(7, 19, 15));
        window.setNavigationBarColor(Color.rgb(7, 19, 15));
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        String title = getIntent().getStringExtra("prayerTitle");
        String body = getIntent().getStringExtra("prayerBody");
        if (title == null || title.trim().isEmpty()) title = "حان الآن وقت الصلاة";
        if (body == null || body.trim().isEmpty()) body = "الأذان قيد التشغيل";

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setPadding(36, 48, 36, 48);
        layout.setBackgroundColor(Color.rgb(7, 19, 15));

        TextView app = new TextView(this);
        app.setText("إقامة");
        app.setTextColor(Color.rgb(212, 175, 55));
        app.setTextSize(22);
        app.setGravity(Gravity.CENTER);
        layout.addView(app, new LinearLayout.LayoutParams(-1, -2));

        TextView heading = new TextView(this);
        heading.setText(title);
        heading.setTextColor(Color.WHITE);
        heading.setTextSize(29);
        heading.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        heading.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams headingParams = new LinearLayout.LayoutParams(-1, -2);
        headingParams.topMargin = 44;
        layout.addView(heading, headingParams);

        TextView message = new TextView(this);
        message.setText(body + "\n\nالأذان قيد التشغيل");
        message.setTextColor(Color.LTGRAY);
        message.setTextSize(18);
        message.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams messageParams = new LinearLayout.LayoutParams(-1, -2);
        messageParams.topMargin = 24;
        layout.addView(message, messageParams);

        Button stop = new Button(this);
        stop.setText("إيقاف الأذان");
        stop.setTextSize(20);
        stop.setTextColor(Color.WHITE);
        stop.setAllCaps(false);
        stop.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(180, 35, 24)));
        LinearLayout.LayoutParams stopParams = new LinearLayout.LayoutParams(-1, -2);
        stopParams.topMargin = 72;
        layout.addView(stop, stopParams);
        stop.setOnClickListener(view -> {
            try {
                Intent service = new Intent(this, AdhanPlaybackService.class);
                service.setAction(AdhanPlaybackService.ACTION_STOP);
                startService(service);
                MainActivity.stopAdhanFromLockScreen();
            } catch (Exception ignored) {
                stopService(new Intent(this, AdhanPlaybackService.class));
            }
            finish();
        });

        setContentView(layout);
    }

    @Override public void onBackPressed() {
        // Do not stop the Adhan by dismissing the lock-screen surface accidentally.
        super.onBackPressed();
    }
}
'''
activity_path = java_dir / "AdhanLockScreenActivity.java"
if not activity_path.exists():
    activity_path.write_text(activity_source, encoding="utf-8")
else:
    existing = activity_path.read_text(encoding="utf-8")
    if "class AdhanLockScreenActivity" not in existing:
        raise SystemExit("An unrelated AdhanLockScreenActivity already exists.")

# Keep a live Activity reference only while MainActivity is alive, so the lock-screen
# action can stop WebView audio as well as the native foreground service.
main = main_path.read_text(encoding="utf-8")
class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+[^{]+\{)", main)
if not class_match:
    raise SystemExit("MainActivity class declaration not found.")
if "activeLockScreenStopTarget" not in main:
    main = main[:class_match.end()] + "\n    private static volatile MainActivity activeLockScreenStopTarget;\n" + main[class_match.end():]

on_create = re.search(r"(@Override\s+protected\s+void\s+onCreate\s*\([^)]*\)\s*\{)", main)
if not on_create:
    on_create = re.search(r"(@Override\s+public\s+void\s+onCreate\s*\([^)]*\)\s*\{)", main)
if not on_create:
    raise SystemExit("MainActivity onCreate method not found.")
if "activeLockScreenStopTarget = this;" not in main:
    main = main[:on_create.end()] + "\n        activeLockScreenStopTarget = this;" + main[on_create.end():]

if "stopAdhanFromLockScreen()" not in main:
    anchor = re.search(r"\n\s*@Override\s+public\s+void\s+onResume\s*\(", main)
    if not anchor:
        raise SystemExit("MainActivity onResume insertion point not found.")
    helper = '''
    public static void stopAdhanFromLockScreen() {
        MainActivity activity = activeLockScreenStopTarget;
        if (activity == null) return;
        activity.runOnUiThread(activity::stopAdhanFromSystem);
    }

'''
    main = main[:anchor.start()] + "\n" + helper + main[anchor.start():]

destroy = re.search(r"(@Override\s+public\s+void\s+onDestroy\s*\(\s*\)\s*\{)", main)
if destroy and "activeLockScreenStopTarget = null;" not in main:
    super_destroy = main.find("super.onDestroy();", destroy.end())
    if super_destroy >= 0:
        main = main[:super_destroy] + "if (activeLockScreenStopTarget == this) activeLockScreenStopTarget = null;\n        " + main[super_destroy:]
main_path.write_text(main, encoding="utf-8")

# Add prayer name/details to the foreground service request from scheduled alarms.
receiver = receiver_path.read_text(encoding="utf-8")
service_audio_line = 'serviceIntent.putExtra("audioFile", audioFile);'
if service_audio_line not in receiver:
    raise SystemExit("PrayerAlarmReceiver service audio handoff not found.")
if 'serviceIntent.putExtra("prayerTitle", title);' not in receiver:
    receiver = receiver.replace(
        service_audio_line,
        service_audio_line + '\n                      serviceIntent.putExtra("prayerTitle", title);\n                      serviceIntent.putExtra("prayerBody", body);',
        1
    )
receiver_path.write_text(receiver, encoding="utf-8")

# Make the playback notification high priority and attach a lock-screen full-screen surface.
service = service_path.read_text(encoding="utf-8")
service = service.replace(
    'private static final String CHANNEL = "iqama_adhan_playback";',
    'private static final String CHANNEL = "iqama_adhan_playback_v2";'
)
if "private String prayerTitle" not in service:
    anchor = "private AudioFocusRequest audioFocusRequest;"
    if anchor not in service:
        raise SystemExit("AdhanPlaybackService field insertion point not found.")
    service = service.replace(anchor, anchor + '\n              private String prayerTitle = "حان الآن وقت الصلاة";\n              private String prayerBody = "الأذان قيد التشغيل";', 1)

service = service.replace(
    'new NotificationChannel(CHANNEL, "تشغيل الأذان", NotificationManager.IMPORTANCE_LOW)',
    'new NotificationChannel(CHANNEL, "تشغيل الأذان", NotificationManager.IMPORTANCE_HIGH)'
)

# Match the generated Java regardless of heredoc indentation.
start_pattern = re.compile(
    r'(?m)^([ \t]*)startForeground\(NOTIFICATION_ID, buildNotification\(\)\);\n'
    r'\1String file = intent\.getStringExtra\("audioFile"\);'
)
start_replacement = r'''\1prayerTitle = intent.getStringExtra("prayerTitle");
\1prayerBody = intent.getStringExtra("prayerBody");
\1if (prayerTitle == null || prayerTitle.trim().isEmpty()) prayerTitle = "حان الآن وقت الصلاة";
\1if (prayerBody == null || prayerBody.trim().isEmpty()) prayerBody = "الأذان قيد التشغيل";
\1startForeground(NOTIFICATION_ID, buildNotification());
\1String file = intent.getStringExtra("audioFile");'''
service, start_count = start_pattern.subn(start_replacement, service, count=1)
if start_count == 0 and "prayerTitle = intent.getStringExtra" not in service:
    raise SystemExit("AdhanPlaybackService startForeground insertion point not found.")

if "Intent fullScreenIntent = new Intent(this, AdhanLockScreenActivity.class);" not in service:
    anchor = 'PendingIntent pi = PendingIntent.getActivity(this, NOTIFICATION_ID, open, flags);'
    if anchor not in service:
        raise SystemExit("Adhan notification content PendingIntent not found.")
    full_screen = '''PendingIntent pi = PendingIntent.getActivity(this, NOTIFICATION_ID, open, flags);
                  Intent fullScreenIntent = new Intent(this, AdhanLockScreenActivity.class);
                  fullScreenIntent.putExtra("prayerTitle", prayerTitle);
                  fullScreenIntent.putExtra("prayerBody", prayerBody);
                  fullScreenIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                  PendingIntent fullScreenPi = PendingIntent.getActivity(this, NOTIFICATION_ID + 2, fullScreenIntent, flags);'''
    service = service.replace(anchor, full_screen, 1)

# Replace the notification builder independent of generated indentation/spacing.
notification_pattern = re.compile(
    r'(?s)(?m)^([ \\t]*)return new NotificationCompat\\.Builder\\(this, CHANNEL\\)\\s*'
    r'.*?^\\1\\.setOngoing\\(true\\)\\.setOnlyAlertOnce\\(true\\)\\.build\\(\\);'
)
notification_replacement = r'''\\1return new NotificationCompat.Builder(this, CHANNEL)
\\1    .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
\\1    .setContentTitle("تطبيق إقامة")
\\1    .setContentText(prayerTitle)
\\1    .setStyle(new NotificationCompat.BigTextStyle().bigText(prayerBody + " — اضغط إيقاف لإنهاء الأذان"))
\\1    .setContentIntent(pi)
\\1    .setCategory(NotificationCompat.CATEGORY_ALARM)
\\1    .setPriority(NotificationCompat.PRIORITY_MAX)
\\1    .setFullScreenIntent(fullScreenPi, true)
\\1    .addAction(new NotificationCompat.Action.Builder(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi).build())
\\1    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
\\1    .setOngoing(true).setOnlyAlertOnce(true).build();'''
service, notification_count = notification_pattern.subn(notification_replacement, service, count=1)
if notification_count == 0 and "setFullScreenIntent(fullScreenPi, true)" not in service:
    raise SystemExit("Adhan notification builder replacement point not found.")
if old_notification in service:
    service = service.replace(old_notification, new_notification, 1)
elif "setFullScreenIntent(fullScreenPi, true)" not in service:
    raise SystemExit("Adhan notification builder replacement point not found.")
service_path.write_text(service, encoding="utf-8")

# Structural validation only. The generated Android project still requires a Gradle build.
for required in (
    "android.permission.USE_FULL_SCREEN_INTENT",
    'android:name=".AdhanLockScreenActivity"',
    'android:showWhenLocked="true"',
    'android:turnScreenOn="true"',
):
    if required not in manifest_path.read_text(encoding="utf-8"):
        raise SystemExit("Manifest validation failed: " + required)
for required in (
    "setFullScreenIntent(fullScreenPi, true)",
    'new NotificationChannel(CHANNEL, "تشغيل الأذان", NotificationManager.IMPORTANCE_HIGH)',
):
    if required not in service_path.read_text(encoding="utf-8"):
        raise SystemExit("Adhan service validation failed: " + required)
if "stopAdhanFromLockScreen()" not in main_path.read_text(encoding="utf-8"):
    raise SystemExit("MainActivity lock-screen stop bridge validation failed.")

print("Adhan lock-screen Activity, full-screen notification, prayer details, and WebView/native stop handoff injected; Java/Gradle compilation not yet run.")
