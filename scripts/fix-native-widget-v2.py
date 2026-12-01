from pathlib import Path
import re, sys

# Patch the React -> native widget payload without changing the in-app card.
app = Path("src/App.tsx")
s = app.read_text(encoding="utf-8")
needle = '      prayerTime: next.timeFormatted,'
if needle not in s:
    raise SystemExit("Missing prayerTime field in App.tsx; refusing to guess.")
if 'iqamaTime: next.iqamaFormatted' not in s:
    s = s.replace(needle, needle + '\n      iqamaTime: next.iqamaFormatted,')
if 'alarmEnabled: preferences.prayerAlarmToggles[next.id]' not in s:
    needle2 = "      progressPercent: Math.max(0, Math.min(100, Math.round(prayerTimesData.progressRatio * 100))),"
    if needle2 not in s:
        raise SystemExit("Missing progressPercent field in App.tsx.")
    s = s.replace(needle2, needle2 + "\n      alarmEnabled: preferences.prayerAlarmToggles[next.id] ?? true,")
# The native widget must not display a mosque action or mosque name.
s = re.sub(r"\n\s*mosqueName: geofenceStatus\.closestMosque\?\.nameAr \|\| '',", "", s)
app.write_text(s, encoding="utf-8")

layout = Path("android/app/src/main/res/layout/iqama_widget.xml")
x = layout.read_text(encoding="utf-8")
# Remove the mosque button completely from the native widget.
start = x.find('android:id="@+id/widget_mosque_button"')
# The workflow may already have removed this view. Treat that as the desired state.
if start >= 0:
    tag_start = x.rfind("<", 0, start)
    tag_open_end = x.find(">", start)
    if tag_start < 0 or tag_open_end < 0:
        raise SystemExit("Could not locate mosque button XML start tag.")
    opening = x[tag_start:tag_open_end + 1]
    if opening.rstrip().endswith("/>"):
        tag_end = tag_open_end + 1
    else:
        match = re.match(r"<([A-Za-z0-9_]+)", opening)
        if not match:
            raise SystemExit("Could not parse mosque button XML tag.")
        closing = "</" + match.group(1) + ">"
        close_start = x.find(closing, tag_open_end + 1)
        if close_start < 0:
            raise SystemExit("Could not locate mosque button XML closing tag.")
        tag_end = close_start + len(closing)
    x = x[:tag_start] + x[tag_end:]
# RemoteViews supports a limited set of widget view classes; plain View is not safe here.
# Use empty TextViews for the two thin separators, preserving their layout and background.
x = re.sub(r'<View(?=\s)[^>]*/>', lambda m: m.group(0).replace('<View', '<TextView', 1).replace('/>', 'android:text="" />', 1), x)

# Give the clock/ring column more actual layout width; bitmap growth alone was clipped.
x, ring_column_changes = re.subn(r'(<FrameLayout\s+android:layout_width="0dp"\s+android:layout_height="match_parent"\s+android:layout_weight=")1(">)', r'\g<1>1.25\g<2>', x, count=1)
x, prayer_column_changes = re.subn(r'(<LinearLayout\s+android:layout_width="0dp"\s+android:layout_height="match_parent"\s+android:layout_weight=")1.15(")', r'\g<1>1.0\g<2>', x, count=1)
if ring_column_changes != 1 or prayer_column_changes != 1:
    raise SystemExit("Could not safely widen only the widget clock/ring column.")
if re.search(r'<View(?=\s)', x):
    raise SystemExit("Unsupported plain View remains in RemoteViews layout.")

# Add Iqama time beneath prayer time.
if 'widget_iqama_time' not in x:
    # YAML block scalars strip workflow indentation; match the XML element structurally.
    prayer_view = re.search(
        r'<TextView\s+android:id="@\+id/widget_prayer_time"[\s\S]*?android:fontFamily="monospace"\s*/>',
        x
    )
    if not prayer_view:
        raise SystemExit("Could not locate widget_prayer_time TextView in generated widget layout.")
    line_start = x.rfind("\n", 0, prayer_view.start()) + 1
    indent = re.match(r"[ \t]*", x[line_start:prayer_view.start()]).group(0)
    iqama_view = (
        "\n" + indent + '<TextView\n'
        + indent + '    android:id="@+id/widget_iqama_time"\n'
        + indent + '    android:layout_width="wrap_content"\n'
        + indent + '    android:layout_height="wrap_content"\n'
        + indent + '    android:text="الإقامة --:--"\n'
        + indent + '    android:textColor="#D9CCA7"\n'
        + indent + '    android:textSize="20sp"\n'
        + indent + '    android:maxLines="1" />'
    )
    x = x[:prayer_view.end()] + iqama_view + x[prayer_view.end():]
# Make remaining actions share available width and keep RTL alignment.
x = x.replace('android:orientation="horizontal">\n                  <TextView\n                      android:id="@+id/widget_status"', 'android:orientation="horizontal"\n                  android:layoutDirection="rtl">\n                  <TextView\n                      android:id="@+id/widget_status"', 1)
# Native RemoteViews use sp units, so Android fontScale is honored. Permit
# prayer labels to wrap and let dense clock fields shrink within their cells
# on very large accessibility text settings instead of clipping.
for view_id in ("widget_fajr_name", "widget_dhuhr_name", "widget_asr_name", "widget_maghrib_name", "widget_isha_name"):
    pattern = r'(<TextView\\s+android:id="@\\+id/' + view_id + r'"[\\s\\S]*?)\\s+android:maxLines="1"'
    x, _ = re.subn(pattern, r'\\1 android:breakStrategy="simple"', x, count=1)
for view_id in ("widget_clock", "widget_prayer_name", "widget_prayer_time", "widget_countdown"):
    pattern = r'(<(?:TextClock|TextView|Chronometer)\\s+android:id="@\\+id/' + view_id + r'"[\\s\\S]*?)(\\s*/>)'
    def add_auto_size(match):
        attrs = match.group(1)
        if "android:autoSizeTextType" in attrs:
            return match.group(0)
        return attrs + ' android:autoSizeTextType="uniform" android:autoSizeMinTextSize="10sp" android:autoSizeMaxTextSize="32sp" android:autoSizeStepGranularity="1sp"' + match.group(2)
    x, _ = re.subn(pattern, add_auto_size, x, count=1)
layout.write_text(x, encoding="utf-8")

provider = Path("android/app/src/main/java/com/iqama/prayertimes/IqamaWidgetProvider.java")
j = provider.read_text(encoding="utf-8")
if 'widget_iqama_time' not in j:
    # Match the generated Java call regardless of indentation.
    prayer_binding = re.search(
        r'(?m)^(\s*)views\.setTextViewText\(R\.id\.widget_prayer_time,\s*data\.optString\("prayerTime",\s*"--:--"\)\);',
        j
    )
    if not prayer_binding:
        raise SystemExit("Could not locate widget_prayer_time binding in generated provider Java.")
    indent = prayer_binding.group(1)
    iqama_binding = (
        "\n" + indent
        + 'views.setTextViewText(R.id.widget_iqama_time, "الإقامة " + data.optString("iqamaTime", "--:--"));'
    )
    j = j[:prayer_binding.end()] + iqama_binding + j[prayer_binding.end():]
# Replace the old mosque/status block with a status based on the actual prayer alarm toggle.
old = '''                      boolean silent = data.optBoolean("silentActive", false);
                      views.setTextViewText(R.id.widget_status, silent ? "الصامت مفعّل داخل المسجد" : "✓ التنبيه مفعّل");

                      Intent open = new Intent(context, MainActivity.class);
                      open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                      PendingIntent openPi = PendingIntent.getActivity(context, 8100 + id, open, flags());
                      views.setOnClickPendingIntent(R.id.widget_root, openPi);'''
new = '''                      boolean alarmEnabled = data.optBoolean("alarmEnabled", true);
                      views.setTextViewText(R.id.widget_status, alarmEnabled ? "✓ التنبيه مفعّل" : "○ التنبيه غير مفعّل");

                      Intent open = new Intent(context, MainActivity.class);
                      open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                      PendingIntent openPi = PendingIntent.getActivity(context, 8100 + id, open, flags());
                      views.setOnClickPendingIntent(R.id.widget_root, openPi);'''
if old in j:
    j = j.replace(old, new, 1)
else:
    # Handle the previous workflow variant which still displayed silent status.
    j = re.sub(r'\s*boolean silent = data\.optBoolean\("silentActive", false\);\s*views\.setTextViewText\(R\.id\.widget_status,[^\n]*\);',
               '\n                      boolean alarmEnabled = data.optBoolean("alarmEnabled", true);\n                      views.setTextViewText(R.id.widget_status, alarmEnabled ? "✓ التنبيه مفعّل" : "○ التنبيه غير مفعّل");', j, count=1)
if 'widget_mosque_button' in j:
    raise SystemExit("Mosque action reference remains in provider; refusing to build.")
provider.write_text(j, encoding="utf-8")

# Ensure the widget receiver remains registered and the native bridge keeps updatePrayerWidget.
manifest = Path("android/app/src/main/AndroidManifest.xml").read_text(encoding="utf-8")
if 'android:name=".IqamaWidgetProvider"' not in manifest:
    raise SystemExit("Widget receiver missing from AndroidManifest.xml.")
bridge = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java").read_text(encoding="utf-8")
if 'updatePrayerWidget(String widgetJson)' not in bridge:
    raise SystemExit("Native widget data bridge missing from MainActivity.java.")

print("Widget v2 patch applied: preserved in-app card, removed mosque action, added Iqama time and real alarm state.")


# Enlarge only the circular progress indicator so its inner area comfortably
# contains the live digital clock; do not alter widget card or text dimensions.
provider = Path("android/app/src/main/java/com/iqama/prayertimes/IqamaWidgetProvider.java")
j = provider.read_text(encoding="utf-8")
j, ring_changes = re.subn(r'int ringDp = Math\.max\(96, Math\.min\(availableHeightDp, \(int\)\(availableWidthDp \* 0\.43f\)\)\);',
    'int ringDp = Math.max(112, Math.min(availableHeightDp, (int)(availableWidthDp * 0.58f)));', j, count=1)
if ring_changes != 1:
    raise SystemExit("Could not safely enlarge the widget progress ring.")
provider.write_text(j, encoding="utf-8")

# Add an Android immersive reader bridge without changing normal app navigation.
main = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
m = main.read_text(encoding="utf-8")
pattern = r'(?m)^(\s*)@JavascriptInterface\s*\n\s*public void showNotification\(String title, String body\) \{'
if 'setReaderMode(boolean enabled)' not in m:
    match = re.search(pattern, m)
    if not match:
        raise SystemExit("Could not locate showNotification method for reader mode.")
    indent = match.group(1)
    method = """@JavascriptInterface
public void setReaderMode(boolean enabled) {
    if (!(context instanceof MainActivity)) return;
    MainActivity activity = (MainActivity) context;
    activity.runOnUiThread(() -> {
        android.view.View decor = activity.getWindow().getDecorView();
        if (enabled) {
            decor.setSystemUiVisibility(
                android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            );
            activity.setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR);
        } else {
            decor.setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
            activity.setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }
    });
}

"""
    method = "".join(indent + line if line.strip() else line for line in method.splitlines(keepends=True))
    m = m[:match.start()] + method + m[match.start():]
    main.write_text(m, encoding="utf-8")
