from pathlib import Path

path = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
if not path.exists():
    raise SystemExit("Generated MainActivity.java is missing; refusing to patch.")

source = path.read_text(encoding="utf-8")
anchor = """                  @JavascriptInterface
                  public void setAdhanMotionStopSettings(boolean stopOnFlip, boolean stopOnShake) {"""
method = """                  @JavascriptInterface
                  public void requestBackgroundLocationPermission() {
                      if (!(context instanceof MainActivity)) return;
                      MainActivity activity = (MainActivity) context;
                      activity.runOnUiThread(() -> {
                          Intent permissionIntent = new Intent("android.intent.action.MANAGE_APP_PERMISSION");
                          permissionIntent.putExtra("android.intent.extra.PACKAGE_NAME", context.getPackageName());
                          permissionIntent.putExtra("android.intent.extra.PERMISSION_NAME", Manifest.permission.ACCESS_BACKGROUND_LOCATION);
                          try {
                              activity.startActivity(permissionIntent);
                          } catch (Exception firstError) {
                              try {
                                  Intent appDetails = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                                  appDetails.setData(android.net.Uri.parse("package:" + context.getPackageName()));
                                  activity.startActivity(appDetails);
                              } catch (Exception fallbackError) {
                                  Toast.makeText(context, "افتح إعدادات التطبيق ثم أذونات الموقع واختر السماح طوال الوقت", Toast.LENGTH_LONG).show();
                              }
                          }
                      });
                  }

"""
if "public void requestBackgroundLocationPermission()" not in source:
    if anchor not in source:
        raise SystemExit("Could not find native bridge insertion point for background location settings.")
    source = source.replace(anchor, method + anchor, 1)
path.write_text(source, encoding="utf-8")
print("Background location settings bridge injected.")
