import React, { useState, useEffect, useMemo } from 'react';
import { Sun, Moon, CheckCircle2, RotateCcw, BookOpen, X, Plus, Minus, Sparkles } from 'lucide-react';
import { AdhkarCategory, getAdhkarByCategory, DhikrItem } from '../data/adhkarData';
import { triggerHaptic } from '../utils/audioNotification';

interface AdhkarProgressMap {
  [key: string]: number;
}

const STORAGE_PREFIX = 'iqama_adhkar_v1_';

export const AdhkarCard: React.FC = () => {
  const todayKey = useMemo(() => new Date().toISOString().split('T')[0], []);
  const defaultPeriod: AdhkarCategory = useMemo(() => {
    const hour = new Date().getHours();
    return hour >= 3 && hour < 15 ? 'morning' : 'evening';
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<AdhkarCategory>(defaultPeriod);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  const [progress, setProgress] = useState<AdhkarProgressMap>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_PREFIX}${todayKey}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${todayKey}`, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress, todayKey]);

  const morningItems = useMemo(() => getAdhkarByCategory('morning'), []);
  const eveningItems = useMemo(() => getAdhkarByCategory('evening'), []);

  const currentItems = activeCategory === 'morning' ? morningItems : eveningItems;

  const getItemCount = (category: AdhkarCategory, itemId: string) => {
    return progress[`${category}_${itemId}`] || 0;
  };

  const morningCompletedCount = useMemo(() => {
    return morningItems.filter((item) => getItemCount('morning', item.id) >= item.count).length;
  }, [morningItems, progress]);

  const eveningCompletedCount = useMemo(() => {
    return eveningItems.filter((item) => getItemCount('evening', item.id) >= item.count).length;
  }, [eveningItems, progress]);

  const handleOpenCategory = (category: AdhkarCategory) => {
    triggerHaptic('tap');
    setActiveCategory(category);
    setIsModalOpen(true);
  };

  const handleTapDhikr = (item: DhikrItem) => {
    const key = `${activeCategory}_${item.id}`;
    const current = progress[key] || 0;
    if (current >= item.count) return;

    const next = current + 1;
    triggerHaptic('tap');
    setProgress((prev) => ({
      ...prev,
      [key]: next,
    }));
  };

  const handleResetSingle = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    triggerHaptic('tap');
    const key = `${activeCategory}_${itemId}`;
    setProgress((prev) => ({
      ...prev,
      [key]: 0,
    }));
  };

  const handleResetCategory = () => {
    triggerHaptic('tap');
    setProgress((prev) => {
      const updated = { ...prev };
      currentItems.forEach((item) => {
        delete updated[`${activeCategory}_${item.id}`];
      });
      return updated;
    });
  };

  const activeCompleted =
    activeCategory === 'morning' ? morningCompletedCount : eveningCompletedCount;
  const activeTotal = currentItems.length;
  const activePercent = activeTotal > 0 ? Math.round((activeCompleted / activeTotal) * 100) : 0;

  const fontSizeClass =
    fontSize === 'sm'
      ? 'text-base leading-relaxed'
      : fontSize === 'lg'
      ? 'text-xl leading-loose'
      : 'text-lg leading-loose';

  return (
    <>
      {/* Home Screen Adhkar Card */}
      <div className="rounded-3xl bg-[#0D221A] border border-[#1F4536] p-4 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#143327] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#FAF8F5]">أذكار الصباح والمساء</h3>
              <p className="text-[11px] text-[#D9CCA7]/75">
                حصن المسلم اليومي مع عداد التكرار التفاعلي
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-[#143327] border border-[#D4AF37]/30 text-[10px] font-bold text-[#E5C358]">
            {defaultPeriod === 'morning' ? 'وقت الصباح' : 'وقت المساء'}
          </span>
        </div>

        {/* Two Main Action Buttons: Morning & Evening Adhkar */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Morning Adhkar Button */}
          <button
            onClick={() => handleOpenCategory('morning')}
            className={`p-3.5 rounded-2xl border text-right transition-all active:scale-[0.98] flex flex-col justify-between gap-2 ${
              defaultPeriod === 'morning'
                ? 'bg-gradient-to-br from-[#194030] to-[#0F291E] border-[#D4AF37]/60 shadow-md'
                : 'bg-[#112A20] border-[#1F4536] hover:border-[#D4AF37]/40'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#E5C358]">
                <Sun className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-[#34D399]" dir="ltr">
                {morningCompletedCount} / {morningItems.length}
              </span>
            </div>

            <div>
              <span className="text-xs font-bold text-[#FAF8F5] block">أذكار الصباح</span>
              <span className="text-[10px] text-[#D9CCA7]/70 block mt-0.5">
                بعد الفجر حتى الزوال
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-[#07130F] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#34D399] transition-all duration-300"
                style={{
                  width: `${Math.round((morningCompletedCount / morningItems.length) * 100)}%`,
                }}
              />
            </div>
          </button>

          {/* Evening Adhkar Button */}
          <button
            onClick={() => handleOpenCategory('evening')}
            className={`p-3.5 rounded-2xl border text-right transition-all active:scale-[0.98] flex flex-col justify-between gap-2 ${
              defaultPeriod === 'evening'
                ? 'bg-gradient-to-br from-[#194030] to-[#0F291E] border-[#D4AF37]/60 shadow-md'
                : 'bg-[#112A20] border-[#1F4536] hover:border-[#D4AF37]/40'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#E5C358]">
                <Moon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-[#34D399]" dir="ltr">
                {eveningCompletedCount} / {eveningItems.length}
              </span>
            </div>

            <div>
              <span className="text-xs font-bold text-[#FAF8F5] block">أذكار المساء</span>
              <span className="text-[10px] text-[#D9CCA7]/70 block mt-0.5">
                بعد العصر حتى المساء
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-[#07130F] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#34D399] transition-all duration-300"
                style={{
                  width: `${Math.round((eveningCompletedCount / eveningItems.length) * 100)}%`,
                }}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Full Interactive Adhkar Reader Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#07130F] text-[#FAF8F5] animate-in fade-in duration-200">
          {/* Modal Top Header */}
          <div className="bg-[#0D221A] border-b border-[#1F4536] px-4 py-3">
            <div className="max-w-md mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#143327] border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                  {activeCategory === 'morning' ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#FAF8F5]">
                    {activeCategory === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'}
                  </h2>
                  <p className="text-[11px] text-[#D9CCA7]/80">
                    اضغط على الذكر للعد التلقائي ({activeCompleted} من {activeTotal} مكتمل)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Font Size Controls */}
                <button
                  onClick={() =>
                    setFontSize((prev) => (prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'))
                  }
                  className="px-2.5 py-1.5 rounded-xl bg-[#143327] border border-[#235342] text-[11px] font-bold text-[#D9CCA7] hover:text-[#D4AF37]"
                  title="تغيير حجم الخط"
                >
                  {fontSize === 'sm' ? 'خط صغير' : fontSize === 'md' ? 'خط متوسط' : 'خط كبير'}
                </button>

                {/* Reset All Button */}
                <button
                  onClick={handleResetCategory}
                  className="w-8 h-8 rounded-xl bg-[#143327] border border-[#235342] text-[#D9CCA7] hover:text-[#D4AF37] flex items-center justify-center"
                  title="إعادة تصفير العداد"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                {/* Close Button */}
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-[#143327] border border-[#235342] text-[#FAF8F5] hover:bg-[#1B4232] flex items-center justify-center"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Switcher Tabs & Progress Bar */}
            <div className="max-w-md mx-auto mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#07130F] border border-[#1A382C]">
                <button
                  onClick={() => setActiveCategory('morning')}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    activeCategory === 'morning'
                      ? 'bg-[#194030] text-[#E5C358] border border-[#D4AF37]/40 shadow-sm'
                      : 'text-[#D9CCA7]/70 hover:text-[#FAF8F5]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>أذكار الصباح</span>
                </button>

                <button
                  onClick={() => setActiveCategory('evening')}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    activeCategory === 'evening'
                      ? 'bg-[#194030] text-[#E5C358] border border-[#D4AF37]/40 shadow-sm'
                      : 'text-[#D9CCA7]/70 hover:text-[#FAF8F5]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>أذكار المساء</span>
                </button>
              </div>

              {/* Overall Progress Bar */}
              <div className="flex items-center gap-2.5">
                <div className="flex-1 h-2 rounded-full bg-[#07130F] border border-[#1F4536] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#D4AF37] to-[#34D399] transition-all duration-300"
                    style={{ width: `${activePercent}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-[#E5C358] shrink-0" dir="ltr">
                  {activePercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Scrollable List of Adhkar */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="max-w-md mx-auto space-y-3.5 pb-10">
              {activeCompleted === activeTotal && (
                <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 flex items-center gap-3 text-emerald-200">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-xs font-bold block text-white">
                      تقبل الله طاعتكم! أتممت {activeCategory === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'} كاملة
                    </span>
                    <span className="text-[11px] text-emerald-300/80">
                      حفظكم الله بحفظه التام في يومكم وليلتكم
                    </span>
                  </div>
                </div>
              )}

              {currentItems.map((item, idx) => {
                const currentCount = getItemCount(activeCategory, item.id);
                const isDone = currentCount >= item.count;
                const remaining = Math.max(0, item.count - currentCount);
                const displayText =
                  activeCategory === 'morning'
                    ? item.morningText || item.text
                    : item.eveningText || item.text;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleTapDhikr(item)}
                    className={`rounded-3xl border p-4 transition-all cursor-pointer select-none ${
                      isDone
                        ? 'bg-[#0A1B14]/80 border-emerald-600/40 opacity-80'
                        : 'bg-[#0D221A] border-[#1F4536] hover:border-[#D4AF37]/50 active:scale-[0.99]'
                    }`}
                  >
                    {/* Top Row: Index, Title, and Reset single */}
                    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[#1A382C]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#143327] border border-[#D4AF37]/30 text-[11px] font-bold text-[#E5C358] flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h4 className="text-xs font-bold text-[#E5C358]">{item.title}</h4>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {currentCount > 0 && (
                          <button
                            onClick={(e) => handleResetSingle(e, item.id)}
                            className="p-1.5 rounded-lg bg-[#143327] text-[#D9CCA7]/70 hover:text-[#FAF8F5]"
                            title="إعادة الذكر"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full bg-[#143327] text-[10px] font-semibold text-[#D9CCA7]">
                          {item.count === 1
                            ? 'مرة واحدة'
                            : item.count === 3
                            ? '3 مرات'
                            : item.count === 4
                            ? '4 مرات'
                            : item.count === 7
                            ? '7 مرات'
                            : `${item.count} مرة`}
                        </span>
                      </div>
                    </div>

                    {/* Vocalized Arabic Dhikr Text */}
                    <p
                      className={`${fontSizeClass} font-['Amiri',serif] text-[#FAF8F5] whitespace-pre-line text-right mb-3`}
                    >
                      {displayText}
                    </p>

                    {/* Virtue / Hadith Reference */}
                    <div className="p-2.5 rounded-xl bg-[#07130F]/70 border border-[#19382B] mb-3">
                      <p className="text-[11px] text-[#D9CCA7]/85 leading-relaxed">
                        <span className="text-[#D4AF37] font-bold">الفضل: </span>
                        {item.virtue}
                        <span className="text-[#D9CCA7]/60 mr-1">({item.source})</span>
                      </p>
                    </div>

                    {/* Interactive Counter Footer */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="text-[11px] text-[#D9CCA7]/80">
                        {isDone ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            تمت القراءة بحمد الله
                          </span>
                        ) : (
                          <span>اضغط على البطاقة للعد (المتبقي: {remaining})</span>
                        )}
                      </div>

                      <div
                        className={`min-w-[88px] py-2 px-4 rounded-2xl font-mono font-bold text-sm flex items-center justify-center gap-1.5 transition-all ${
                          isDone
                            ? 'bg-emerald-600/20 border border-emerald-500/50 text-emerald-300'
                            : 'bg-gradient-to-r from-[#D4AF37] to-[#B89225] text-[#07130F] shadow-md'
                        }`}
                        dir="ltr"
                      >
                        <span>{currentCount}</span>
                        <span>/</span>
                        <span>{item.count}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
