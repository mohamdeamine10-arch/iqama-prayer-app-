import React, { useEffect, useRef, useState } from 'react';
import { Download, Mic, MicOff, Square, X, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import type { Ayah } from '../types';

export interface QuranWordMatch {
  surahNumber: number;
  ayahNumber: number;
  startWord: number;
  endWord: number;
  spokenText: string;
}

const DB_NAME = 'iqama-quran-offline-v1';
const STORE_NAME = 'mushaf-pages';
const COORDINATES_STORE_NAME = 'mushaf-page-coordinates';
const PAGE_IMAGE_BASE = 'https://raw.githubusercontent.com/Miftah-Fentaw/Quran-Images/cca352724b9f29e326e077ce142172ddd9006368/png';
const COORDINATES_BASE = 'https://raw.githubusercontent.com/bodoorzahera/Quran-coordinate/ed24b7fbf60a052ac58e694d5728ab4c4d59f96d/src/qurancoor/data';
const COORDINATE_SOURCE_WIDTH = 900;
const COORDINATE_SOURCE_HEIGHT = 1437;
interface QuranWordBox { x: number; y: number; w: number; h: number; }
type QuranPageCoordinates = Record<string, { h?: QuranWordBox }>;

function hasUsablePageCoordinates(value: unknown): value is QuranPageCoordinates {
  if (!value || typeof value !== 'object') return false;
  return Object.values(value as Record<string, { h?: QuranWordBox }>).some((entry) => {
    const box = entry?.h;
    return !!box &&
      [box.x, box.y, box.w, box.h].every(Number.isFinite) &&
      box.x >= 0 && box.y >= 0 && box.w > 0 && box.h > 0 &&
      box.x + box.w <= COORDINATE_SOURCE_WIDTH + 2 &&
      box.y + box.h <= COORDINATE_SOURCE_HEIGHT + 2;
  });
}
let databasePromise: Promise<IDBDatabase> | null = null;

function openQuranPageDb(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;
  const pending = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('التخزين المحلي غير متاح في هذا المتصفح.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'page' });
      if (!db.objectStoreNames.contains(COORDINATES_STORE_NAME)) db.createObjectStore(COORDINATES_STORE_NAME, { keyPath: 'page' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); databasePromise = null; };
      resolve(db);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error || new Error('تعذر فتح التخزين المحلي.'));
    };
  });
  databasePromise = pending;
  return pending;
}

export async function getCachedMushafPage(page: number): Promise<Blob | null> {
  const db = await openQuranPageDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(page);
    request.onsuccess = () => resolve(request.result?.blob instanceof Blob ? request.result.blob : null);
    request.onerror = () => reject(request.error);
  });
}

async function getCachedMushafPageCoordinates(page: number): Promise<QuranPageCoordinates | null> {
  const db = await openQuranPageDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(COORDINATES_STORE_NAME, 'readonly').objectStore(COORDINATES_STORE_NAME).get(page);
    request.onsuccess = () => {
      const coords = request.result?.coords;
      resolve(coords && typeof coords === 'object' ? coords as QuranPageCoordinates : null);
    };
    request.onerror = () => reject(request.error);
  });
}

async function saveMushafPageCoordinates(page: number, coords: QuranPageCoordinates): Promise<void> {
  const db = await openQuranPageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(COORDINATES_STORE_NAME, 'readwrite');
    tx.objectStore(COORDINATES_STORE_NAME).put({ page, coords, savedAt: Date.now(), source: 'bodoorzahera/Quran-coordinate' });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('تعذر حفظ إحداثيات الصفحة.'));
    tx.onabort = () => reject(tx.error || new Error('تم إلغاء حفظ إحداثيات الصفحة.'));
  });
}

async function loadMushafPageCoordinates(page: number, signal?: AbortSignal): Promise<QuranPageCoordinates> {
  const cached = await getCachedMushafPageCoordinates(page);
  if (cached && Object.keys(cached).length) return cached;
  const response = await fetch(`${COORDINATES_BASE}/page-${String(page).padStart(3, '0')}.json`, {
    signal,
    cache: 'force-cache',
  });
  if (!response.ok) throw new Error(`تعذر تحميل إحداثيات الصفحة ${page} (HTTP ${response.status}).`);
  const payload = await response.json();
  if (payload?.page !== page || !hasUsablePageCoordinates(payload?.coords)) {
    throw new Error(`بيانات إحداثيات الصفحة ${page} غير مكتملة.`);
  }
  const coords = payload.coords as QuranPageCoordinates;
  try { await saveMushafPageCoordinates(page, coords); } catch {
    // Keep the live overlay usable even if the device's local storage quota is full.
  }
  return coords;
}

async function saveMushafPageBundle(page: number, blob: Blob, coords: QuranPageCoordinates): Promise<void> {
  const db = await openQuranPageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, COORDINATES_STORE_NAME], 'readwrite');
    tx.objectStore(STORE_NAME).put({ page, blob, savedAt: Date.now(), source: 'Miftah-Fentaw/Quran-Images' });
    tx.objectStore(COORDINATES_STORE_NAME).put({ page, coords, savedAt: Date.now(), source: 'bodoorzahera/Quran-coordinate' });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('تعذر حفظ صفحة المصحف وبيانات تحديد الكلمات.'));
    tx.onabort = () => reject(tx.error || new Error('تم إلغاء حفظ صفحة المصحف.'));
  });
}

async function listCachedMushafPages(): Promise<number[]> {
  const db = await openQuranPageDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAllKeys();
    request.onsuccess = () => resolve((request.result as number[]).filter((page) => Number.isInteger(page)).sort((a, b) => a - b));
    request.onerror = () => reject(request.error);
  });
}

async function deleteCachedMushafPages(): Promise<void> {
  const db = await openQuranPageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, COORDINATES_STORE_NAME], 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.objectStore(COORDINATES_STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('تعذر حذف الصفحات وبيانات تحديد الكلمات.'));
    tx.onabort = () => reject(tx.error || new Error('تم إلغاء حذف الصفحات.'));
  });
}

export function normalizeQuranArabic(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/ى/g, 'ي')
    .replace(/[،؛:,.!?؟۞۩ـ]/g, '')
    .replace(/[\u06DD\u0660-\u0669\u06F0-\u06F9]/g, '')
    .trim();
}

export const QuranOfflineDownload: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [startPage, setStartPage] = useState('1');
  const [endPage, setEndPage] = useState('604');
  const [savedPages, setSavedPages] = useState<number[]>([]);
  const [completed, setCompleted] = useState(0);
  const [total, setTotal] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const refreshSaved = async () => {
    try { setSavedPages(await listCachedMushafPages()); } catch { setSavedPages([]); }
  };

  useEffect(() => { void refreshSaved(); }, []);

  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const downloadRange = async () => {
    const first = Number(startPage);
    const last = Number(endPage);
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > 604 || first > last) {
      setError('أدخل نطاقاً صحيحاً من 1 إلى 604.');
      return;
    }
    setError('');
    setMessage('');
    const controller = new AbortController();
    abortRef.current = controller;
    setIsDownloading(true);
    setCompleted(0);
    setTotal(last - first + 1);
    let finished = 0;
    let nextPage = first;
    let failed: number[] = [];
    let savedCount = 0;

    const worker = async () => {
      while (!controller.signal.aborted) {
        const page = nextPage++;
        if (page > last) return;
        try {
          const [imageResponse, coordinatesResponse] = await Promise.all([
            fetch(`${PAGE_IMAGE_BASE}/${page}.png`, { signal: controller.signal, cache: 'no-store' }),
            fetch(`${COORDINATES_BASE}/page-${String(page).padStart(3, '0')}.json`, { signal: controller.signal, cache: 'force-cache' }),
          ]);
          if (!imageResponse.ok) throw new Error(`صورة الصفحة: HTTP ${imageResponse.status}`);
          if (!coordinatesResponse.ok) throw new Error(`إحداثيات الصفحة: HTTP ${coordinatesResponse.status}`);
          const [blob, coordinatePayload] = await Promise.all([imageResponse.blob(), coordinatesResponse.json()]);
          if (!blob.type.includes('image') || blob.size < 1000) throw new Error('ملف صورة غير صالح');
          if (coordinatePayload?.page !== page || !hasUsablePageCoordinates(coordinatePayload?.coords)) {
            throw new Error('بيانات إحداثيات الصفحة غير مكتملة');
          }
          await saveMushafPageBundle(page, blob, coordinatePayload.coords as QuranPageCoordinates);
          savedCount += 1;
        } catch (reason) {
          if (controller.signal.aborted) return;
          failed.push(page);
        } finally {
          finished += 1;
          setCompleted(finished);
        }
      }
    };

    try {
      await Promise.all([worker(), worker(), worker()]);
      await refreshSaved();
      if (controller.signal.aborted) {
        setMessage(`تم إيقاف التحميل. اكتمل حفظ ${savedCount} صفحة من هذا الطلب.`);
      } else if (failed.length) {
        setError(`تعذر تحميل الصفحات التالية: ${failed.slice(0, 20).join('، ')}${failed.length > 20 ? '…' : ''}. يمكنك إعادة المحاولة.`);
      } else {
        setMessage(`اكتمل تحميل ${finished} صفحة وحُفظت للاستخدام دون إنترنت.`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'حدث خطأ أثناء التحميل.');
    } finally {
      setIsDownloading(false);
      abortRef.current = null;
    }
  };

  const cancelDownload = () => abortRef.current?.abort();
  const firstSelectedPage = Number(startPage);
  const lastSelectedPage = Number(endPage);
  const validSelectedRange = Number.isInteger(firstSelectedPage) && Number.isInteger(lastSelectedPage) && firstSelectedPage >= 1 && lastSelectedPage <= 604 && firstSelectedPage <= lastSelectedPage;
  const estimatedRangeMb = validSelectedRange ? (((lastSelectedPage - firstSelectedPage + 1) * 54.8) / 604).toFixed(1) : '—';

  return (
    <>
      <button
        type="button"
        onClick={() => { setIsOpen(true); setError(''); setMessage(''); void refreshSaved(); }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#143327] px-3 py-2 text-xs font-bold text-[#E5C358]"
        aria-label="تحميل صفحات المصحف"
        title="تحميل صفحات المصحف للاستخدام دون إنترنت"
      >
        <Download className="h-4 w-4" />
        <span>تحميل المصحف</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[260] flex items-end justify-center bg-black/75 p-3 sm:items-center" onClick={() => !isDownloading && setIsOpen(false)}>
          <section className="w-full max-w-md space-y-4 rounded-2xl border border-[#D4AF37]/50 bg-[#0D221A] p-4 text-[#FAF8F5]" dir="rtl" onClick={(event) => event.stopPropagation()}>
            <header className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#E5C358]">تحميل صفحات المصحف</h3>
              <button type="button" onClick={() => !isDownloading && setIsOpen(false)} disabled={isDownloading} className="rounded-lg p-2 text-[#D9CCA7]" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </header>
            <p className="text-xs leading-6 text-[#D9CCA7]">حمّل المصحف كاملاً أو صفحات محددة. الصفحات المحمّلة تبقى على جهازك وتُفتح دون إنترنت. الحجم التقريبي للنطاق المحدد مع بيانات تحديد الكلمات: <strong>{estimatedRangeMb} MB</strong> (المصحف كاملاً نحو 55 MB).</p>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-[#D9CCA7]">من صفحة
                <input type="number" min="1" max="604" value={startPage} disabled={isDownloading} onChange={(event) => setStartPage(event.target.value)} className="w-full rounded-lg border border-[#315342] bg-[#081812] p-2 text-sm text-white" />
              </label>
              <label className="space-y-1 text-xs text-[#D9CCA7]">إلى صفحة
                <input type="number" min="1" max="604" value={endPage} disabled={isDownloading} onChange={(event) => setEndPage(event.target.value)} className="w-full rounded-lg border border-[#315342] bg-[#081812] p-2 text-sm text-white" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D9CCA7]">
              <span>المحفوظ: {savedPages.length} / 604 صفحة</span>
              <button type="button" disabled={isDownloading} onClick={() => { setStartPage('1'); setEndPage('604'); }} className="text-[#E5C358] underline">تحديد المصحف كاملاً</button>
            </div>
            {isDownloading && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs"><span>جاري التحميل…</span><span dir="ltr">{completed}/{total}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-[#07130F]"><div className="h-full rounded-full bg-[#D4AF37] transition-all" style={{ width: `${total ? (completed / total) * 100 : 0}%` }} /></div>
                <button type="button" onClick={cancelDownload} className="w-full rounded-xl border border-red-400/40 py-2 text-xs text-red-300">إيقاف التحميل</button>
              </div>
            )}
            {message && <p className="flex items-center gap-2 rounded-lg bg-[#143327] p-2 text-xs text-emerald-300"><CheckCircle2 className="h-4 w-4 shrink-0" />{message}</p>}
            {error && <p className="flex items-start gap-2 rounded-lg bg-red-950/40 p-2 text-xs leading-5 text-red-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={isDownloading} onClick={() => void downloadRange()} className="rounded-xl bg-[#D4AF37] px-3 py-3 text-xs font-bold text-[#07130F] disabled:opacity-50">بدء التحميل</button>
              <button type="button" disabled={isDownloading || savedPages.length === 0} onClick={async () => { if (window.confirm('هل تريد حذف جميع صفحات المصحف المحمّلة؟')) { await deleteCachedMushafPages(); await refreshSaved(); setMessage('تم حذف الصفحات المحمّلة من الجهاز.'); } }} className="rounded-xl border border-red-400/40 px-3 py-3 text-xs text-red-200 disabled:opacity-50">حذف المحمّل</button>
            </div>
            <p className="text-[10px] leading-5 text-[#D9CCA7]/60">الصور وبيانات تحديد الكلمات تُحمّل معاً لتعمل الميزة دون إنترنت. <a href="/licenses/quran-images-MIT.txt" target="_blank" rel="noreferrer" className="text-[#E5C358] underline">ترخيص الصور</a> · <a href="/licenses/quran-word-coordinates-MIT.txt" target="_blank" rel="noreferrer" className="text-[#E5C358] underline">ترخيص إحداثيات الكلمات</a></p>
          </section>
        </div>
      )}
    </>
  );
};

export const QuranMushafPageImage: React.FC<{
  page: number;
  matches?: QuranWordMatch[];
}> = ({ page, matches = [] }) => {
  const [src, setSrc] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [coordinates, setCoordinates] = useState<QuranPageCoordinates | null>(null);
  const [coordinateError, setCoordinateError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const controller = new AbortController();
    setLoadError(false);
    setCoordinateError(false);
    setCoordinates(null);
    setSrc('');
    void getCachedMushafPage(page).then((blob) => {
      if (!active) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } else {
        setSrc(`${PAGE_IMAGE_BASE}/${page}.png`);
      }
    }).catch(() => {
      if (active) setSrc(`${PAGE_IMAGE_BASE}/${page}.png`);
    });
    void loadMushafPageCoordinates(page, controller.signal).then((coords) => {
      if (active) setCoordinates(coords);
    }).catch((error) => {
      if (active && error?.name !== 'AbortError') setCoordinateError(true);
    });
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [page]);

  const highlightBoxes = matches.flatMap((match) => {
    const boxes: Array<{ key: string; box: QuranWordBox }> = [];
    for (let word = match.startWord; word <= match.endWord; word += 1) {
      const location = `${match.surahNumber}:${match.ayahNumber}:${word + 1}`;
      const box = coordinates?.[location]?.h;
      if (box && box.w > 0 && box.h > 0) boxes.push({ key: location, box });
    }
    return boxes;
  });

  return (
    <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#F7F0DF] p-2">
      {src && !loadError ? (
        <div className="relative mx-auto w-full max-w-[900px]">
          <img src={src} alt={`صفحة ${page} من مصحف المدينة`} onError={() => setLoadError(true)} className="block h-auto w-full" />
          <div className="pointer-events-none absolute inset-0" aria-label="موضع الكلمات المطابقة">
            {highlightBoxes.map(({ key, box }) => (
              <span
                key={key}
                className="absolute rounded-sm border-2 border-[#B88900] bg-[#F5D76E]/55 shadow-[0_0_8px_rgba(184,137,0,0.65)]"
                style={{
                  left: `${(box.x / COORDINATE_SOURCE_WIDTH) * 100}%`,
                  top: `${(box.y / COORDINATE_SOURCE_HEIGHT) * 100}%`,
                  width: `${(box.w / COORDINATE_SOURCE_WIDTH) * 100}%`,
                  height: `${(box.h / COORDINATE_SOURCE_HEIGHT) * 100}%`,
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center gap-2 text-center text-sm text-[#665A43]">
          <ImageIcon className="h-8 w-8" />
          <span>{loadError ? 'تعذر عرض صورة الصفحة. تحقق من الاتصال أو حمّل الصفحة أولاً.' : 'جاري تجهيز الصفحة…'}</span>
        </div>
      )}
      {matches.length > 0 && highlightBoxes.length === 0 && (
        <p className="pt-2 text-center text-xs text-[#8A4B08]">
          {coordinateError ? 'تعذر تحميل بيانات تحديد الكلمة. اتصل بالإنترنت مرة واحدة ثم أعد المحاولة.' : 'جاري تحديد موضع الكلمة على الصفحة…'}
        </p>
      )}
      {highlightBoxes.length > 0 && (
        <p className="pt-2 text-center text-xs font-bold text-[#665A43]">تم تلوين موضع الكلمة أو الكلمتين على الصفحة</p>
      )}
      <p className="pt-2 text-center text-xs text-[#665A43]">صفحة {page} · مصحف المدينة النبوية</p>
    </div>
  );
};

export const QuranOfflinePageBrowser: React.FC = () => {
  const [savedPages, setSavedPages] = useState<number[]>([]);
  const [selectedPage, setSelectedPage] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const openSavedPages = async () => {
    setIsOpen(true);
    setIsLoading(true);
    setError('');
    try {
      const pages = await listCachedMushafPages();
      setSavedPages(pages);
      setSelectedPage(pages[0] ?? null);
      if (!pages.length) setError('لا توجد صفحات محفوظة بعد. حمّل بعض الصفحات أولاً.');
    } catch {
      setError('تعذر قراءة الصفحات المحفوظة من ذاكرة الجهاز.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentIndex = selectedPage === null ? -1 : savedPages.indexOf(selectedPage);
  const previousPage = currentIndex > 0 ? savedPages[currentIndex - 1] : null;
  const nextPage = currentIndex >= 0 && currentIndex < savedPages.length - 1 ? savedPages[currentIndex + 1] : null;

  return (
    <>
      <button
        type="button"
        onClick={() => void openSavedPages()}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#143327] px-3 py-2 text-xs font-bold text-[#E5C358]"
        aria-label="عرض صفحات المصحف المحفوظة"
      >
        <ImageIcon className="h-4 w-4" />
        <span>الصفحات المحفوظة</span>
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-[265] flex items-end justify-center bg-black/80 p-2 sm:items-center" onClick={() => setIsOpen(false)}>
          <section className="max-h-[94vh] w-full max-w-3xl space-y-3 overflow-y-auto rounded-2xl border border-[#D4AF37]/50 bg-[#0D221A] p-3 text-[#FAF8F5]" dir="rtl" onClick={(event) => event.stopPropagation()}>
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#E5C358]">قراءة الصفحات المحفوظة دون إنترنت</h3>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-[#D9CCA7]" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </header>
            {isLoading ? (
              <p className="py-8 text-center text-sm text-[#D9CCA7]">جاري قراءة الصفحات المحفوظة…</p>
            ) : error ? (
              <p className="rounded-xl bg-[#081812] p-4 text-center text-sm text-[#D9CCA7]">{error}</p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="quran-offline-page" className="shrink-0 text-xs text-[#D9CCA7]">اختر الصفحة</label>
                  <select id="quran-offline-page" value={selectedPage ?? ''} onChange={(event) => setSelectedPage(Number(event.target.value))} className="min-w-0 flex-1 rounded-lg border border-[#315342] bg-[#081812] p-2 text-sm text-white">
                    {savedPages.map((page) => <option key={page} value={page}>صفحة {page}</option>)}
                  </select>
                  <span className="shrink-0 text-[10px] text-[#D9CCA7]">{savedPages.length} محفوظة</span>
                </div>
                {selectedPage !== null && <QuranMushafPageImage page={selectedPage} />}
                <div className="flex items-center justify-between gap-2">
                  <button type="button" disabled={previousPage === null} onClick={() => setSelectedPage(previousPage)} className="rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs text-[#E5C358] disabled:opacity-30">الصفحة السابقة</button>
                  <span className="text-xs text-[#D9CCA7]">{selectedPage === null ? '—' : 'صفحة ' + selectedPage}</span>
                  <button type="button" disabled={nextPage === null} onClick={() => setSelectedPage(nextPage)} className="rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs text-[#E5C358] disabled:opacity-30">الصفحة التالية</button>
                </div>
              </>
            )}
            <p className="text-center text-[10px] text-[#D9CCA7]/60">هذا العارض يفتح الصور المحفوظة محلياً. البحث الصوتي يحتاج توفر نص الصفحة وخدمة التعرف الصوتي.</p>
          </section>
        </div>
      )}
    </>
  );
};

export const QuranVoiceLocator: React.FC<{
  page: number | null;
  surahNumber: number;
  ayahs: Ayah[];
  onMatches: (matches: QuranWordMatch[]) => void;
  onSelectMatch: (match: QuranWordMatch) => void;
}> = ({ page, surahNumber, ayahs, onMatches, onSelectMatch }) => {
  const [duration, setDuration] = useState<5 | 10>(10);
  const [isListening, setIsListening] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [status, setStatus] = useState('');
  const [matches, setMatches] = useState<QuranWordMatch[]>([]);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const timerRef = useRef<number | null>(null);
  const ayahsRef = useRef(ayahs);
  const activeRef = useRef(false);
  const pageRef = useRef(page);
  const searchAyahsRef = useRef(ayahs);
  const searchPageRef = useRef(page);
  const searchSurahNumberRef = useRef(surahNumber);
  const onMatchesRef = useRef(onMatches);
  const onSelectRef = useRef(onSelectMatch);
  const nativeResultHandlerRef = useRef<((event: Event) => void) | null>(null);
  const ignoreNextRecognitionResultRef = useRef(false);

  useEffect(() => { ayahsRef.current = ayahs; }, [ayahs]);
  useEffect(() => { pageRef.current = page; }, [page]);
  useEffect(() => { searchSurahNumberRef.current = surahNumber; }, [surahNumber]);
  useEffect(() => { onMatchesRef.current = onMatches; }, [onMatches]);
  useEffect(() => { onSelectRef.current = onSelectMatch; }, [onSelectMatch]);

  const clearTimer = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const locateTranscript = (transcript: string) => {
    const queryWords = normalizeQuranArabic(transcript).split(/\s+/).filter(Boolean).slice(0, 2);
    if (!queryWords.length) {
      setStatus('لم ألتقط كلمات واضحة. حاول مرة أخرى.');
      return;
    }
    const found: QuranWordMatch[] = [];
    for (const ayah of searchAyahsRef.current) {
      if (ayah.page !== searchPageRef.current) continue;
      let ayahText = ayah.textAr;
      if (
        searchSurahNumberRef.current !== 1 &&
        ayah.numberInSurah === 1 &&
        ayahText.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')
      ) {
        ayahText = ayahText.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
      }
      const normalizedWords = ayahText
        .split(/\s+/)
        .map(normalizeQuranArabic)
        .filter(Boolean);
      for (let start = 0; start <= normalizedWords.length - queryWords.length; start += 1) {
        const same = queryWords.every((word, offset) => normalizedWords[start + offset] === word);
        if (same) found.push({
          surahNumber: searchSurahNumberRef.current,
          ayahNumber: ayah.numberInSurah,
          startWord: start,
          endWord: start + queryWords.length - 1,
          spokenText: transcript.trim(),
        });
      }
    }
    setMatches(found);
    onMatchesRef.current(found);
    if (!found.length) {
      setStatus(`لم أجد «${transcript.trim()}» في الصفحة ${searchPageRef.current ?? 'الحالية'} فقط. لم أبحث في صفحات أخرى.`);
    } else if (found.length === 1) {
      setStatus(`تم العثور على الموضع في الآية ${found[0].ayahNumber} من الصفحة الحالية.`);
      onSelectRef.current(found[0]);
    } else {
      setStatus(`وجدت ${found.length} مواضع متشابهة في الصفحة نفسها. اختر الموضع الصحيح.`);
    }
  };

  const stopListening = () => {
    clearTimer();
    activeRef.current = false;
    setIsListening(false);
    setIsStarting(false);
    setSecondsLeft(0);
    try { recognitionRef.current?.stop(); } catch {}
  };

  const cancelListening = (updateUi = true) => {
    clearTimer();
    activeRef.current = false;
    if (updateUi) {
      setIsListening(false);
      setIsStarting(false);
      setSecondsLeft(0);
    }
    if (nativeResultHandlerRef.current) {
      window.removeEventListener('iqama:quran-speech-result', nativeResultHandlerRef.current);
      nativeResultHandlerRef.current = null;
    }
    try {
      if (recognitionRef.current?.native && typeof recognitionRef.current.cancel === 'function') {
        recognitionRef.current.cancel();
      } else if (typeof recognitionRef.current?.abort === 'function') {
        recognitionRef.current.abort();
      } else {
        recognitionRef.current?.stop?.();
      }
    } catch {}
    recognitionRef.current = null;
    transcriptRef.current = '';
  };

  useEffect(() => {
    if (activeRef.current || nativeResultHandlerRef.current) {
      ignoreNextRecognitionResultRef.current = true;
      cancelListening();
    }
    setMatches([]);
    onMatchesRef.current([]);
    setStatus('');
  }, [page, surahNumber]);

  const startListening = () => {
    if (page == null || ayahs.length === 0) {
      setStatus('لم تكتمل بيانات الصفحة الحالية بعد. انتظر تحميل الآيات ثم أعد المحاولة.');
      return;
    }
    ignoreNextRecognitionResultRef.current = false;
    searchPageRef.current = page;
    searchSurahNumberRef.current = surahNumber;
    searchAyahsRef.current = ayahs.filter((ayah) => ayah.page === page);
    const nativeBridge = (window as any).AndroidNative;
    if (nativeBridge?.startQuranSpeechRecognition && nativeBridge?.stopQuranSpeechRecognition) {
      clearTimer();
      setMatches([]);
      onMatches([]);
      transcriptRef.current = '';
      const nativeHandler = (event: Event) => {
        const detail = (event as CustomEvent).detail || {};
        if (detail.status === 'ready') {
          setStatus(`استمع الآن… البحث سيكون في الصفحة ${pageRef.current} فقط.`);
          setIsStarting(false);
          setIsListening(true);
          setSecondsLeft(duration);
          const startedAt = Date.now();
          clearTimer();
          timerRef.current = window.setInterval(() => {
            const remaining = Math.max(0, duration - Math.floor((Date.now() - startedAt) / 1000));
            setSecondsLeft(remaining);
            if (remaining <= 0) {
              clearTimer();
              activeRef.current = false;
              try { nativeBridge.stopQuranSpeechRecognition(); } catch {}
            }
          }, 200);
          return;
        }
        if (detail.status === 'partial') {
          if (detail.transcript?.trim()) setStatus('تم التقاط صوتك، جارٍ تحديد موضع القراءة…');
          return;
        }
        if (detail.status !== 'result' && detail.status !== 'error') return;
        setIsStarting(false);
        clearTimer();
        activeRef.current = false;
        setIsListening(false);
        setSecondsLeft(0);
        window.removeEventListener('iqama:quran-speech-result', nativeHandler);
        nativeResultHandlerRef.current = null;
        recognitionRef.current = null;
        if (detail.error) {
          if (detail.error === 'microphone-permission-denied') {
            setStatus('رفضت إذن الميكروفون. يمكنك السماح به من إعدادات التطبيق ثم المحاولة.');
          } else if (detail.error === 'speech-cancelled-background') {
            setStatus('تم إيقاف الاستماع عند مغادرة التطبيق.');
          } else if (detail.error === 'speech-cancelled') {
            setStatus('تم إيقاف الاستماع.');
          } else if (detail.error === 'speech-timeout') {
            setStatus('انتهت مدة الاستماع. حاول مرة أخرى.');
          } else if (detail.error === 'speech-result-timeout') {
            setStatus('لم تصل نتيجة التعرف الصوتي في الوقت المحدد. حاول مرة أخرى.');
          } else {
            setStatus('تعذر التعرف على الصوت. تحقق من خدمة التعرف الصوتي وحاول مجدداً.');
          }
        } else if (detail.transcript?.trim()) {
          locateTranscript(detail.transcript);
        } else {
          setStatus('انتهى الاستماع دون التقاط كلمات. حاول مرة أخرى.');
        }
      };
      nativeResultHandlerRef.current = nativeHandler;
      window.addEventListener('iqama:quran-speech-result', nativeHandler);
      recognitionRef.current = {
        native: true,
        stop: () => nativeBridge.stopQuranSpeechRecognition(),
        cancel: () => {
          if (typeof nativeBridge.cancelQuranSpeechRecognition === 'function') nativeBridge.cancelQuranSpeechRecognition();
          else nativeBridge.stopQuranSpeechRecognition();
        },
      };
      activeRef.current = true;
      setIsListening(false);
      setIsStarting(true);
      setSecondsLeft(0);
      setStatus('بانتظار إذن الميكروفون وبدء تشغيل خدمة التعرف…');
      try { nativeBridge.startQuranSpeechRecognition(duration); }
      catch {
        window.removeEventListener('iqama:quran-speech-result', nativeHandler);
        nativeResultHandlerRef.current = null;
        recognitionRef.current = null;
        activeRef.current = false;
        setIsListening(false);
        setIsStarting(false);
        setStatus('تعذر تشغيل ميكروفون Android.');
      }
      return;
    }
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setStatus('التعرف الصوتي غير مدعوم في هذا الجهاز أو المتصفح.');
      return;
    }
    try {
      clearTimer();
      setMatches([]);
      onMatches([]);
      transcriptRef.current = '';
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'ar-SA';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognition.onresult = (event: any) => {
        const text = Array.from(event.results as ArrayLike<any>)
          .map((result: any) => result?.[0]?.transcript || '')
          .filter(Boolean)
          .join(' ');
        if (text.trim()) transcriptRef.current = text.trim();
      };
      recognition.onerror = (event: any) => {
        if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') setStatus('لم يُسمح باستخدام الميكروفون. امنح التطبيق إذن الميكروفون ثم حاول.');
        else if (event?.error !== 'aborted' && event?.error !== 'no-speech') setStatus('حدث خطأ في الاستماع الصوتي. حاول مرة أخرى.');
        clearTimer();
        activeRef.current = false;
        setIsListening(false);
      };
      recognition.onend = () => {
        clearTimer();
        activeRef.current = false;
        setIsListening(false);
        setSecondsLeft(0);
        if (ignoreNextRecognitionResultRef.current) {
          ignoreNextRecognitionResultRef.current = false;
          transcriptRef.current = '';
          return;
        }
        if (transcriptRef.current.trim()) locateTranscript(transcriptRef.current);
        else setStatus('انتهى الاستماع دون التقاط كلمات. حاول مرة أخرى.');
      };
      recognitionRef.current = recognition;
      recognition.start();
      activeRef.current = true;
      setIsListening(true);
      setSecondsLeft(duration);
      setStatus(`استمع الآن… البحث سيكون في الصفحة ${page} فقط.`);
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const remaining = Math.max(0, duration - Math.floor((Date.now() - startedAt) / 1000));
        setSecondsLeft(remaining);
        if (remaining <= 0 && activeRef.current) {
          activeRef.current = false;
          clearTimer();
          try { recognition.stop(); } catch {}
        }
      }, 200);
    } catch {
      clearTimer();
      activeRef.current = false;
      setIsListening(false);
      setStatus('تعذر تشغيل الميكروفون. تحقق من إذن الصوت ثم حاول.');
    }
  };

  useEffect(() => () => {
    cancelListening(false);
  }, []);

  return (
    <section className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#0D221A] p-3" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-[#E5C358]">أين توقفت؟</h4>
          <p className="mt-1 text-[10px] text-[#D9CCA7]/70">استماع يدوي عند الضغط فقط · البحث في الصفحة {page ?? '—'} حصراً · قد تتطلب خدمة التعرف الصوتي اتصالاً بالإنترنت حسب الهاتف</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#081812] p-1">
          <button type="button" disabled={isListening} onClick={() => setDuration(5)} className={`rounded-md px-2 py-1 text-xs ${duration === 5 ? 'bg-[#D4AF37] font-bold text-[#07130F]' : 'text-[#D9CCA7]'}`}>5 ث</button>
          <button type="button" disabled={isListening} onClick={() => setDuration(10)} className={`rounded-md px-2 py-1 text-xs ${duration === 10 ? 'bg-[#D4AF37] font-bold text-[#07130F]' : 'text-[#D9CCA7]'}`}>10 ث</button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" data-quran-voice-trigger="true" disabled={isStarting} onClick={isListening ? stopListening : startListening} className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold ${isListening ? 'bg-red-500/15 text-red-200 ring-1 ring-red-400/50' : 'bg-[#D4AF37] text-[#07130F]'} ${isStarting ? 'opacity-70' : ''}`}>
          {isStarting ? 'جارٍ تشغيل الاستماع…' : isListening ? <><Square className="h-4 w-4" /> إيقاف الاستماع ({secondsLeft})</> : <><Mic className="h-5 w-5" /> اضغط لبدء الاستماع</>}
        </button>
        {isListening && <span className="animate-pulse text-red-300"><MicOff className="h-5 w-5" /></span>}
      </div>
      {status && <p className="text-xs leading-6 text-[#D9CCA7]" aria-live="polite">{status}</p>}
      {matches.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {matches.map((match, index) => (
            <button key={`${match.ayahNumber}-${match.startWord}-${index}`} type="button" onClick={() => onSelectMatch(match)} className="rounded-lg border border-[#D4AF37]/50 px-3 py-2 text-xs text-[#E5C358]">
              الآية {match.ayahNumber} · الموضع {index + 1}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
