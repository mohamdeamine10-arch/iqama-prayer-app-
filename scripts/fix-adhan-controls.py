from pathlib import Path

main_path = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
service_path = Path("android/app/src/main/java/com/iqama/prayertimes/AdhanPlaybackService.java")

if not main_path.exists() or not service_path.exists():
    raise SystemExit("Generated Android MainActivity or AdhanPlaybackService is missing; refusing to patch.")

main = main_path.read_text(encoding="utf-8")

def add_import(source, import_line):
    if import_line not in source:
        marker = "import android.media.AudioManager;"
        if marker in source:
            return source.replace(marker, marker + "\n" + import_line, 1)
        package_end = source.find("\n", source.find("package "))
        if package_end < 0:
            raise SystemExit("Could not locate Java package declaration.")
        return source[:package_end + 1] + "\n" + import_line + source[package_end + 1:]
    return source

main = add_import(main, "import android.media.AudioAttributes;")
main = add_import(main, "import android.media.AudioFocusRequest;")
main = add_import(main, "import android.view.KeyEvent;")

fields_anchor = "    private PowerManager.WakeLock wakeLock;"
fields = """    private PowerManager.WakeLock wakeLock;
    private AudioManager webAudioManager;
    private AudioManager.OnAudioFocusChangeListener webAudioFocusListener;
    private AudioFocusRequest webAudioFocusRequest;
    private volatile boolean webAdhanActive = false;"""
if "webAudioFocusRequest" not in main:
    if fields_anchor not in main:
        raise SystemExit("Could not locate MainActivity field insertion point.")
    main = main.replace(fields_anchor, fields, 1)

methods_anchor = "              @Override\n              public void onResume() {"
methods = """              private void requestWebAdhanAudioFocus() {
                  webAudioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
                  if (webAudioManager == null) return;
                  if (webAudioFocusListener == null) {
                      webAudioFocusListener = change -> {
                          if (change == AudioManager.AUDIOFOCUS_LOSS
                              || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                              || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                              runOnUiThread(this::stopAdhanFromSystem);
                          }
                      };
                  }
                  int result;
                  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                      if (webAudioFocusRequest == null) {
                          AudioAttributes attributes = new AudioAttributes.Builder()
                              .setUsage(AudioAttributes.USAGE_ALARM)
                              .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                              .build();
                          webAudioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                              .setAudioAttributes(attributes)
                              .setOnAudioFocusChangeListener(webAudioFocusListener)
                              .setWillPauseWhenDucked(true)
                              .build();
                      }
                      result = webAudioManager.requestAudioFocus(webAudioFocusRequest);
                  } else {
                      result = webAudioManager.requestAudioFocus(
                          webAudioFocusListener, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN);
                  }
                  webAdhanActive = result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
              }

              private void releaseWebAdhanAudioFocus() {
                  webAdhanActive = false;
                  if (webAudioManager == null || webAudioFocusListener == null) return;
                  try {
                      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && webAudioFocusRequest != null) {
                          webAudioManager.abandonAudioFocusRequest(webAudioFocusRequest);
                      } else {
                          webAudioManager.abandonAudioFocus(webAudioFocusListener);
                      }
                  } catch (Exception ignored) {}
              }

              private void stopAdhanFromSystem() {
                  try { stopService(new Intent(this, AdhanPlaybackService.class)); } catch (Exception ignored) {}
                  releaseWebAdhanAudioFocus();
                  if (getBridge() != null && getBridge().getWebView() != null) {
                      getBridge().getWebView().evaluateJavascript(
                          "window.dispatchEvent(new Event('iqama:stop-adhan'));", null);
                  }
              }

              @Override
              public boolean onKeyDown(int keyCode, KeyEvent event) {
                  boolean volumeKey = keyCode == KeyEvent.KEYCODE_VOLUME_UP
                      || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN;
                  if (volumeKey && (webAdhanActive || AdhanPlaybackService.isPlaying())) {
                      stopAdhanFromSystem();
                      return true;
                  }
                  return super.onKeyDown(keyCode, event);
              }

              @Override
              public void onResume() {"""
if "stopAdhanFromSystem()" not in main:
    if methods_anchor not in main:
        raise SystemExit("Could not locate MainActivity onResume insertion point.")
    main = main.replace(methods_anchor, methods, 1)

bridge_anchor = """                  @JavascriptInterface
                  public void showNotification(String title, String body) {"""
bridge_methods = """                  @JavascriptInterface
                  public void startAdhanAudio() {
                      if (context instanceof MainActivity) {
                          MainActivity activity = (MainActivity) context;
                          activity.runOnUiThread(activity::requestWebAdhanAudioFocus);
                      }
                  }

                  @JavascriptInterface
                  public void stopAdhan() {
                      if (context instanceof MainActivity) {
                          MainActivity activity = (MainActivity) context;
                          activity.runOnUiThread(() -> {
                              activity.stopService(new Intent(activity, AdhanPlaybackService.class));
                              activity.releaseWebAdhanAudioFocus();
                          });
                      } else {
                          context.stopService(new Intent(context, AdhanPlaybackService.class));
                      }
                  }

                  @JavascriptInterface
                  public void showNotification(String title, String body) {"""
if "public void startAdhanAudio()" not in main:
    if bridge_anchor not in main:
        raise SystemExit("Could not locate native bridge insertion point.")
    main = main.replace(bridge_anchor, bridge_methods, 1)

destroy_anchor = """              @Override
              public void onDestroy() {
                  super.onDestroy();
              }"""
destroy_replacement = """              @Override
              public void onDestroy() {
                  releaseWebAdhanAudioFocus();
                  super.onDestroy();
              }"""
if destroy_anchor in main:
    main = main.replace(destroy_anchor, destroy_replacement, 1)

main_path.write_text(main, encoding="utf-8")

service = service_path.read_text(encoding="utf-8")
service = add_import(service, "import android.media.AudioManager;")
service = add_import(service, "import android.media.AudioFocusRequest;")

if "public static boolean isPlaying()" not in service:
    service = service.replace(
        "              private MediaPlayer player;",
        """              private MediaPlayer player;
              private static volatile boolean active = false;
              private AudioManager audioManager;
              private AudioManager.OnAudioFocusChangeListener focusListener;
              private AudioFocusRequest focusRequest;

              public static boolean isPlaying() { return active; }

              private void requestPlaybackAudioFocus() {
                  audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
                  if (audioManager == null) return;
                  if (focusListener == null) {
                      focusListener = change -> {
                          if (change == AudioManager.AUDIOFOCUS_LOSS
                              || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                              || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                              finishPlayback();
                          }
                      };
                  }
                  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                      if (focusRequest == null) {
                          AudioAttributes attributes = new AudioAttributes.Builder()
                              .setUsage(AudioAttributes.USAGE_ALARM)
                              .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                              .build();
                          focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                              .setAudioAttributes(attributes)
                              .setOnAudioFocusChangeListener(focusListener)
                              .setWillPauseWhenDucked(true)
                              .build();
                      }
                      audioManager.requestAudioFocus(focusRequest);
                  } else {
                      audioManager.requestAudioFocus(
                          focusListener, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN);
                  }
              }

              private void abandonPlaybackAudioFocus() {
                  if (audioManager == null || focusListener == null) return;
                  try {
                      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
                          audioManager.abandonAudioFocusRequest(focusRequest);
                      } else {
                          audioManager.abandonAudioFocus(focusListener);
                      }
                  } catch (Exception ignored) {}
              }""",
        1
    )

# Acquire focus after the old player is released and before the new MediaPlayer starts.
if "requestPlaybackAudioFocus();" not in service:
    service = service.replace(
        "              private void playAsset(String file) {\n                  stopPlayback();\n                  try {",
        "              private void playAsset(String file) {\n                  stopPlayback();\n                  requestPlaybackAudioFocus();\n                  try {",
        1
    )

if "active = true;" not in service:
    service = service.replace("                      player.prepare(); player.start();",
                              "                      player.prepare(); player.start(); active = true;", 1)

if "active = false;" not in service:
    service = service.replace(
        "              private void stopPlayback() {\n                  if (player != null) {",
        "              private void stopPlayback() {\n                  active = false;\n                  abandonPlaybackAudioFocus();\n                  if (player != null) {",
        1
    )

if "public static boolean isPlaying()" not in service or "requestPlaybackAudioFocus();" not in service or "active = true;" not in service:
    raise SystemExit("Native playback interruption patch did not apply completely.")
service_path.write_text(service, encoding="utf-8")

print("Applied Android Adhan audio-focus interruption, app-level volume-key stop, and JS/native stop bridge.")
