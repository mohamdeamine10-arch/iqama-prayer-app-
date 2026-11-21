import re
from pathlib import Path
from textwrap import dedent

main_path = Path("android/app/src/main/java/com/iqama/prayertimes/MainActivity.java")
service_path = Path("android/app/src/main/java/com/iqama/prayertimes/AdhanPlaybackService.java")
if not main_path.exists() or not service_path.exists():
    raise SystemExit("Generated Android MainActivity or AdhanPlaybackService is missing; refusing to patch.")

def add_import(source, import_line):
    if import_line in source:
        return source
    marker = "import android.media.AudioManager;"
    if marker in source:
        return source.replace(marker, marker + "\n" + import_line, 1)
    package_end = source.find("\n", source.find("package "))
    if package_end < 0:
        raise SystemExit("Could not locate Java package declaration.")
    return source[:package_end + 1] + "\n" + import_line + source[package_end + 1:]

main = main_path.read_text(encoding="utf-8")
for item in (
    "import android.media.AudioAttributes;",
    "import android.media.AudioFocusRequest;",
    "import android.view.KeyEvent;",
    "import android.media.VolumeProvider;",
    "import android.media.session.MediaSession;",
    "import android.media.session.PlaybackState;",
):
    main = add_import(main, item)

fields_anchor = "    private PowerManager.WakeLock wakeLock;"
fields = """    private PowerManager.WakeLock wakeLock;
    private AudioManager webAudioManager;
    private AudioManager.OnAudioFocusChangeListener webAudioFocusListener;
    private AudioFocusRequest webAudioFocusRequest;
    private volatile boolean webAdhanActive = false;
    private MediaSession webVolumeStopSession;"""
if "webAudioFocusRequest" not in main:
    if fields_anchor not in main:
        raise SystemExit("Could not locate MainActivity field insertion point.")
    main = main.replace(fields_anchor, fields, 1)

methods_anchor = "    @Override\n    public void onResume() {"
methods = dedent("""\
    private void activateWebVolumeStopSession() {
        if (webVolumeStopSession != null) return;
        webVolumeStopSession = new MediaSession(this, "IqamaAdhanWeb");
        webVolumeStopSession.setFlags(
            MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        webVolumeStopSession.setPlaybackToRemote(new VolumeProvider(
            VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 50) {
            @Override public void onAdjustVolume(int direction) {
                runOnUiThread(MainActivity.this::stopAdhanFromSystem);
            }
            @Override public void onSetVolumeTo(int volume) {
                runOnUiThread(MainActivity.this::stopAdhanFromSystem);
            }
        });
        webVolumeStopSession.setPlaybackState(new PlaybackState.Builder()
            .setState(PlaybackState.STATE_PLAYING, 0, 1.0f).build());
        webVolumeStopSession.setActive(true);
    }

    private void deactivateWebVolumeStopSession() {
        if (webVolumeStopSession == null) return;
        try { webVolumeStopSession.setActive(false); webVolumeStopSession.release(); } catch (Exception ignored) {}
        webVolumeStopSession = null;
    }

    private boolean requestWebAdhanAudioFocus() {
        webAudioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (webAudioManager == null) return false;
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
        if (result != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            webAdhanActive = false;
            return false;
        }
        webAdhanActive = true; // The WebView starts playback immediately after this bridge call.
        activateWebVolumeStopSession();
        return true;
    }

    private void releaseWebAdhanAudioFocus() {
        webAdhanActive = false;
        deactivateWebVolumeStopSession();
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
    public void onResume() {
    """)
if "stopAdhanFromSystem()" not in main:
    if methods_anchor not in main:
        raise SystemExit("Could not locate MainActivity onResume insertion point.")
    main = main.replace(methods_anchor, methods, 1)

dispatch_method = dedent("""\\
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event != null && event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
            int keyCode = event.getKeyCode();
            boolean volumeKey = keyCode == KeyEvent.KEYCODE_VOLUME_UP
                || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN;
            if (volumeKey && (webAdhanActive || AdhanPlaybackService.isPlaying())) {
                stopAdhanFromSystem();
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

""")
if "public boolean dispatchKeyEvent(KeyEvent event)" not in main:
    # Capacitor's generated MainActivity does not necessarily override onKeyDown.
    # Insert at a stable anchor owned by this patch instead of depending on
    # a framework callback being present in the generated template.
    dispatch_anchor = "    private void activateWebVolumeStopSession() {"
    if dispatch_anchor not in main:
        dispatch_anchor = "private void activateWebVolumeStopSession() {"
    if dispatch_anchor not in main:
        raise SystemExit("Could not locate stable MainActivity audio-session insertion point.")
    main = main.replace(dispatch_anchor, dispatch_method + dispatch_anchor, 1)

if len(re.findall(r"public boolean dispatchKeyEvent\s*\(KeyEvent event\)", main)) != 1:
    raise SystemExit("Hardware volume-key interception was not injected exactly once.")

bridge_anchor = """        @JavascriptInterface
        public void showNotification(String title, String body) {"""
start_bridge_method = dedent("""\
        @JavascriptInterface
        public boolean startAdhanAudio() {
            if (context instanceof MainActivity) {
                MainActivity activity = (MainActivity) context;
                return activity.requestWebAdhanAudioFocus();
            }
            return false;
        }

    """)
if "public void startAdhanAudio()" not in main:
    if bridge_anchor not in main:
        raise SystemExit("Could not locate native bridge insertion point for Adhan start.")
    main = main.replace(bridge_anchor, start_bridge_method + bridge_anchor, 1)

stop_bridge_method = dedent("""\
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

    """)
if "public void stopAdhan()" not in main:
    if bridge_anchor not in main:
        raise SystemExit("Could not locate native bridge insertion point for Adhan stop.")
    main = main.replace(bridge_anchor, stop_bridge_method + bridge_anchor, 1)

destroy_anchor = """    @Override
    public void onDestroy() {
        super.onDestroy();
    }"""
destroy_replacement = """    @Override
    public void onDestroy() {
        releaseWebAdhanAudioFocus();
        super.onDestroy();
    }"""
if destroy_anchor in main:
    main = main.replace(destroy_anchor, destroy_replacement, 1)
main_path.write_text(main, encoding="utf-8")

service = service_path.read_text(encoding="utf-8")
for item in (
    "import android.media.AudioManager;",
    "import android.media.AudioFocusRequest;",
    "import android.media.VolumeProvider;",
    "import android.media.session.MediaSession;",
    "import android.media.session.PlaybackState;",
):
    service = add_import(service, item)

if "public static boolean isPlaying()" not in service and "releasePlaybackResources()" not in service:
    anchor = "    private MediaPlayer player;"
    injected = dedent("""\
    private MediaPlayer player;
    private static volatile boolean active = false;
    private AudioManager audioManager;
    private AudioManager.OnAudioFocusChangeListener focusListener;
    private AudioFocusRequest focusRequest;
    private MediaSession volumeStopSession;

    public static boolean isPlaying() { return active; }

    private void activateVolumeStopSession() {
        if (volumeStopSession != null) return;
        volumeStopSession = new MediaSession(this, "IqamaAdhanService");
        volumeStopSession.setFlags(
            MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        volumeStopSession.setPlaybackToRemote(new VolumeProvider(
            VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 50) {
            @Override public void onAdjustVolume(int direction) { finishPlayback(); }
            @Override public void onSetVolumeTo(int volume) { finishPlayback(); }
        });
        volumeStopSession.setPlaybackState(new PlaybackState.Builder()
            .setState(PlaybackState.STATE_PLAYING, 0, 1.0f).build());
        volumeStopSession.setActive(true);
    }

    private void deactivateVolumeStopSession() {
        if (volumeStopSession == null) return;
        try { volumeStopSession.setActive(false); volumeStopSession.release(); } catch (Exception ignored) {}
        volumeStopSession = null;
    }

    private boolean requestPlaybackAudioFocus() {
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (audioManager == null) return false;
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
            int focusResult = audioManager.requestAudioFocus(focusRequest);
            if (focusResult != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return false;
        } else {
            int focusResult = audioManager.requestAudioFocus(
                focusListener, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN);
            if (focusResult != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return false;
        }
        activateVolumeStopSession();
        return true;
    }

    private void abandonPlaybackAudioFocus() {
        deactivateVolumeStopSession();
        if (audioManager == null || focusListener == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
                audioManager.abandonAudioFocusRequest(focusRequest);
            } else {
                audioManager.abandonAudioFocus(focusListener);
            }
        } catch (Exception ignored) {}
    }""")
    if anchor not in service:
        raise SystemExit("Could not locate native Adhan service player field.")
    service = service.replace(anchor, injected, 1)

if "releasePlaybackResources()" in service and "public static boolean isPlaying()" not in service:
    player_anchor = "    private MediaPlayer player;"
    if player_anchor not in service:
        raise SystemExit("Could not locate updated Adhan service player field.")
    support = dedent("""\
    private static volatile boolean active = false;
    private MediaSession volumeStopSession;

    public static boolean isPlaying() { return active; }

    private void activateVolumeStopSession() {
        if (volumeStopSession != null) return;
        volumeStopSession = new MediaSession(this, "IqamaAdhanService");
        volumeStopSession.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        volumeStopSession.setPlaybackToRemote(new VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 50) {
            @Override public void onAdjustVolume(int direction) { finishPlayback(); }
            @Override public void onSetVolumeTo(int volume) { finishPlayback(); }
        });
        volumeStopSession.setPlaybackState(new PlaybackState.Builder().setState(PlaybackState.STATE_PLAYING, 0, 1.0f).build());
        volumeStopSession.setActive(true);
    }

    private void deactivateVolumeStopSession() {
        if (volumeStopSession == null) return;
        try { volumeStopSession.setActive(false); volumeStopSession.release(); } catch (Exception ignored) {}
        volumeStopSession = null;
    }

    private void abandonPlaybackAudioFocus() {
        deactivateVolumeStopSession();
        releasePlaybackResources();
    }
    """)
    service = service.replace(player_anchor, player_anchor + "\n\n" + support, 1)

if "requestPlaybackAudioFocus();" not in service:
    anchor = "    private void playAsset(String file) {\n        stopPlayback();\n        try {"
    replacement = "    private void playAsset(String file) {\n        stopPlayback();\n        if (!requestPlaybackAudioFocus()) {\n            finishPlayback();\n            return;\n        }\n        try {"
    if anchor not in service:
        raise SystemExit("Could not locate Adhan service playback method.")
    service = service.replace(anchor, replacement, 1)

if "active = true;" not in service:
    pattern = r"(?m)^([ \t]*)mp\.start\(\);"
    def mark_player_active(match):
        indent = match.group(1)
        return f"{indent}mp.start();\n{indent}active = true;"
    service, replacements = re.subn(pattern, mark_player_active, service, count=1)
    if replacements != 1:
        raise SystemExit("Could not locate asynchronous MediaPlayer start callback.")

if "private void stopPlayback() {\n        active = false;" not in service:
    stop_method = service.find("private void stopPlayback() {")
    if stop_method < 0:
        raise SystemExit("Could not locate Adhan service stop method.")
    player_guard = service.find("if (player != null) {", stop_method)
    if player_guard < 0:
        raise SystemExit("Could not locate Adhan service player guard.")
    line_start = service.rfind("\n", 0, player_guard) + 1
    indent = service[line_start:player_guard]
    injected = (
        indent + "active = false;\n"
        + indent + "abandonPlaybackAudioFocus();\n"
        + indent + "MainActivity.dispatchAdhanPlaybackState(false);\n"
    )
    service = service[:player_guard] + injected + service[player_guard:]

if "public static boolean isPlaying()" not in service or "requestPlaybackAudioFocus();" not in service or "active = true;" not in service:
    raise SystemExit("Native playback interruption patch did not apply completely.")
service_path.write_text(service, encoding="utf-8")
print("Applied Android Adhan audio-focus interruption, app-level volume-key stop, and JS/native stop bridge.")
