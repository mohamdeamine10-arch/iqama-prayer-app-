import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Sparkles, Check, Heart, Trophy } from 'lucide-react';
import { triggerHaptic } from '../utils/audioNotification';

interface SmartTasbihModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AZKAR_LIST = [
  { id: 'post_prayer', title: 'تسبيح ما بعد الصلاة', target: 33, text: 'سُبْحَانَ اللَّهِ (33) · الْحَمْدُ لِلَّهِ (33) · اللَّهُ أَكْبَرُ (33)' },
  { id: 'istighfar', title: 'الاستغفار', target: 100, text: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ' },
  { id: 'salawat', title: 'الصلاة على النبي ﷺ', target: 100, text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ' },
  { id: 'subhan', title: 'سبحان الله وبحمده', target: 100, text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ' },
  { id: 'hawqala', title: 'الحوقلة', target: 100, text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ' },
  { id: 'tahlil', title: 'التهليل والتوحيد', target: 100, text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ' },
];

const TASBIH_COUNTS_KEY = 'iqama_tasbih_counts_v1';
const TASBIH_SELECTED_KEY = 'iqama_tasbih_selected_v1';
const TASBIH_TOTAL_KEY = 'iqama_tasbih_total';

const readTasbihCounts = (): Record<string, number> => {
  try {
    const parsed = JSON.parse(localStorage.getItem(TASBIH_COUNTS_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const readSelectedZikr = (): number => {
  try {
    const value = Number(localStorage.getItem(TASBIH_SELECTED_KEY) || 0);
    return Number.isInteger(value) && value >= 0 && value < AZKAR_LIST.length ? value : 0;
  } catch {
    return 0;
  }
};

export const SmartTasbihModal: React.FC<SmartTasbihModalProps> = ({ isOpen, onClose }) => {
  const [selectedZikrIndex, setSelectedZikrIndex] = useState(readSelectedZikr);
  const [counts, setCounts] = useState<Record<string, number>>(readTasbihCounts);
  const [totalCompleted, setTotalCompleted] = useState<number>(() => {
    try {
      const value = Number.parseInt(localStorage.getItem(TASBIH_TOTAL_KEY) || '0', 10);
      return Number.isFinite(value) && value >= 0 ? value : 0;
    } catch {
      return 0;
    }
  });

  if (!isOpen) return null;

  const currentZikr = AZKAR_LIST[selectedZikrIndex];
  const count = counts[currentZikr.id] || 0;
  const progressRatio = currentZikr.target > 0 ? Math.min(1, count / currentZikr.target) : 0;

  const handleTap = () => {
    triggerHaptic('tap');
    const nextCount = count + 1;
    const nextCounts = { ...counts, [currentZikr.id]: nextCount };
    setCounts(nextCounts);
    const newTotal = totalCompleted + 1;
    setTotalCompleted(newTotal);
    try {
      localStorage.setItem(TASBIH_COUNTS_KEY, JSON.stringify(nextCounts));
      localStorage.setItem(TASBIH_TOTAL_KEY, newTotal.toString());
    } catch {
      // Keep the counter working if storage is unavailable.
    }

    if (currentZikr.target > 0 && nextCount % currentZikr.target === 0) {
      triggerHaptic('alarm');
    }
  };

  const handleReset = () => {
    triggerHaptic('tap');
    const nextCounts = { ...counts, [currentZikr.id]: 0 };
    setCounts(nextCounts);
    try {
      localStorage.setItem(TASBIH_COUNTS_KEY, JSON.stringify(nextCounts));
    } catch {
      // Keep the counter working if storage is unavailable.
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0D221A] border border-[#1F4536] rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#FAF8F5]">
        {/* Header */}
        <div className="p-4 border-b border-[#1A382C] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#143327] text-[#D4AF37] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FAF8F5]">المسبحة الإلكترونية الذكية</h3>
              <p className="text-xs text-[#D9CCA7]/70">تسبيح وأذكار ما بعد الصلاة باهتزاز لمسي</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#143327] text-[#D9CCA7] flex items-center justify-center hover:bg-[#1B4232] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Zikr Carousel Selectors */}
        <div className="p-3 bg-[#081812] border-b border-[#17382B] overflow-x-auto flex items-center gap-2">
          {AZKAR_LIST.map((z, idx) => (
            <button
              key={z.id}
              onClick={() => {
                setSelectedZikrIndex(idx);
                try {
                  localStorage.setItem(TASBIH_SELECTED_KEY, idx.toString());
                } catch {
                  // Keep selection working if storage is unavailable.
                }
                triggerHaptic('tap');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all ${
                selectedZikrIndex === idx
                  ? 'bg-[#184232] text-[#D4AF37] border border-[#D4AF37]/50 font-bold'
                  : 'bg-[#0E261D] text-[#D9CCA7]/70 hover:bg-[#133327]'
              }`}
            >
              {z.title}
            </button>
          ))}
        </div>

        {/* Central Display */}
        <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
          {/* Zikr text */}
          <div className="font-amiri text-xl text-[#F7F3EA] leading-relaxed mb-6 px-4 py-2 rounded-2xl bg-[#091C15] border border-[#183F2F] shadow-inner select-text">
            {currentZikr.text}
          </div>

          {/* Big Interactive Tap Counter Disk */}
          <div
            onClick={handleTap}
            className="relative w-52 h-52 rounded-full flex items-center justify-center cursor-pointer select-none active:scale-95 transition-transform shadow-2xl group"
            style={{
              background: 'radial-gradient(circle at 35% 35%, #1C4D3A 0%, #0D261C 70%, #07150F 100%)',
              boxShadow: '0 0 30px rgba(212,175,55,0.15), inset 0 2px 10px rgba(255,255,255,0.1)',
            }}
          >
            {/* Circular Progress Ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#153629"
                strokeWidth="6"
              />
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#D4AF37"
                strokeWidth="6"
                strokeDasharray={2 * Math.PI * 88}
                strokeDashoffset={(2 * Math.PI * 88) * (1 - progressRatio)}
                strokeLinecap="round"
                className="transition-all duration-150"
              />
            </svg>

            {/* Inner Rotated Decorative Square */}
            <div className="w-32 h-32 rounded-2xl bg-[#091F17] border border-[#D4AF37]/40 flex flex-col items-center justify-center shadow-lg group-hover:border-[#D4AF37] transition-colors">
              <span className="font-mono text-4xl font-extrabold text-[#FAF8F5] tabular-nums tracking-tight">
                {count}
              </span>
              <span className="text-[10px] text-[#D4AF37] mt-1 font-mono">
                الهدف: {currentZikr.target}
              </span>
            </div>
          </div>

          <span className="text-[11px] text-[#D9CCA7]/60 mt-4">
            انقر على القرص للتسبيح (يدعم الاهتزاز اللمسي)
          </span>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#1A382C] bg-[#0A1A14] flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-[#D9CCA7]/80">
            <Trophy className="w-4 h-4 text-[#D4AF37]" />
            <span>إجمالي التسبيحات:</span>
            <span className="font-mono font-bold text-[#E5C358]">{totalCompleted}</span>
          </div>

          <button
            onClick={handleReset}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#143327] hover:bg-[#1A4232] text-[#D9CCA7] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة التصفير</span>
          </button>
        </div>
      </div>
    </div>
  );
};
