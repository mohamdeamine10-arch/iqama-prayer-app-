from pathlib import Path
import re

layout = Path("android/app/src/main/res/layout/iqama_widget.xml")
provider = Path("android/app/src/main/java/com/iqama/prayertimes/IqamaWidgetProvider.java")
if not layout.exists() or not provider.exists():
    raise SystemExit("Native widget layout/provider missing; refusing to patch.")

xml = layout.read_text(encoding="utf-8")
# Android's sp unit follows the user's system font scale. dp keeps widget typography fixed.
xml = re.sub(r'(android:textSize=")([0-9.]+)sp(")', r'\g<1>\g<2>dp\g<3>', xml)
layout.write_text(xml, encoding="utf-8")

java = provider.read_text(encoding="utf-8")
java = java.replace("TypedValue.COMPLEX_UNIT_SP", "TypedValue.COMPLEX_UNIT_DIP")
provider.write_text(java, encoding="utf-8")

if 'android:textSize="' in xml and re.search(r'android:textSize="[0-9.]+sp"', xml):
    raise SystemExit("Widget XML still contains scalable sp text sizes.")
if "TypedValue.COMPLEX_UNIT_SP" in java:
    raise SystemExit("Widget provider still uses scalable SP text sizes.")
print("Widget typography is now independent of Android system font scaling.")
