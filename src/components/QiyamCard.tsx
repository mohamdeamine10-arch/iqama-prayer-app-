import React, { useState } from 'react';
import { Moon, Star, Copy, Check, BookOpen } from 'lucide-react';
import { DAILY_INSPIRATIONS } from '../data/quranData';

interface QiyamCardProps {
  midnightFormatted: string;
  lastThirdFormatted: string;
  onOpenQuran?: () => void;
}

export const QiyamCard: React.FC<QiyamCardProps> = ({
  midnightFormatted,
  lastThirdFormatted,
  onOpenQuran,
}) => {
  const [copied, setCopied] = useState(false);
  // Pick an inspirational verse based on today's day of month
  const todayDay = new Date().getDate();
  const inspiration = DAILY_INSPIRATIONS[todayDay % DAILY_INSPIRATIONS.length];

  const handleCopy = () => {
    navigator.clipboard.writeText(`"${inspiration.text}" - [${inspiration.surah}: ${inspiration.ayah}]`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      {/* Night Prayers Timing Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0F261D] to-[#0A1A13] border border-[#1C4435] p-4 text-[#FAF8F5]">
        <div className="flex items-center gap-2 mb-3 text-xs text-[#E5C358] font-semibold">
          <Moon className="w-4 h-4 text-[#D4AF37]" />
          <span>قيام الليل والثلث الأخير</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#071510]/80 border border-[#16382B]">
            <span className="text-[11px] text-[#D9CCA7]/70 block mb-1">الثلث الأخير من الليل</span>
            <span className="text-lg font-bold font-mono text-[#FAF8F5] tabular-nums block">
              {lastThirdFormatted}
            </span>
            <span className="text-[10px] text-emerald-400 mt-0.5 block">وقت النزول واستجابة الدعاء</span>
          </div>

          <div className="p-3 rounded-xl bg-[#071510]/80 border border-[#16382B]">
            <span className="text-[11px] text-[#D9CCA7]/70 block mb-1">منتصف الليل الشرعي</span>
            <span className="text-lg font-bold font-mono text-[#FAF8F5] tabular-nums block">
              {midnightFormatted}
            </span>
            <span className="text-[10px] text-[#D9CCA7]/60 mt-0.5 block">نهاية وقت صلاة العشاء</span>
          </div>
        </div>
      </div>

      {/* Daily Quran Verse Card */}
      <div className="rounded-2xl bg-[#0D221A] border border-[#1E4737] p-4 text-[#FAF8F5]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs text-[#D4AF37] font-semibold">
            <Star className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>آية اليوم المباركة</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg text-[#D9CCA7]/70 hover:text-[#FAF8F5] hover:bg-[#153427] transition-colors"
              title="نسخ الآية"
              aria-label="نسخ الآية الكريمة"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            {onOpenQuran && (
              <button
                onClick={onOpenQuran}
                className="flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline"
              >
                <BookOpen className="w-3 h-3" />
                <span>المصحف</span>
              </button>
            )}
          </div>
        </div>

        <p className="font-amiri text-lg text-center text-[#F7F3EA] leading-relaxed my-2 py-1 px-2 select-text">
          {inspiration.text}
        </p>

        <div className="text-center text-xs text-[#D9CCA7]/60 font-medium">
          {inspiration.surah} · الآية {inspiration.ayah}
        </div>
      </div>
    </div>
  );
};
