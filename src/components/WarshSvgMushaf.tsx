import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, ChevronLeft, ChevronRight, X, CheckCircle2, AlertCircle, Square } from 'lucide-react';

const VERSION = 'v1.1.1';
const PAGE_BASE = `https://cdn.quran.ws/svg/pages/${VERSION}/warsh-kfqc`;
const DB_NAME = 'iqama-warsh-svg-v1';
const STORE_NAME = 'pages';
const PAGE_COUNT = 604;

interface StoredPage { page: number; svg: string; savedAt: number; }
interface ManifestFile { path?: string; size?: number; bytes?: number; }

let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('التخزين المحلي غير متاح على هذا الجهاز.')); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: 'page' });
    };
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); dbPromise = null; }; resolve(request.result); };
    request.onerror = () => { dbPromise = null; reject(request.error || new Error('تعذر فتح مساحة تخزين مصحف ورش.')); };
  });
  return dbPromise;
}
async function readPage(page: number): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(page);
    request.onsuccess = () => resolve(typeof request.result?.svg === 'string' ? request.result.svg : null);
    request.onerror = () => reject(request.error);
  });
}
async function writePage(page: number, svg: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ page, svg, savedAt: Date.now() } satisfies StoredPage);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('تعذر حفظ صفحة المصحف.'));
    tx.onabort = () => reject(tx.error || new Error('تم إلغاء حفظ صفحة المصحف.'));
  });
}
async function listPages(): Promise<number[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAllKeys();
    request.onsuccess = () => resolve((request.result as number[]).filter(Number.isInteger).sort((a, b) => a - b));
    request.onerror = () => reject(request.error);
  });
}
async function fetchPage(page: number, signal?: AbortSignal): Promise<string> {
  const response = await fetch(`${PAGE_BASE}/${String(page).padStart(3, '0')}.svg`, { signal, cache: 'force-cache' });
  if (!response.ok) throw new Error(`تعذر تحميل الصفحة ${page} (HTTP ${response.status}).`);
  const svg = await response.text();
  if (!svg.includes('<svg') || !svg.includes('viewBox')) throw new Error(`ملف الصفحة ${page} غير صالح.`);
  return svg;
}

export const WarshSvgMushaf: React.FC<{ initialPage?: number; onAyahSelect?: (surah: number, ayah: number, page: number) => void }> = ({ initialPage = 1, onAyahSelect }) => {
  const [page, setPage] = useState(Math.min(PAGE_COUNT, Math.max(1, initialPage)));
  const [svg, setSvg] = useState('');
  const [saved, setSaved] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedAyah, setSelectedAyah] = useState<{ surah: number; ayah: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refreshSaved = useCallback(async () => { try { setSaved(await listPages()); } catch { setSaved([]); } }, []);
  useEffect(() => { void refreshSaved(); }, [refreshSaved]);
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    void (async () => {
      const cached = await readPage(page);
      const content = cached || await fetchPage(page);
      if (!cached) { try { await writePage(page, content); await refreshSaved(); } catch { /* online viewing remains available */ } }
      if (active) setSvg(content);
    })().catch((reason) => { if (active) { setSvg(''); setError(reason instanceof Error ? reason.message : 'تعذر عرض الصفحة.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, refreshSaved]);

  const downloadAll = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setDownloading(true); setCompleted(0); setTotal(PAGE_COUNT); setError(''); setMessage('');
    let next = 1; let done = 0; const failed: number[] = [];
    const worker = async () => {
      while (!controller.signal.aborted) {
        const current = next++;
        if (current > PAGE_COUNT) return;
        try {
          const cached = await readPage(current);
          const content = cached || await fetchPage(current, controller.signal);
          if (!cached) await writePage(current, content);
        } catch { if (!controller.signal.aborted) failed.push(current); }
        finally { done++; setCompleted(done); }
      }
    };
    try {
      await Promise.all([worker(), worker(), worker()]);
      await refreshSaved();
      if (controller.signal.aborted) setMessage('أُوقف التحميل. الصفحات التي اكتمل حفظها ستبقى على الجهاز.');
      else if (failed.length) setError(`تعذر تحميل الصفحات: ${failed.slice(0, 24).join('، ')}${failed.length > 24 ? '…' : ''}. أعد المحاولة لإكمال النقص.`);
      else setMessage('اكتمل تنزيل صفحات مصحف ورش الـ604 وحُفظت للاستخدام دون إنترنت.');
    } finally { setDownloading(false); abortRef.current = null; }
  };

  const onSvgClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element | null;
    const polygon = target?.closest('path.ayahPolygon, [class~="ayahPolygon"]');
    if (!polygon) return;
    const surah = Number(polygon.getAttribute('surah'));
    const ayah = Number(polygon.getAttribute('ayah'));
    if (Number.isInteger(surah) && surah > 0 && Number.isInteger(ayah) && ayah > 0) {
      setSelectedAyah({ surah, ayah });
      onAyahSelect?.(surah, ayah, page);
    }
  };

  const sanitizedSvg = useMemo(() => svg.replace(/<script[\\s\\S]*?<\\/script>/gi, '').replace(/\\son[a-z]+\\s*=\\s*(["']).*?\\1/gi, ''), [svg]);

  return (
    <section className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#0D221A] p-3" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <div><h4 className="text-sm font-bold text-[#E5C358]">مصحف المدينة · ورش عن نافع</h4><p className="text-[10px] text-[#D9CCA7]/70">صفحات أصلية بصيغة SVG · 604 صفحة</p></div>
        <button type="button" onClick={() => { setDownloadOpen(true); setError(''); setMessage(''); }} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 px-3 py-2 text-xs font-bold text-[#E5C358]"><Download className="h-4 w-4"/> تنزيل المصحف</button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={page <= 1} onClick={() => { setPage(value => Math.max(1, value - 1)); setSelectedAyah(null); }} className="rounded-lg border border-[#D4AF37]/40 p-2 text-[#E5C358] disabled:opacity-30"><ChevronRight className="h-5 w-5"/></button>
        <span className="text-xs text-[#D9CCA7]">صفحة {page} من {PAGE_COUNT} · {saved.length} محفوظة</span>
        <button type="button" disabled={page >= PAGE_COUNT} onClick={() => { setPage(value => Math.min(PAGE_COUNT, value + 1)); setSelectedAyah(null); }} className="rounded-lg border border-[#D4AF37]/40 p-2 text-[#E5C358] disabled:opacity-30"><ChevronLeft className="h-5 w-5"/></button>
      </div>
      {loading && <p className="py-10 text-center text-xs text-[#D9CCA7]">جارٍ تجهيز الصفحة…</p>}
      {error && !downloadOpen && <p className="rounded-lg bg-red-950/40 p-3 text-xs text-red-200">{error}</p>}
      {!loading && !!sanitizedSvg && <div onClick={onSvgClick} className="mx-auto max-w-[520px] overflow-hidden rounded-lg bg-[#FFFDF4] p-1 shadow-lg [&_svg]:block [&_svg]:h-auto [&_svg]:w-full [&_.ayahPolygon]:cursor-pointer" dangerouslySetInnerHTML={{ __html: sanitizedSvg }} />}
      {selectedAyah && <p className="text-center text-xs text-[#E5C358]">السورة {selectedAyah.surah} · الآية {selectedAyah.ayah}</p>}
      <div className="flex items-center justify-center gap-3">
        <button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg px-3 py-2 text-xs text-[#E5C358] disabled:opacity-30">السابقة</button>
        <input aria-label="رقم الصفحة" type="number" min="1" max="604" value={page} onChange={event => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 1 && value <= 604) { setPage(value); setSelectedAyah(null); } }} className="w-20 rounded-lg border border-[#315342] bg-[#081812] p-2 text-center text-xs text-white"/>
        <button type="button" disabled={page >= PAGE_COUNT} onClick={() => setPage(value => Math.min(PAGE_COUNT, value + 1))} className="rounded-lg px-3 py-2 text-xs text-[#E5C358] disabled:opacity-30">التالية</button>
      </div>
      {downloadOpen && <div className="fixed inset-0 z-[280] flex items-end justify-center bg-black/75 p-3 sm:items-center" onClick={() => !downloading && setDownloadOpen(false)}>
        <div className="w-full max-w-md space-y-3 rounded-2xl border border-[#D4AF37]/50 bg-[#0D221A] p-4 text-[#FAF8F5]" onClick={event => event.stopPropagation()}>
          <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-[#E5C358]">تنزيل مصحف ورش كاملاً</h3><button type="button" disabled={downloading} onClick={() => setDownloadOpen(false)} className="p-2 text-[#D9CCA7]"><X className="h-5 w-5"/></button></div>
          <p className="text-xs leading-6 text-[#D9CCA7]">سيتم تنزيل الصفحات الناقصة فقط وحفظها داخل الجهاز. بعد اكتمال التنزيل يمكن فتح المصحف دون إنترنت. قد يختلف الحجم الفعلي حسب ضغط الشبكة والتخزين.</p>
          <p className="text-xs text-[#D9CCA7]">المحفوظ حالياً: {saved.length} / 604 صفحة</p>
          {downloading && <div className="space-y-2"><div className="flex justify-between text-xs"><span>جارٍ التنزيل…</span><span dir="ltr">{completed}/{total}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#07130F]"><div className="h-full bg-[#D4AF37]" style={{width:`${total ? completed / total * 100 : 0}%`}}/></div><button type="button" onClick={() => abortRef.current?.abort()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/40 py-2 text-xs text-red-300"><Square className="h-3 w-3"/> إيقاف التنزيل</button></div>}
          {message && <p className="flex items-center gap-2 rounded-lg bg-[#143327] p-2 text-xs text-emerald-300"><CheckCircle2 className="h-4 w-4"/>{message}</p>}
          {error && <p className="flex items-start gap-2 rounded-lg bg-red-950/40 p-2 text-xs text-red-200"><AlertCircle className="h-4 w-4 shrink-0"/>{error}</p>}
          <button type="button" disabled={downloading} onClick={() => void downloadAll()} className="w-full rounded-xl bg-[#D4AF37] py-3 text-sm font-bold text-[#07130F] disabled:opacity-50">{saved.length === PAGE_COUNT ? 'إعادة التحقق من الصفحات' : 'تنزيل الصفحات الناقصة'}</button>
        </div>
      </div>}
    </section>
  );
};
