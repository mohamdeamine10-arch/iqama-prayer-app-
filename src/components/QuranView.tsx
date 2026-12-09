import React, { useState, useEffect, useRef } from 'react';
import { Search, BookOpen, Play, Pause, Bookmark, Volume2, ArrowRight, Type, Check, Mic } from 'lucide-react';
import { QuranOfflineDownload, QuranVoiceLocator, normalizeQuranArabic } from './QuranEnhancements';
import { WarshSvgMushaf } from './WarshSvgMushaf';
import type { QuranWordMatch } from './QuranEnhancements';
import { SURAH_LIST, PRELOADED_SURAHS } from '../data/quranData';
import { SurahSummary, Ayah } from '../types';

const QURAN_READER_THEMES = [
  { id: 'white', name: 'أبيض', background: '#FFFFFF', foreground: '#202020', border: '#D8D8D8', accent: '#8A6515' },
  { id: 'cream', name: 'أصفر فاتح', background: '#FFF4CC', foreground: '#302817', border: '#E8D9A5', accent: '#8A6515' },
  { id: 'black', name: 'أسود', background: '#171717', foreground: '#F4F1E8', border: '#454545', accent: '#E5C358' },
  { id: 'sage', name: 'أخضر هادئ', background: '#E8F0E8', foreground: '#243328', border: '#C8D5C8', accent: '#496B4D' },
] as const;

let warshMushafFontPromise: Promise<void> | null = null;
const ensureWarshMushafFont = async (): Promise<void> => {
  if (document.fonts.check('18px IqamaWarsh')) return;
  if (!warshMushafFontPromise) {
    warshMushafFontPromise = (async () => {
      const response = await fetch('https://api.quranpedia.net/v1/mushafs/4');
      if (!response.ok) throw new Error('تعذر تحميل بيانات خط مصحف ورش');
      const metadata = await response.json();
      if (!metadata?.font_file) throw new Error('مصدر خط ورش غير متوفر');
      const font = new FontFace('IqamaWarsh', 'url(' + metadata.font_file + ')', { display: 'swap' });
      await font.load();
      document.fonts.add(font);
    })().catch(error => { warshMushafFontPromise = null; throw error; });
  }
  await warshMushafFontPromise;
};

export const QuranView: React.FC<{ mushaf?: 'hafs' | 'warsh' }> = ({ mushaf = 'hafs' }) => {
  const [search, setSearch] = useState('');
  const [selectedSurah, setSelectedSurah] = useState<SurahSummary | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [followingSurahs, setFollowingSurahs] = useState<Array<{ surah: SurahSummary; ayahs: Ayah[] }>>([]);
  const nextSurahLoadingRef = useRef(false);
  const [isLoadingAyahs, setIsLoadingAyahs] = useState(false);
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('iqama_quran_font_size'));
      return Number.isFinite(saved) && saved >= 18 && saved <= 34 ? saved : 22;
    } catch { return 22; }
  });
  const [readerThemeId, setReaderThemeId] = useState<string>(() => {
    try { return localStorage.getItem('iqama_quran_reader_theme') || 'black'; } catch { return 'black'; }
  });
  const readerTheme = QURAN_READER_THEMES.find(theme => theme.id === readerThemeId) || QURAN_READER_THEMES[2];
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('iqama_quran_font_size', String(fontSize)); } catch {}
  }, [fontSize]);

  useEffect(() => {
    try { localStorage.setItem('iqama_quran_reader_theme', readerTheme.id); } catch {}
  }, [readerTheme.id]);
  const [showReaderControls, setShowReaderControls] = useState(false);
  const [currentMushafPage, setCurrentMushafPage] = useState<number | null>(null);
  const [showWarshPageView, setShowWarshPageView] = useState(false);
  const [voiceMatches, setVoiceMatches] = useState<QuranWordMatch[]>([]);
  const readerScrollRef = useRef<HTMLDivElement | null>(null);
  const pendingResumeAyah = useRef<number | null>(null);
  const [lastReadPosition, setLastReadPosition] = useState<{ surahNumber: number; ayahNumber: number } | null>(() => {
    try { const raw = localStorage.getItem('iqama_quran_last_position'); return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const [savedStopPosition, setSavedStopPosition] = useState<{ surahNumber: number; ayahNumber: number } | null>(() => {
    try { const raw = localStorage.getItem('iqama_quran_saved_stop'); return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const saveReadingPosition = (surahNumber: number, ayahNumber: number) => {
    const position = { surahNumber, ayahNumber };
    setLastReadPosition(position);
    try { localStorage.setItem('iqama_quran_last_position', JSON.stringify(position)); } catch {}
  };
  const saveStopPosition = (surahNumber: number, ayahNumber: number) => {
    const position = { surahNumber, ayahNumber };
    setSavedStopPosition(position);
    try { localStorage.setItem('iqama_quran_saved_stop', JSON.stringify(position)); } catch {}
  };
  const hideReaderControls = () => setShowReaderControls(false);
  const [savedScrollTop, setSavedScrollTop] = useState<number>(() => {
    try { return Number(localStorage.getItem('iqama_quran_scroll_top') || 0); } catch { return 0; }
  });

  const leaveFullscreen = () => {
    setIsFullscreen(false);
    setShowReaderControls(true);
    try { (window as any).AndroidNative?.setReaderMode?.(false); } catch {}
    try {
      if (document.fullscreenElement) {
        const exitResult = document.exitFullscreen();
        void exitResult?.catch?.(() => {});
      }
    } catch {}
  };

  useEffect(() => {
    const handleBack = (event: Event) => {
      if (isFullscreen) {
        event.preventDefault();
        setShowReaderControls(true);
      } else if (selectedSurah) {
        event.preventDefault();
        stopAudio();
        setSelectedSurah(null);
      }
    };
    window.addEventListener('iqama:back', handleBack);
    return () => window.removeEventListener('iqama:back', handleBack);
  }, [isFullscreen, selectedSurah]);

  useEffect(() => {
    if (!selectedSurah) return;
    const saveVisibleVerse = () => {
      const nodes = Array.from(document.querySelectorAll('[data-ayah-number]')) as HTMLElement[];
      const visible = nodes.find(node => {
        const rect = node.getBoundingClientRect();
        return rect.bottom > 8 && rect.top < window.innerHeight;
      });
      if (visible) {
        saveReadingPosition(selectedSurah.number, Number(visible.dataset.ayahNumber));
        const page = Number(visible.dataset.page);
        if (Number.isInteger(page) && page >= 1 && page <= 604) setCurrentMushafPage(page);
      }
    };
    window.addEventListener('scroll', saveVisibleVerse, { passive: true });
    return () => window.removeEventListener('scroll', saveVisibleVerse);
  }, [selectedSurah]);

  useEffect(() => {
    if (!selectedSurah || !ayahs.length || pendingResumeAyah.current == null) return;
    const target = pendingResumeAyah.current;
    pendingResumeAyah.current = null;
    requestAnimationFrame(() => {
      const node = readerScrollRef.current?.querySelector(`[data-ayah-number="${target}"]`) as HTMLElement | null;
      node?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
  }, [selectedSurah, ayahs]);

  useEffect(() => {
    if (selectedSurah && isFullscreen && readerScrollRef.current) {
      readerScrollRef.current.scrollTop = savedScrollTop;
    }
  }, [selectedSurah, isFullscreen]);
  const [bookmarkedSurahNumber, setBookmarkedSurahNumber] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('iqama_quran_bookmark');
      return saved ? parseInt(saved, 10) : null;
    } catch {
      return null;
    }
  });

  // Audio state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentAyahPlaying, setCurrentAyahPlaying] = useState<number | null>(null);
  const [actionAyah, setActionAyah] = useState<Ayah | null>(null);
  const [tafsirText, setTafsirText] = useState<string | null>(null);
  const [selectedReciter, setSelectedReciter] = useState(() => { if (mushaf === 'warsh') return 'ياسين الجزائري'; try { return localStorage.getItem('iqama_quran_reciter') || 'مشاري العفاسي'; } catch { return 'مشاري العفاسي'; } });
  const [audioPosition, setAudioPosition] = useState<{ surahNumber: number; ayahNumber: number | null; currentTime: number; reciter: string } | null>(() => { try { const raw = localStorage.getItem('iqama_quran_audio_position'); return raw ? JSON.parse(raw) : null; } catch { return null; } });
  const audioTimingsRef = useRef<Array<{ ayah: number; start_time: number; end_time: number }>>([]);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verseAudioEnd = useRef<number | null>(null);
  const reciterOptions = mushaf === 'warsh' ? ['ياسين الجزائري'] : ['مشاري العفاسي','الدوسري','سعد الغامدي','سعود الشريم','عبدالرحمن السديس','المنشاوي – تلاوة عادية'];
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Filter surahs
  const filteredSurahs = SURAH_LIST.filter(
    (s) =>
      s.nameAr.includes(search) ||
      s.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      s.number.toString().includes(search)
  );

  // Load Ayahs when Surah is opened
  const openSurah = async (surah: SurahSummary) => {
    setFollowingSurahs([]);
    nextSurahLoadingRef.current = false;
    setAyahs([]);
    setCurrentMushafPage(null);
    setVoiceMatches([]);
    setSelectedSurah(surah);
    setIsLoadingAyahs(true);
    stopAudio();

    if (mushaf === 'warsh') {
      try {
        await ensureWarshMushafFont();
        const response = await fetch(`https://api.quranpedia.net/v1/mushafs/4/${surah.number}`);
        if (!response.ok) throw new Error('warsh-mushaf-unavailable');
        const payload = await response.json();
        const rows = Array.isArray(payload) ? payload : (Array.isArray(payload?.ayahs) ? payload.ayahs : []);
        if (!rows.length || rows.some((item: any) => !item?.text || !Number.isFinite(Number(item.number)))) throw new Error('warsh-mushaf-incomplete');
        const mapped: Ayah[] = rows.map((item: any) => ({
          number: Number(item.id ?? item.number),
          numberInSurah: Number(item.number),
          textAr: String(item.text),
          page: Number(item.page_number) || undefined,
        }));
        setSelectedSurah({ ...surah, numberOfAyahs: mapped.length });
        setAyahs(mapped);
        setCurrentMushafPage(mapped[0]?.page ?? null);
        setIsLoadingAyahs(false);
        return;
      } catch {
        setAyahs([]);
        setIsLoadingAyahs(false);
        window.alert('تعذر تحميل نص مصحف ورش الموثق حالياً. تحقق من الإنترنت ثم أعد المحاولة.');
        return;
      }
    }

    // Check preloaded first
    const preloaded = PRELOADED_SURAHS[surah.number];
    if (preloaded && preloaded.length === surah.numberOfAyahs) {
      const preloadedWithPage = preloaded.map((ayah) => ({
        ...ayah,
        page: surah.number === 1 ? 1 : surah.number === 67 ? (ayah.numberInSurah <= 12 ? 562 : ayah.numberInSurah <= 26 ? 563 : 564) : (surah.number >= 112 ? 604 : undefined),
      }));
      setAyahs(preloadedWithPage);
      setCurrentMushafPage(preloadedWithPage[0]?.page ?? null);
      setIsLoadingAyahs(false);
      return;
    }

    // Try fetching from AlQuran Cloud API
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${surah.number}/quran-uthmani`);
      if (res.ok) {
        const data = await res.json();
        if (data.data && Array.isArray(data.data.ayahs) && data.data.ayahs.length === surah.numberOfAyahs) {
          const mapped: Ayah[] = data.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; juz?: number; hizbQuarter?: number; page?: number }) => ({
            number: a.number,
            numberInSurah: a.numberInSurah,
            textAr: a.text,
            juz: a.juz,
            hizbQuarter: a.hizbQuarter,
            page: a.page,
          }));
          setAyahs(mapped);
          setCurrentMushafPage(mapped[0]?.page ?? null);
          setIsLoadingAyahs(false);
          return;
        }
      }
    } catch {
      // ignore
    }

    // Never display fabricated or partial Quran text when the complete surah is unavailable.
    setAyahs([]);
    setIsLoadingAyahs(false);
    window.alert('تعذر تحميل السورة كاملة من مصدر المصحف. تحقق من الإنترنت ثم أعد المحاولة. لم يتم عرض نص جزئي حفاظاً على دقة القرآن الكريم.');
  };

  // Append the next complete Surah below the current one as the reader reaches the end.
  const loadFollowingSurah = async () => {
    if (!selectedSurah || nextSurahLoadingRef.current) return;
    const lastLoadedNumber = followingSurahs.length
      ? followingSurahs[followingSurahs.length - 1].surah.number
      : selectedSurah.number;
    const nextSurah = SURAH_LIST.find(item => item.number === lastLoadedNumber + 1);
    if (!nextSurah) return;
    nextSurahLoadingRef.current = true;
    try {
      let mapped: Ayah[] = [];
      if (mushaf === 'warsh') {
        const response = await fetch(`https://api.quranpedia.net/v1/mushafs/4/${nextSurah.number}`);
        if (!response.ok) throw new Error('warsh-next-surah');
        const payload = await response.json();
        const rows = Array.isArray(payload) ? payload : (Array.isArray(payload?.ayahs) ? payload.ayahs : []);
        if (!rows.length || rows.some((item: any) => !item?.text || !Number.isFinite(Number(item.number)))) throw new Error('warsh-next-incomplete');
        mapped = rows.map((item: any) => ({ number: Number(item.id ?? item.number), numberInSurah: Number(item.number), textAr: String(item.text), page: Number(item.page_number) || undefined }));
      } else {
      const preloaded = PRELOADED_SURAHS[nextSurah.number];
      if (preloaded && preloaded.length === nextSurah.numberOfAyahs) {
        mapped = preloaded.map(ayah => ({ ...ayah }));
      } else {
        const response = await fetch(`https://api.alquran.cloud/v1/surah/${nextSurah.number}/quran-uthmani`);
        if (!response.ok) throw new Error('surah-load');
        const data = await response.json();
        if (!Array.isArray(data?.data?.ayahs) || data.data.ayahs.length !== nextSurah.numberOfAyahs) throw new Error('incomplete-surah');
        mapped = data.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; juz?: number; hizbQuarter?: number; page?: number }) => ({
          number: a.number, numberInSurah: a.numberInSurah, textAr: a.text,
          juz: a.juz, hizbQuarter: a.hizbQuarter, page: a.page,
        }));
      }
      }
      const displayedSurah = mushaf === 'warsh' ? { ...nextSurah, numberOfAyahs: mapped.length } : nextSurah;
      setFollowingSurahs(previous => previous.some(item => item.surah.number === nextSurah.number)
        ? previous : [...previous, { surah: displayedSurah, ayahs: mapped }]);
    } catch {
      // Keep the current Surah intact; retry when the reader reaches the end again.
    } finally {
      nextSurahLoadingRef.current = false;
    }
  };

  useEffect(() => {
    if (!selectedSurah) return;
    const handleReaderScroll = () => {
      const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 700;
      if (nearBottom) void loadFollowingSurah();
    };
    window.addEventListener('scroll', handleReaderScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleReaderScroll);
  }, [selectedSurah, followingSurahs]);

  const resumeLastRead = () => {
    if (!lastReadPosition) return;
    const surah = SURAH_LIST.find(item => item.number === lastReadPosition.surahNumber);
    if (!surah) return;
    pendingResumeAyah.current = lastReadPosition.ayahNumber;
    openSurah(surah);
  };
  const resumeSavedStop = () => {
    if (!savedStopPosition) return;
    const surah = SURAH_LIST.find(item => item.number === savedStopPosition.surahNumber);
    if (!surah) return;
    pendingResumeAyah.current = savedStopPosition.ayahNumber;
    if (selectedSurah?.number === surah.number && ayahs.length) {
      const node = readerScrollRef.current?.querySelector(`[data-ayah-number="${savedStopPosition.ayahNumber}"]`) as HTMLElement | null;
      node?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else openSurah(surah);
  };

  const saveCurrentVisibleAyah = () => {
    if (!selectedSurah || !readerScrollRef.current) return;
    const container = readerScrollRef.current.getBoundingClientRect();
    const nodes = Array.from(readerScrollRef.current.querySelectorAll('[data-ayah-number]')) as HTMLElement[];
    const visible = nodes.find(node => {
      const rect = node.getBoundingClientRect();
      return rect.bottom > container.top + 8 && rect.top < container.bottom;
    }) || nodes[0];
    if (visible) saveStopPosition(selectedSurah.number, Number(visible.dataset.ayahNumber));
  };

  const handleBookmark = (surahNumber: number) => {
    setBookmarkedSurahNumber(surahNumber);
    try {
      localStorage.setItem('iqama_quran_bookmark', surahNumber.toString());
    } catch {
      // ignore
    }
  };

  const persistAudioPosition = (currentTime?: number) => {
    if (!selectedSurah || !audioRef.current || !Number.isFinite(audioRef.current.currentTime)) return;
    const seconds = currentTime ?? audioRef.current.currentTime;
    if (seconds <= 0) return;
    const timing = audioTimingsRef.current.find(item => seconds * 1000 >= Number(item.start_time) && seconds * 1000 < Number(item.end_time));
    const position = { surahNumber: selectedSurah.number, ayahNumber: timing?.ayah ?? currentAyahPlaying, currentTime: seconds, reciter: selectedReciter };
    setAudioPosition(position);
    try { localStorage.setItem('iqama_quran_audio_position', JSON.stringify(position)); } catch {}
  };

  const stopAudio = () => {
    persistAudioPosition();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayingAudio(false);
    setCurrentAyahPlaying(null);
    verseAudioEnd.current = null;
  };

  const openTafsir = async (ayah: Ayah) => {
    setActionAyah(ayah);
    setTafsirText('جاري تحميل التفسير...');
    try {
      if (mushaf === 'warsh') {
        const response = await fetch(`https://api.quranpedia.net/v1/ayah/${selectedSurah?.number}/${ayah.numberInSurah}/book/2012`);
        const data = await response.json();
        const parts = Array.isArray(data?.content) ? data.content.map((part: any) => part.text).filter(Boolean) : [];
        setTafsirText(parts.join('\n\n') || 'التفسير غير متوفر حالياً.');
      } else {
        const response = await fetch(`https://api.alquran.cloud/v1/ayah/${ayah.number}/ar.muyassar`);
        const data = await response.json();
        setTafsirText(data?.data?.text || 'التفسير غير متوفر حالياً.');
      }
    } catch { setTafsirText('تعذر تحميل التفسير. تحقق من اتصال الإنترنت.'); }
  };

  const playSelectedAyah = async (ayah: Ayah) => {
    if (!selectedSurah) return;
    try {
      if (mushaf === 'warsh') {
        const recitersResponse = await fetch('https://api.mp3quran.net/v4/reciters?q=%D9%8A%D8%A7%D8%B3%D9%8A%D9%86');
        if (!recitersResponse.ok) throw new Error('warsh-reciter-search');
        const recitersPayload = await recitersResponse.json();
        const reciter = (Array.isArray(recitersPayload?.data) ? recitersPayload.data : []).find((item: any) => /ياسين|yassin|yassen/i.test(String(item.name || '') + ' ' + String(item.name_latin || '')));
        if (!reciter?.code) { window.alert('لم يعثر مصدر التوقيت على تسجيل ياسين الجزائري. يمكنك الاستماع إلى السورة كاملة من زر التشغيل العلوي.'); return; }
        const recitationsResponse = await fetch('https://api.mp3quran.net/v4/recitations?reciter=' + encodeURIComponent(reciter.code));
        if (!recitationsResponse.ok) throw new Error('warsh-recitation-list');
        const recitationsPayload = await recitationsResponse.json();
        const recitation = (Array.isArray(recitationsPayload?.data) ? recitationsPayload.data : []).find((item: any) => item.has_ayah_timings === true && (Array.isArray(item.riwayahs) ? item.riwayahs : []).some((rawi: any) => /warsh/i.test(String(rawi.code || '') + ' ' + String(rawi.name || ''))));
        if (!recitation?.code) { window.alert('تسجيل ياسين الجزائري برواية ورش متوفر للاستماع الكامل، لكن مصدر التوقيت لا يوفر توقيت الآيات له حالياً.'); return; }
        const base = 'https://api.mp3quran.net/v4/recitations/' + encodeURIComponent(recitation.code) + '/surahs/' + selectedSurah.number;
        const results = await Promise.all([fetch(base), fetch(base + '/ayah-timings')]);
        if (!results[0].ok || !results[1].ok) throw new Error('warsh-ayah-timings');
        const surahPayload = await results[0].json();
        const timingPayload = await results[1].json();
        const audioUrl = surahPayload?.data?.files?.original?.url;
        const timings = timingPayload?.data?.ayahs;
        if (!audioUrl || !Array.isArray(timings)) throw new Error('warsh-timing-data');
        const timing = timings.find((item: any) => Number(Array.isArray(item) ? item[0] : item.ayah) === ayah.numberInSurah);
        if (!timing) { window.alert('توقيت هذه الآية غير متوفر في التسجيل. يمكنك الاستماع إلى السورة كاملة من زر التشغيل العلوي.'); return; }
        const startMs = Number(Array.isArray(timing) ? timing[1] : timing.start_ms);
        const endMs = Number(Array.isArray(timing) ? timing[2] : timing.end_ms);
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) throw new Error('invalid-warsh-ayah-timing');
        audioTimingsRef.current = timings.map((item: any) => ({ ayah: Number(Array.isArray(item) ? item[0] : item.ayah), start_time: Number(Array.isArray(item) ? item[1] : item.start_ms), end_time: Number(Array.isArray(item) ? item[2] : item.end_ms) }));
        if (!audioRef.current) audioRef.current = new Audio(audioUrl); else audioRef.current.src = audioUrl;
        const player = audioRef.current;
        player.onloadedmetadata = () => { if (audioRef.current !== player) return; player.currentTime = startMs / 1000; verseAudioEnd.current = endMs / 1000; player.play().then(() => setIsPlayingAudio(true)).catch(() => setIsPlayingAudio(false)); };
        player.ontimeupdate = () => { if (audioRef.current !== player) return; persistAudioPosition(); if (verseAudioEnd.current !== null && player.currentTime >= verseAudioEnd.current) stopAudio(); };
        setCurrentAyahPlaying(ayah.numberInSurah);
        const initialPosition = { surahNumber: selectedSurah.number, ayahNumber: ayah.numberInSurah, currentTime: startMs / 1000, reciter: 'ياسين الجزائري' };
        setAudioPosition(initialPosition);
        try { localStorage.setItem('iqama_quran_audio_position', JSON.stringify(initialPosition)); } catch {}
        return;
      }

      const response = await fetch('https://mp3quran.net/api/v3/ayat_timing/reads');
      if (!response.ok) throw new Error('reads');
      const reads = await response.json();
      const aliases = reciterAliases[selectedReciter] || [selectedReciter];
      const read = (Array.isArray(reads) ? reads : []).find((item: any) =>
        aliases.some(alias => String(item.name || '').includes(alias)) &&
        (selectedReciter !== 'المنشاوي تجويد' || /مجود|تجويد/i.test(String(item.rewaya || '') + ' ' + String(item.name || '')))
      );
      if (!read) { window.alert('لا تتوفر بيانات توقيت الآية لهذا القارئ حالياً. اختر قارئاً آخر.'); return; }
      const timingResponse = await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=${selectedSurah.number}&read=${read.id}`);
      if (!timingResponse.ok) throw new Error('timing');
      const timings = await timingResponse.json();
      const allTimings = (Array.isArray(timings) ? timings : []) as Array<{ ayah: number; start_time: number; end_time: number }>;
      audioTimingsRef.current = allTimings;
      const timing = allTimings.find((item) => Number(item.ayah) === ayah.numberInSurah);
      if (!timing) { window.alert('توقيت هذه الآية غير متوفر لهذا القارئ.'); return; }
      const folder = String(read.folder_url || '').replace(/^http:/, 'https:');
      const file = folder + String(selectedSurah.number).padStart(3, '0') + '.mp3';
      if (!audioRef.current) audioRef.current = new Audio(file); else audioRef.current.src = file;
      audioRef.current.onloadedmetadata = () => {
        if (!audioRef.current) return;
        audioRef.current.currentTime = Number(timing.start_time || 0) / 1000;
        verseAudioEnd.current = Number(timing.end_time || 0) / 1000;
        audioRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => setIsPlayingAudio(false));
      };
      audioRef.current.ontimeupdate = () => {
        if (!audioRef.current) return;
        persistAudioPosition();
        if (verseAudioEnd.current !== null && audioRef.current.currentTime >= verseAudioEnd.current) stopAudio();
      };
      setCurrentAyahPlaying(ayah.numberInSurah);
      const initialPosition = { surahNumber: selectedSurah.number, ayahNumber: ayah.numberInSurah, currentTime: Number(timing.start_time || 0) / 1000, reciter: selectedReciter };
      setAudioPosition(initialPosition);
      try { localStorage.setItem('iqama_quran_audio_position', JSON.stringify(initialPosition)); } catch {}
    } catch { window.alert('تعذر تحميل تلاوة الآية. تحقق من الإنترنت وحاول مجدداً.'); }
  };
  const reciterAliases: Record<string, string[]> = {
    'ياسين الجزائري': ['ياسين', 'ياسين الجزائري'],
    'مشاري العفاسي': ['مشاري العفاسي', 'العفاسي'],
    'الدوسري': ['الدوسري', 'ياسر الدوسري'],
    'سعد الغامدي': ['سعد الغامدي', 'الغامدي'],
    'سعود الشريم': ['سعود الشريم', 'الشريم'],
    'عبدالرحمن السديس': ['عبدالرحمن السديس', 'عبد الرحمن السديس', 'السديس'],
    'المنشاوي – تلاوة عادية': ['محمد صديق المنشاوي', 'المنشاوي']
  };
  const findSelectedRead = async (reciterName: string = selectedReciter) => {
    if (mushaf === 'warsh' && reciterName === 'ياسين الجزائري') return { folder_url: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/' };
    // Minshawi's ordinary full-surah recitation is listed in the general reciter catalog.
    if (reciterName === 'المنشاوي – تلاوة عادية') {
      const response = await fetch('https://mp3quran.net/api/v3/reciters?language=ar');
      if (!response.ok) throw new Error('تعذر تحميل قائمة القراء');
      const payload = await response.json();
      const reciters = Array.isArray(payload) ? payload : (payload.reciters || []);
      const reciter = reciters.find((item: any) =>
        String(item.name || '').includes('محمد صديق المنشاوي')
      );
      const moshaf = Array.isArray(reciter?.moshaf) ? reciter.moshaf : [];
      const ordinary = moshaf.find((item: any) =>
        Number(item.surah_total) === 114 &&
        /مرتل|murattal/i.test(String(item.name || '')) &&
        !/مجود|تجويد/i.test(String(item.name || ''))
      );
      return ordinary?.server ? { folder_url: ordinary.server } : null;
    }
    const response = await fetch('https://mp3quran.net/api/v3/ayat_timing/reads');
    if (!response.ok) throw new Error('تعذر تحميل قائمة القراء');
    const payload = await response.json();
    const reads = Array.isArray(payload) ? payload : (payload.reads || payload.data || []);
    const aliases = reciterAliases[selectedReciter] || [selectedReciter];
    return reads.find((item: any) =>
      aliases.some(alias => String(item.name || '').includes(alias)) &&
      item.folder_url
    );
  };

  const resumeAudioPosition = async () => {
    if (!audioPosition) return;
    const surah = SURAH_LIST.find(item => item.number === audioPosition.surahNumber);
    if (!surah) return;
    const resumeReciter = mushaf === 'warsh' ? 'ياسين الجزائري' : (audioPosition.reciter || selectedReciter);
    setSelectedReciter(resumeReciter);
    try { localStorage.setItem('iqama_quran_reciter', resumeReciter); } catch {}
    await openSurah(surah);
    try {
      const read = await findSelectedRead(resumeReciter);
      if (!read?.folder_url) throw new Error('reciter-unavailable');
      const folderBase = String(read.folder_url).replace(/^http:/, 'https:');
      const folder = folderBase.endsWith('/') ? folderBase : folderBase + '/';
      const streamUrl = folder + String(surah.number).padStart(3, '0') + '.mp3';
      const response = await fetch('https://mp3quran.net/api/v3/ayat_timing/reads');
      if (response.ok) {
        const payload = await response.json();
        const reads = Array.isArray(payload) ? payload : (payload.reads || payload.data || []);
        const aliases = reciterAliases[resumeReciter] || [resumeReciter];
        const timingRead = reads.find((item: any) => aliases.some(alias => String(item.name || '').includes(alias)) && item.id);
        if (timingRead) {
          const timingResponse = await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=${surah.number}&read=${timingRead.id}`);
          if (timingResponse.ok) { const data = await timingResponse.json(); audioTimingsRef.current = Array.isArray(data) ? data : []; }
        }
      }
      if (!audioRef.current) audioRef.current = new Audio(streamUrl);
      else { audioRef.current.pause(); audioRef.current.src = streamUrl; }
      audioRef.current.onended = () => { setIsPlayingAudio(false); setCurrentAyahPlaying(null); };
      audioRef.current.ontimeupdate = () => {
        if (!audioRef.current) return;
        const seconds = audioRef.current.currentTime;
        const timing = audioTimingsRef.current.find(item => seconds * 1000 >= Number(item.start_time) && seconds * 1000 < Number(item.end_time));
        if (timing) setCurrentAyahPlaying(Number(timing.ayah));
        persistAudioPosition(seconds);
      };
      audioRef.current.onloadedmetadata = async () => {
        if (!audioRef.current) return;
        audioRef.current.currentTime = Math.max(0, audioPosition.currentTime || 0);
        try { await audioRef.current.play(); setIsPlayingAudio(true); } catch { setIsPlayingAudio(false); }
      };
      audioRef.current.load();
      setCurrentAyahPlaying(audioPosition.ayahNumber);
    } catch {
      window.alert('تعذر استئناف التلاوة. بقي موضع الاستماع محفوظاً؛ تحقق من الاتصال ثم أعد المحاولة.');
    }
  };

  const toggleSurahAudio = async () => {
    if (!selectedSurah) return;
    if (isPlayingAudio) { stopAudio(); return; }
    try {
      const read = await findSelectedRead();
      if (!read?.folder_url) {
        window.alert(`لا تتوفر تلاوة كاملة موثوقة للقارئ ${selectedReciter} حالياً.`);
        return;
      }
      const folderBase = String(read.folder_url).replace(/^http:/, 'https:');
      const folder = folderBase.endsWith('/') ? folderBase : folderBase + '/';
      const pad3 = (n: number) => String(n).padStart(3, '0');
      const streamUrl = folder + pad3(selectedSurah.number) + '.mp3';
      audioTimingsRef.current = [];
      const timingResponse = await fetch('https://mp3quran.net/api/v3/ayat_timing/reads');
      if (timingResponse.ok) {
        const payload = await timingResponse.json();
        const reads = Array.isArray(payload) ? payload : (payload.reads || payload.data || []);
        const aliases = reciterAliases[selectedReciter] || [selectedReciter];
        const timingRead = reads.find((item: any) => aliases.some(alias => String(item.name || '').includes(alias)) && item.id);
        if (timingRead) {
          const response = await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=${selectedSurah.number}&read=${timingRead.id}`);
          if (response.ok) { const data = await response.json(); audioTimingsRef.current = Array.isArray(data) ? data : []; }
        }
      }
      if (!audioRef.current) audioRef.current = new Audio(streamUrl);
      else { audioRef.current.pause(); audioRef.current.src = streamUrl; }
      audioRef.current.ontimeupdate = () => {
        if (!audioRef.current) return;
        const seconds = audioRef.current.currentTime;
        const timing = audioTimingsRef.current.find(item => seconds * 1000 >= Number(item.start_time) && seconds * 1000 < Number(item.end_time));
        if (timing) setCurrentAyahPlaying(Number(timing.ayah));
        persistAudioPosition(seconds);
      };
      const playSurahAndContinue = async (surah: SurahSummary): Promise<void> => {
        await openSurah(surah);
        if (!audioRef.current) return;
        audioRef.current.src = folder + pad3(surah.number) + '.mp3';
        audioRef.current.onended = () => {
          const nextSurah = SURAH_LIST.find((item) => item.number === surah.number + 1);
          if (!nextSurah) {
            setIsPlayingAudio(false);
            setCurrentAyahPlaying(null);
            return;
          }
          void playSurahAndContinue(nextSurah).catch(() => {
            setIsPlayingAudio(false);
            setCurrentAyahPlaying(null);
          });
        };
        await audioRef.current.play();
        setIsPlayingAudio(true);
      };
      audioRef.current.onended = () => {
        const nextSurah = SURAH_LIST.find((item) => item.number === selectedSurah.number + 1);
        if (!nextSurah) {
          setIsPlayingAudio(false);
          setCurrentAyahPlaying(null);
          return;
        }
        void playSurahAndContinue(nextSurah).catch(() => {
          setIsPlayingAudio(false);
          setCurrentAyahPlaying(null);
        });
      };
      await audioRef.current.play();
      setIsPlayingAudio(true);
    } catch {
      setIsPlayingAudio(false);
      window.alert(`تعذر تشغيل تلاوة القارئ ${selectedReciter}. تحقق من الاتصال أو اختر قارئاً آخر.`);
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  return (
    <div ref={readerScrollRef} style={isFullscreen && selectedSurah ? { backgroundColor: readerTheme.background, color: readerTheme.foreground } : undefined} className={isFullscreen && selectedSurah ? "fixed inset-0 z-[150] overflow-y-auto px-3 py-3" : "max-w-md mx-auto px-4 py-4 space-y-4 min-w-0"} onScroll={(e) => { if (isFullscreen) { const top = e.currentTarget.scrollTop; setSavedScrollTop(top); try { localStorage.setItem('iqama_quran_scroll_top', String(top)); } catch {} const box = e.currentTarget.getBoundingClientRect(); const visible = Array.from(e.currentTarget.querySelectorAll('[data-ayah-number]')) as HTMLElement[]; const current = visible.find(node => { const r = node.getBoundingClientRect(); return r.bottom > box.top + 8 && r.top < box.bottom; }); if (current && selectedSurah) {
          saveReadingPosition(selectedSurah.number, Number(current.dataset.ayahNumber));
          const page = Number(current.dataset.page);
          if (Number.isInteger(page) && page >= 1 && page <= 604) setCurrentMushafPage(page);
        } } if (e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 700) void loadFollowingSurah(); }} >
      {/* If Surah is opened: Reading View */}
      {selectedSurah ? (
        <div className={isFullscreen ? "space-y-2" : "space-y-4 animate-in fade-in duration-200"}>
          {isFullscreen && showReaderControls && (
            <div className="sticky top-0 z-20 flex items-center justify-between gap-2 p-2 rounded-xl bg-[#102A20]/95 border border-[#D4AF37]/40">
              <button onClick={leaveFullscreen} className="px-3 py-2 rounded-lg bg-[#D4AF37] text-[#07130F] text-xs font-bold">إنهاء ملء الشاشة</button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => (document.querySelector('[data-quran-voice-trigger]') as HTMLButtonElement | null)?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#143327] px-3 py-2 text-xs font-bold text-[#E5C358]" aria-label="بدء الاستماع لتحديد موضع التوقف" title="أين توقفت؟">
                  <Mic className="h-4 w-4" />
                </button>
                <span className="text-xs text-[#D9CCA7]">وضع القراءة الكاملة</span>
              </div>
              <button onClick={(event) => { event.stopPropagation(); hideReaderControls(); }} onTouchStart={(event) => event.stopPropagation()} className="p-2 rounded-lg text-[#D9CCA7]" aria-label="إظهار أدوات القراءة"><ArrowRight className="h-5 w-5" /></button>
            </div>
          )}
          {!isFullscreen && selectedSurah && (
            <button onClick={() => {
              setIsFullscreen(true);
              setShowReaderControls(false);
              try { (window as any).AndroidNative?.setReaderMode?.(true); } catch {}
              // Fullscreen and orientation locking are optional in Android WebView.
              try {
                const fullscreenResult = document.documentElement.requestFullscreen?.();
                void fullscreenResult?.catch?.(() => {});
              } catch {}
              try {
                const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> };
                if (typeof orientation?.lock === 'function') {
                  const lockResult = orientation.lock('any');
                  void lockResult?.catch?.(() => {});
                }
              } catch {}
            }} className="w-full py-2 rounded-xl border border-[#D4AF37]/50 text-[#E5C358] text-xs font-bold">⛶ قراءة بملء الشاشة</button>
          )}
          {/* Reader Top Bar */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0D221A] border border-[#1F4536]">
            <button
              onClick={() => {
                if (isFullscreen) leaveFullscreen();
                stopAudio();
                setSelectedSurah(null);
              }}
              className="flex items-center gap-1.5 text-xs text-[#D9CCA7] hover:text-white px-2 py-1 rounded-lg"
            >
              <ArrowRight className="w-4 h-4" />
              <span>فهرس السور</span>
            </button>

            <div className="text-center">
              <h3 className="text-sm font-bold text-[#FAF8F5]">
                سورة {selectedSurah.nameAr}
              </h3>
              <span className="text-[10px] text-[#D9CCA7]/60">
                {selectedSurah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · {selectedSurah.numberOfAyahs} آيات
              </span>
            </div>

            <div className="flex items-center gap-1">
              {savedStopPosition && <button onClick={resumeSavedStop} className="px-2 py-1 rounded-lg text-[10px] font-bold text-[#E5C358] border border-[#D4AF37]/60">استئناف التوقف</button>}
              <button
                onClick={saveCurrentVisibleAyah}
                className="px-2 py-1 rounded-lg text-[10px] font-bold text-[#D4AF37] border border-[#D4AF37]/40"
                title="حفظ موضع التوقف">حفظ التوقف هنا</button>
              <button
                onClick={() => handleBookmark(selectedSurah.number)}
                className={`p-2 rounded-lg transition-colors ${
                  bookmarkedSurahNumber === selectedSurah.number
                    ? 'text-[#D4AF37] bg-[#143327]'
                    : 'text-[#D9CCA7]/60 hover:text-white'
                }`}
                title="حفظ العلامة"
              >
                <Bookmark className="w-4 h-4" />
              </button>

              <button
                onClick={() => setFontSize((size) => size >= 34 ? 18 : size + 2)}
                className="inline-flex shrink-0 flex-nowrap items-center gap-1 whitespace-nowrap rounded-lg border border-[#D4AF37]/30 px-2 py-1 text-xs text-[#D9CCA7]"
                title="تكبير حجم خط المصحف"
                aria-label={`حجم الخط الحالي ${fontSize} بكسل، اضغط للتكبير`}
              >
                <Type className="w-4 h-4" />
                <span className="whitespace-nowrap tabular-nums">{fontSize}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#0D221A] p-2" aria-label="اختيار خلفية المصحف">
            <span className="text-xs font-bold text-[#D9CCA7]">خلفية المصحف:</span>
            {QURAN_READER_THEMES.map(theme => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setReaderThemeId(theme.id)}
                aria-pressed={readerTheme.id === theme.id}
                aria-label={`خلفية ${theme.name}`}
                title={theme.name}
                className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-transform ${readerTheme.id === theme.id ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40 scale-105' : 'border-[#496052]'}`}
                style={{ backgroundColor: theme.background }}
              >
                {readerTheme.id === theme.id && <Check className="h-4 w-4 text-[#D4AF37] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />}
              </button>
            ))}
          </div>

          {/* Audio Player Strip */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-[#143327] to-[#0E261D] border border-[#204939] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#D4AF37]" />
              <div>
                <span className="text-xs font-bold text-[#FAF8F5] block">
                  تلاوة الشيخ {mushaf === 'warsh' ? 'ياسين الجزائري · ورش عن نافع' : selectedReciter}
                </span>
                <span className="text-[10px] text-[#D9CCA7]/60">
                  {isPlayingAudio ? 'جاري الاستماع الآن...' : 'انقر للاستماع إلى السورة كاملة'}
                </span>
              </div>
            </div>

            <button
              onClick={toggleSurahAudio}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                isPlayingAudio
                  ? 'bg-[#D4AF37] text-[#07130F] shadow-lg shadow-[#D4AF37]/40'
                  : 'bg-[#1C473A] text-[#E5C358] hover:bg-[#255C4B]'
              }`}
            >
              {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 mr-0.5" />}
            </button>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#0D221A] border border-[#1F4536] flex items-center gap-2">
            <label htmlFor="quran-reciter" className="text-xs text-[#D9CCA7] shrink-0">القارئ:</label>
            <select id="quran-reciter" value={mushaf === 'warsh' ? 'ياسين الجزائري' : selectedReciter} disabled={mushaf === 'warsh'} onChange={event => { persistAudioPosition(); setSelectedReciter(event.target.value); try { localStorage.setItem('iqama_quran_reciter', event.target.value); } catch {} stopAudio(); }} className="flex-1 min-w-0 bg-[#081812] border border-[#D4AF37]/40 rounded-lg px-2 py-2 text-xs text-[#FAF8F5]">
              {reciterOptions.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>

          {mushaf === 'hafs' && <QuranVoiceLocator
              onMatches={setVoiceMatches}
              onSelectMatch={(match) => {
                setVoiceMatches([match]);
                const targetSurah = SURAH_LIST.find((item) => item.number === match.surahNumber);
                if (targetSurah && targetSurah.number !== selectedSurah.number) {
                  pendingResumeAyah.current = match.ayahNumber;
                  void openSurah(targetSurah).then(() => setVoiceMatches([match]));
                  return;
                }
                if (match.page) setCurrentMushafPage(match.page);
                const node = readerScrollRef.current?.querySelector(`[data-ayah-number="${match.ayahNumber}"]`) as HTMLElement | null;
                node?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }}
            />}
          {actionAyah && (
            <div className="fixed inset-0 z-[220] bg-black/70 flex items-end sm:items-center justify-center p-3" onClick={() => { setActionAyah(null); setTafsirText(null); }}>
              <div className="w-full max-w-md rounded-2xl bg-[#0D221A] border border-[#D4AF37]/50 p-4 space-y-3" onClick={event => event.stopPropagation()}>
                <div className="flex items-center justify-between"><strong className="text-sm text-[#E5C358]">الآية {actionAyah.numberInSurah} · سورة {selectedSurah.nameAr}</strong><button onClick={() => { setActionAyah(null); setTafsirText(null); }} className="text-[#D9CCA7]">✕</button></div>
                <div className="grid grid-cols-1 gap-2">
                  <button onClick={() => openTafsir(actionAyah)} className="p-3 rounded-xl bg-[#173D2F] text-right text-sm">التفسير</button>
                  <button onClick={() => { saveStopPosition(selectedSurah.number, actionAyah.numberInSurah); setActionAyah(null); }} className="p-3 rounded-xl bg-[#173D2F] text-right text-sm">حفظ التوقف عند هذه الآية</button>
                  <button onClick={() => { void playSelectedAyah(actionAyah); setActionAyah(null); }} className="p-3 rounded-xl bg-[#173D2F] text-right text-sm">سماع تلاوة هذه الآية</button>
                </div>
                {tafsirText && <div className="max-h-52 overflow-y-auto rounded-xl bg-[#081812] p-3 text-sm leading-8 text-[#FAF8F5]">{tafsirText}</div>}
              </div>
            </div>
          )}
          {mushaf === 'warsh' && (
            <div className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0D221A] p-2">
              <button type="button" onClick={() => setShowWarshPageView(false)} aria-pressed={!showWarshPageView} className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold ${!showWarshPageView ? 'bg-[#D4AF37] text-[#07130F]' : 'text-[#D9CCA7]'}`}>عرض النص</button>
              <button type="button" onClick={() => setShowWarshPageView(true)} aria-pressed={showWarshPageView} className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold ${showWarshPageView ? 'bg-[#D4AF37] text-[#07130F]' : 'text-[#D9CCA7]'}`}>صفحات المصحف الأصلية</button>
            </div>
          )}
          {mushaf === 'warsh' && showWarshPageView && (
            <WarshSvgMushaf
              initialPage={currentMushafPage ?? ayahs[0]?.page ?? 1}
              onAyahSelect={(surahNumber, ayahNumber, pageNumber) => {
                setCurrentMushafPage(pageNumber);
                saveReadingPosition(surahNumber, ayahNumber);
                if (surahNumber !== selectedSurah.number) {
                  const targetSurah = SURAH_LIST.find(item => item.number === surahNumber);
                  if (targetSurah) pendingResumeAyah.current = ayahNumber;
                  if (targetSurah) void openSurah(targetSurah);
                }
              }}
            />
          )}
          {/* Basmala Banner (except Surah At-Tawba) */}
          {!(mushaf === 'warsh' && showWarshPageView) && selectedSurah.number !== 9 && (
            <div className="text-center py-4 px-2">
              <div className="font-amiri text-2xl" style={{ color: readerTheme.accent }}>
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </div>
            </div>
          )}

          {!(mushaf === 'warsh' && showWarshPageView) && (
          {/* Verses Container */}
          <div
            className={isFullscreen ? "px-2 py-4 space-y-4" : "p-5 rounded-3xl border space-y-4"}
            style={{ backgroundColor: readerTheme.background, color: readerTheme.foreground, borderColor: readerTheme.border }}
          >
            {isLoadingAyahs ? (
              <div className="text-center py-12 text-xs text-[#D9CCA7]/60">
                جاري تحميل آيات السورة الكريمة...
              </div>
            ) : (
              <div
                className="font-amiri leading-[2.6] text-justify select-text"
                style={{ fontSize: `${fontSize}px`, fontFamily: mushaf === 'warsh' ? 'IqamaWarsh, serif' : undefined }}
              >
                {ayahs.map((ayah, index) => {
                  // If verse starts with basmala and it's not Fatiha, trim basmala for inline flow
                  let cleanText = ayah.textAr;
                  if (selectedSurah.number !== 1 && ayah.numberInSurah === 1 && cleanText.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')) {
                    cleanText = cleanText.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
                  }

                  const quarter = ayah.hizbQuarter;
                  const startsNewQuarter = quarter != null && (index === 0 || ayahs[index - 1]?.hizbQuarter !== quarter);
                  const quarterPosition = quarter == null ? 0 : ((quarter - 1) % 4) + 1;
                  const hizbNumber = quarter == null ? 0 : Math.ceil(quarter / 4);
                  const quarterLabel = quarterPosition === 1 ? 'بداية الحزب' : quarterPosition === 2 ? 'ربع الحزب' : quarterPosition === 3 ? 'نصف الحزب' : 'ثلاثة أرباع الحزب';
                  const renderedTextParts = cleanText.split(/(\s+)/);
                  let renderedWordIndex = 0;

                  return (
                    <React.Fragment key={ayah.number}>
                    {startsNewQuarter && (
                      <span className="inline-flex items-center mx-1 my-2 px-2 py-1 rounded-lg border border-[#D4AF37]/40 bg-[#143327] text-[#E5C358] text-[11px] font-sans font-bold align-middle">
                        الحزب {hizbNumber} · {quarterLabel}
                      </span>
                    )}
                    <span className="inline">
                      <span
                        data-ayah-number={ayah.numberInSurah}
                        data-page={ayah.page ?? ''}
                        className={savedStopPosition?.surahNumber === selectedSurah.number && savedStopPosition?.ayahNumber === ayah.numberInSurah ? 'rounded-md bg-[#D4AF37]/25 text-[#FFE7A0] px-1' : ''}
                        onTouchStart={() => { longPressTimer.current = setTimeout(() => setActionAyah(ayah), 2000); }}
                        onTouchEnd={() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }}
                        onTouchMove={() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }}
                        onContextMenu={event => { event.preventDefault(); setActionAyah(ayah); }}
                      >{renderedTextParts.map((part, partIndex) => {
                        if (/^\s+$/.test(part) || !normalizeQuranArabic(part)) return part;
                        const wordIndex = renderedWordIndex++;
                        const isVoiceMatch = voiceMatches.some((match) => match.surahNumber === selectedSurah.number && match.ayahNumber === ayah.numberInSurah && wordIndex >= match.startWord && wordIndex <= match.endWord);
                        return <span key={partIndex} className={isVoiceMatch ? 'rounded-sm bg-[#F5D76E] text-[#172015] ring-2 ring-[#D4AF37]/70' : undefined}>{part}</span>;
                      })} </span>
                      <span className="inline-flex items-center justify-center min-w-7 min-h-7 px-1 mx-1 rounded-full border text-xs font-sans font-bold tabular-nums align-middle"
                        style={{ borderColor: readerTheme.accent, color: readerTheme.accent }}>
                        {ayah.numberInSurah}
                      </span>
                      {savedStopPosition?.surahNumber === selectedSurah.number && savedStopPosition?.ayahNumber === ayah.numberInSurah && <span className="inline-flex items-center mx-0.5 text-[#D4AF37] text-sm font-bold" title="موضع التوقف المحفوظ" aria-label="موضع التوقف المحفوظ">🔖</span>}{' '}
                    </span>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
          )}
          {!(mushaf === 'warsh' && showWarshPageView) && followingSurahs.map(({ surah, ayahs: nextAyahs }) => (
            <section key={surah.number} className="mt-6 space-y-3 border-t border-[#D4AF37]/30 pt-5">
              <div className="rounded-2xl bg-[#0D221A] border border-[#D4AF37]/40 p-3 text-center">
                <h3 className="font-bold text-[#E5C358]">سورة {surah.nameAr}</h3>
                <p className="text-[10px] text-[#D9CCA7]/70">{surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · {surah.numberOfAyahs} آيات</p>
              </div>
              {surah.number !== 9 && (
                <div className="text-center py-3 font-amiri text-2xl text-[#E5C358]">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
              )}
              <div className="p-5 rounded-3xl bg-[#0D221A] border border-[#1F4536] text-[#FAF8F5]">
                <div className="font-amiri leading-[2.6] text-justify select-text" style={{ fontSize: `${fontSize}px`, fontFamily: mushaf === 'warsh' ? 'IqamaWarsh, serif' : undefined }}>
                  {nextAyahs.map(ayah => {
                    let text = ayah.textAr;
                    if (surah.number !== 1 && ayah.numberInSurah === 1 && text.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')) {
                      text = text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
                    }
                    return <React.Fragment key={ayah.number}>
                      <span data-ayah-number={ayah.numberInSurah} data-next-surah={surah.number}>{text} </span>
                      <span className="inline-flex items-center justify-center min-w-7 min-h-7 px-1 mx-1 rounded-full border text-xs font-sans align-middle" style={{ borderColor: readerTheme.accent, color: readerTheme.accent }}>{ayah.numberInSurah}</span>{' '}
                    </React.Fragment>;
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* SURAH LIST DIRECTORY */
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#FAF8F5]">فهرس سور القرآن الكريم</h3>
            <div className="flex items-center gap-2">
              <QuranOfflineDownload />
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#D9CCA7]/50 absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برقم أو اسم السورة..."
              className="w-full pr-10 pl-4 py-2 rounded-xl bg-[#081812] border border-[#1B4031] text-[#FAF8F5] text-sm placeholder-[#D9CCA7]/40 focus:outline-none focus:border-[#D4AF37]/60"
            />
          </div>

          {/* Continue reading from the last automatically saved ayah */}
          {audioPosition && (
            <button onClick={() => void resumeAudioPosition()} className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#173D2F] to-[#112A20] border border-[#D4AF37]/70 flex items-center justify-between text-right">
              <span><span className="block text-xs font-bold text-[#FAF8F5]">متابعة الاستماع</span><span className="block text-[11px] text-[#D9CCA7]/80">سورة {SURAH_LIST.find(s => s.number === audioPosition.surahNumber)?.nameAr} · الآية {audioPosition.ayahNumber ?? 'موضع محفوظ'} · {audioPosition.reciter}</span></span>
              <span className="text-xs font-bold text-[#D4AF37]">استئناف ▶</span>
            </button>
          )}
          {lastReadPosition && (
            <button onClick={resumeLastRead} className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#173D2F] to-[#112A20] border border-[#D4AF37]/50 flex items-center justify-between text-right">
              <span><span className="block text-xs font-bold text-[#FAF8F5]">استكمال القراءة</span><span className="block text-[11px] text-[#D9CCA7]/80">سورة {SURAH_LIST.find(s => s.number === lastReadPosition.surahNumber)?.nameAr} · الآية {lastReadPosition.ayahNumber}</span></span>
              <span className="text-xs font-bold text-[#D4AF37]">متابعة ←</span>
            </button>
          )}

          {/* Bookmark Quick Access */}
          {bookmarkedSurahNumber && (
            <div
              onClick={() => {
                const s = SURAH_LIST.find((item) => item.number === bookmarkedSurahNumber);
                if (s) openSurah(s);
              }}
              className="p-3 rounded-2xl bg-gradient-to-r from-[#173D2F] to-[#112A20] border border-[#D4AF37]/40 flex items-center justify-between cursor-pointer hover:border-[#D4AF37] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <Bookmark className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <span className="text-xs font-bold text-[#FAF8F5] block">
                    آخر موضع قراءة محفوظ
                  </span>
                  <span className="text-[11px] text-[#D9CCA7]/80">
                    سورة {SURAH_LIST.find((s) => s.number === bookmarkedSurahNumber)?.nameAr}
                  </span>
                </div>
              </div>
              <span className="text-xs text-[#D4AF37] font-semibold">متابعة ←</span>
            </div>
          )}

          {/* Surahs List */}
          <div className="divide-y divide-[#17382B]/40 rounded-2xl bg-[#0D221A] border border-[#1F4536] overflow-hidden">
            {filteredSurahs.map((surah) => {
              const isBookmarked = bookmarkedSurahNumber === surah.number;

              return (
                <div
                  key={surah.number}
                  onClick={() => openSurah(surah)}
                  className="flex items-center justify-between p-3.5 hover:bg-[#122A21] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {/* Surah Number Box */}
                    <div className="w-9 h-9 rounded-xl bg-[#071510] border border-[#183B2E] text-xs font-mono font-bold text-[#E5C358] flex items-center justify-center shrink-0 tabular-nums">
                      {surah.number}
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#FAF8F5]">
                          سورة {surah.nameAr}
                        </span>
                        {isBookmarked && (
                          <Bookmark className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]" />
                        )}
                      </div>

                      <div className="text-[11px] text-[#D9CCA7]/60 flex items-center gap-1.5 mt-0.5">
                        <span>{surah.englishTranslation}</span>
                        <span aria-hidden="true">·</span>
                        <span>{surah.numberOfAyahs} آية</span>
                        <span aria-hidden="true">·</span>
                        <span>{surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}</span>
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-serif text-[#D4AF37]">
                    قراءة ←
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
