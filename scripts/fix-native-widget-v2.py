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
if start < 0:
    raise SystemExit("Could not find mosque button in widget layout.")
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
        + indent + '    android:textSize="11sp"\n'
        + indent + '    android:maxLines="1" />'
    )
    x = x[:prayer_view.end()] + iqama_view + x[prayer_view.end():]
# Make remaining actions share available width and keep RTL alignment.
x = x.replace('android:orientation="horizontal">\n                  <TextView\n                      android:id="@+id/widget_status"', 'android:orientation="horizontal"\n                  android:layoutDirection="rtl">\n                  <TextView\n                      android:id="@+id/widget_status"', 1)
layout.write_text(x, encoding="utf-8")

provider = Path("android/app/src/main/java/com/iqama/prayertimes/IqamaWidgetProvider.java")
j = provider.read_text(encoding="utf-8")
if 'widget_iqama_time' not in j:
    # Provider Java is generated with a different indentation level than the patch script.
    prayer_binding = re.search(
        r'(?m)^(\\s*)views\\.setTextViewText\\(R\\.id\\.widget_prayer_time,\\s*data\\.optString\\("prayerTime",\\s*"--:--"\\)\\);',
        j
    )
    if not prayer_binding:
        raise SystemExit("Could not locate widget_prayer_time binding in generated provider Java.")
    indent = prayer_binding.group(1)
    iqama_binding = (
        "\\n" + indent
        + 'views.setTextViewText(R.id.widget_iqama_time, "الإقامة " + data.optString("iqamaTime", "--:--"));'
    )
    j = j[:prayer_binding.end()] + iqama_binding + j[prayer_binding.end():]
# Replace the old mosque/status block with a status based on the actual prayer alarm toggle.
old = '''                      boolean silent = data.optBoolean("silentActive", false);
                      String mosque = data.optString("mosqueName", "");
                      views.setTextViewText(R.id.widget_status, silent ? "🕌 الصامت مفعّل داخل المسجد" : "✓ التنبيه مفعّل");
                      views.setTextViewText(R.id.widget_mosque_button, silent && !mosque.isEmpty() ? "🕌 " + mosque : "🕌 المسجد الحالي");

                      Intent open = new Intent(context, MainActivity.class);
                      open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                      PendingIntent openPi = PendingIntent.getActivity(context, 8100 + id, open, flags());
                      views.setOnClickPendingIntent(R.id.widget_root, openPi);
                      views.setOnClickPendingIntent(R.id.widget_mosque_button, openPi);'''
new = '''                      boolean alarmEnabled = data.optBoolean("alarmEnabled", true);
                      views.setTextViewText(R.id.widget_status, alarmEnabled ? "✓ التنبيه مفعّل" : "○ التنبيه غير مفعّل");

                      Intent open = new Intent(context, MainActivity.class);
                      open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                      PendingIntent openPi = PendingIntent.getActivity(context, 8100 + id, open, flags());
                      views.setOnClickPendingIntent(R.id.widget_root, openPi);'''
if old in j:
    j = j.replace(old, new, 1)
else:
    # Some prior workflow revisions may already have removed part of this block.
    j = re.sub(r'\s*String mosque = data\.optString\("mosqueName", ""\);\s*views\.setTextViewText\(R\.id\.widget_status,[\s\S]*?views\.setOnClickPendingIntent\(R\.id\.widget_mosque_button, openPi\);',
               '\n                      boolean alarmEnabled = data.optBoolean("alarmEnabled", true);\n                      views.setTextViewText(R.id.widget_status, alarmEnabled ? "✓ التنبيه مفعّل" : "○ التنبيه غير مفعّل");\n                      Intent open = new Intent(context, MainActivity.class);\n                      open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);\n                      PendingIntent openPi = PendingIntent.getActivity(context, 8100 + id, open, flags());\n                      views.setOnClickPendingIntent(R.id.widget_root, openPi);', j, count=1)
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
