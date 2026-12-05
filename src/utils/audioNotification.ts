import { AdhanSoundType } from '../types';
import { findMuezzinById, normalizeMuezzinId } from '../data/adhanMuezzins';

let audioCtx: AudioContext | null = null;
let currentPlayingAudio: HTMLAudioElement | null = null;
let activeOscillators: { stop: () => void }[] = [];
let audioStateListeners: ((isPlaying: boolean, sound: AdhanSoundType | null) => void)[] = [];
let currentlyPlayingSound: AdhanSoundType | null = null;
let playbackGeneration = 0;

function notifyAudioState(isPlaying: boolean, sound: AdhanSoundType | null) {
  currentlyPlayingSound = isPlaying ? sound : null;
  audioStateListeners.forEach((fn) => {
    try {
      fn(isPlaying, sound);
    } catch {
      // ignore
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('iqama:adhan-native-state', (event: Event) => {
    const playing = Boolean((event as CustomEvent).detail?.playing);
    notifyAudioState(playing, playing ? currentlyPlayingSound : null);
  });
}

export function subscribeAudioState(callback: (isPlaying: boolean, sound: AdhanSoundType | null) => void): () => void {
  audioStateListeners.push(callback);
  return () => {
    audioStateListeners = audioStateListeners.filter((fn) => fn !== callback);
  };
}

export function getCurrentlyPlayingSound(): AdhanSoundType | null {
  return currentlyPlayingSound;
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function stopNativeAdhanPlayback(): void {
  try {
    const native = (window as any).AndroidNative;
    if (typeof native?.stopAdhan === 'function') native.stopAdhan();
  } catch {
    // Native bridge is unavailable in browser preview.
  }
}

function startNativeAdhanPlayback(audioFile: string, volumePercent = 100): void {
  const native = (window as any).AndroidNative;
  if (typeof native?.setAdhanVolume === 'function') native.setAdhanVolume(Math.max(0, Math.min(100, volumePercent)));
  if (typeof native?.playAdhanAudio === 'function') native.playAdhanAudio(audioFile);
}

function requestWebAdhanAudioFocus(): boolean {
  try {
    const native = (window as any).AndroidNative;
    if (typeof native?.startAdhanAudio === 'function') {
      return native.startAdhanAudio() !== false;
    }
  } catch {
    // Browser preview has no Android audio-focus bridge.
  }
  return true;
}

export function stopAnyActiveAudio(): void {
  playbackGeneration += 1;
  // Stop native background playback as well as WebView audio so both paths stay in sync.
  stopNativeAdhanPlayback();
  if (currentPlayingAudio) {
    try {
      currentPlayingAudio.pause();
      currentPlayingAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentPlayingAudio = null;
  }

  activeOscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch {
      // ignore
    }
  });
  activeOscillators = [];
  notifyAudioState(false, null);
}

if (typeof window !== 'undefined') {
  window.addEventListener('iqama:stop-adhan', () => stopAnyActiveAudio());
}

/**
 * Procedural synthesizer for Islamic Adhan (Takbeer Maqam Bayati motif)
 * Clean, lightweight client-side acoustic fallback!
 */
export function playSynthesizedAdhan(): Promise<void> {
  stopAnyActiveAudio();
  const generation = playbackGeneration;
  if (!requestWebAdhanAudioFocus()) return Promise.resolve();
  const ctx = getAudioContext();
  notifyAudioState(true, 'chime');

  return new Promise((resolve) => {
    const melody: { freq: number; dur: number; pause: number }[] = [
      { freq: 293.66, dur: 0.6, pause: 0.1 }, // Al-
      { freq: 349.23, dur: 0.7, pause: 0.1 }, // lahu
      { freq: 392.0, dur: 1.2, pause: 0.3 },  // Akbar
      { freq: 349.23, dur: 0.5, pause: 0.1 }, // Al-
      { freq: 310.0, dur: 0.7, pause: 0.1 },  // lahu
      { freq: 293.66, dur: 1.5, pause: 0.4 }, // Akbar
    ];

    let currentTime = ctx.currentTime + 0.05;

    melody.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const oscHarmonic = ctx.createOscillator();
      const gainHarmonic = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, currentTime);

      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.setValueAtTime(note.freq * 2, currentTime);

      gain.gain.setValueAtTime(0, currentTime);
      gain.gain.linearRampToValueAtTime(0.28, currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, currentTime + note.dur);

      gainHarmonic.gain.setValueAtTime(0, currentTime);
      gainHarmonic.gain.linearRampToValueAtTime(0.08, currentTime + 0.08);
      gainHarmonic.gain.exponentialRampToValueAtTime(0.001, currentTime + note.dur);

      osc.connect(gain);
      oscHarmonic.connect(gainHarmonic);
      gain.connect(ctx.destination);
      gainHarmonic.connect(ctx.destination);

      osc.start(currentTime);
      oscHarmonic.start(currentTime);
      osc.stop(currentTime + note.dur);
      oscHarmonic.stop(currentTime + note.dur);

      activeOscillators.push({
        stop: () => {
          try {
            osc.stop();
            oscHarmonic.stop();
          } catch {
            // ignore
          }
        },
      });

      currentTime += note.dur + note.pause;
    });

    setTimeout(() => {
      if (generation === playbackGeneration) {
        stopNativeAdhanPlayback();
        notifyAudioState(false, null);
      }
      resolve();
    }, (currentTime - ctx.currentTime) * 1000);
  });
}

/**
 * Resonant peaceful meditation / Islamic prayer chime
 */
export function playChimeSound(): Promise<void> {
  stopAnyActiveAudio();
  const generation = playbackGeneration;
  if (!requestWebAdhanAudioFocus()) return Promise.resolve();
  const ctx = getAudioContext();
  notifyAudioState(true, 'chime');

  return new Promise((resolve) => {
    const tones = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    let t = ctx.currentTime + 0.05;

    tones.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 2.0);

      activeOscillators.push({
        stop: () => {
          try {
            osc.stop();
          } catch {
            // ignore
          }
        },
      });

      t += 0.22;
    });

    setTimeout(() => {
      if (generation === playbackGeneration) {
        stopNativeAdhanPlayback();
        notifyAudioState(false, null);
      }
      resolve();
    }, (t - ctx.currentTime + 1.8) * 1000);
  });
}

/**
 * Discrete alert beep
 */
export function playBeepSound(): Promise<void> {
  stopAnyActiveAudio();
  const generation = playbackGeneration;
  if (!requestWebAdhanAudioFocus()) return Promise.resolve();
  const ctx = getAudioContext();
  notifyAudioState(true, 'beep');

  return new Promise((resolve) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);

    setTimeout(() => {
      if (generation === playbackGeneration) {
        stopNativeAdhanPlayback();
        notifyAudioState(false, null);
      }
      resolve();
    }, 350);
  });
}

// Resolve authentic audio path directly from OFFICIAL_MUEZZIN_LIST (single source of truth)

export async function playAdhanByType(soundType: AdhanSoundType, customAudioUrl?: string | null, volumePercent = 100): Promise<void> {
  const normalizedVolume = Math.max(0, Math.min(100, Number(volumePercent) || 0)) / 100;
  stopAnyActiveAudio();

  if (soundType === 'silent') {
    return;
  }


  if (soundType === 'chime') {
    return playChimeSound();
  }

  if (soundType === 'beep') {
    return playBeepSound();
  }

  // Check if custom audio
  if ((soundType === 'custom' || soundType.startsWith('data:audio') || soundType.startsWith('blob:')) && (customAudioUrl || soundType)) {
    const src = customAudioUrl || soundType;
    try {
      if (!requestWebAdhanAudioFocus()) return;
      const audio = new Audio(src);
      audio.volume = normalizedVolume;
      currentPlayingAudio = audio;

      audio.onended = () => {
        if (currentPlayingAudio !== audio) return;
        currentPlayingAudio = null;
        stopNativeAdhanPlayback();
        notifyAudioState(false, null);
      };

      audio.onerror = () => {
        if (currentPlayingAudio !== audio) return;
        currentPlayingAudio = null;
        stopNativeAdhanPlayback();
        void playSynthesizedAdhan();
      };

      notifyAudioState(true, 'custom');
      await audio.play();
      return;
    } catch {
      return playSynthesizedAdhan();
    }
  }

  const normalizedId = normalizeMuezzinId(soundType);
  const muezzin = findMuezzinById(normalizedId);
  const localPath = muezzin?.audioPath || '/audio/makkah.mp3';

  if (localPath) {
    const native = (window as any).AndroidNative;
    if (typeof native?.playAdhanAudio === 'function') {
      try {
        currentPlayingAudio = null;
        notifyAudioState(true, normalizedId);
        startNativeAdhanPlayback(localPath, volumePercent);
        return;
      } catch {
        notifyAudioState(false, null);
      }
    }
    try {
      if (!requestWebAdhanAudioFocus()) return;
      const audio = new Audio(localPath);
      audio.volume = normalizedVolume;
      currentPlayingAudio = audio;

      audio.onended = () => {
        if (currentPlayingAudio !== audio) return;
        currentPlayingAudio = null;
        stopNativeAdhanPlayback();
        notifyAudioState(false, null);
      };

      audio.onerror = () => {
        if (currentPlayingAudio !== audio) return;
        currentPlayingAudio = null;
        stopNativeAdhanPlayback();
        void playSynthesizedAdhan();
      };

      notifyAudioState(true, normalizedId);
      await audio.play();
      return;
    } catch {
      return playSynthesizedAdhan();
    }
  }

  return playSynthesizedAdhan();
}

/**
 * Triggers mobile device haptic vibration if supported
 */
export function triggerHaptic(type: 'tap' | 'alarm' | 'qibla' | 'silent' = 'tap'): void {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'tap') {
        navigator.vibrate(15);
      } else if (type === 'qibla') {
        navigator.vibrate([40, 60, 40]);
      } else if (type === 'silent') {
        navigator.vibrate([100, 50, 100]);
      } else if (type === 'alarm') {
        navigator.vibrate([300, 150, 300, 150, 500]);
      }
    } catch {
      // ignore
    }
  }
}

/**
 * Browser Notification permission helper
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

export function showPrayerNotification(title: string, body: string): void {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'iqama-prayer',
        dir: 'rtl',
        lang: 'ar',
      });
    } catch {
      // In mobile Chrome or PWA, Service Worker notification can be triggered
    }
  }
}


/** Play the bundled iqama recording for preview or scheduled iqama playback. */
export async function playIqamaAudio(): Promise<void> {
  stopAnyActiveAudio();
  const audio = new Audio('/audio/iqama.mp3');
  audio.volume = 1;
  currentPlayingAudio = audio;
  audio.onended = () => {
    if (currentPlayingAudio === audio) currentPlayingAudio = null;
    notifyAudioState(false, null);
  };
  audio.onerror = () => {
    if (currentPlayingAudio === audio) currentPlayingAudio = null;
    notifyAudioState(false, null);
  };
  notifyAudioState(true, 'iqama');
  try {
    await audio.play();
  } catch (error) {
    currentPlayingAudio = null;
    notifyAudioState(false, null);
    throw error;
  }
}
