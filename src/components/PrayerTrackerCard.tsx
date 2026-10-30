import React from 'react';
import { CheckCircle2, Circle, Flame, Award, Share2 } from 'lucide-react';
import { PrayerId } from '../types';
import { triggerHaptic } from '../utils/audioNotification';

interface PrayerTrackerCardProps {
  todayPrayerLogs: Partial<Record<PrayerId, boolean>>;
  onTogglePrayerCompleted: (id: PrayerId) => void;
  onShareCard: () => void;
}

export const PrayerTrackerCard: React.FC<PrayerTrackerCardProps> = ({
  todayPrayerLogs,
  onTogglePrayerCompleted,
  onShareCard,
}) => {
  const prayers: { id: PrayerId; name: string }[] = [
    { id: 'fajr', name: 'الفجر' },
    { id: 'dhuhr', name: 'الظهر' },
    { id: 'asr', name: 'العصر' },
    { id: 'maghrib', name: 'المغرب' },
    { id: 'isha', name: 'العشاء' },
  ];

  const completedCount = prayers.filter((p) => todayPrayerLogs[p.id]).length;
  const progressPercent = Math.round((completedCount / 5) * 100);

  const handleToggle = (id: PrayerId) => {
    triggerHaptic('tap');
    onTogglePrayerCompleted(id);
  };

  return (
    <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] text-[#FAF8F5] space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#143327] text-[#D4AF37] flex items-center justify-center">
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#FAF8F5]">سجل المحافظة على الصلوات الخمس</h4>
            <span className="text-[11px] text-[#D9CCA7]/70">
              أتممت اليوم {completedCount} من 5 صلوات ({progressPercent}%)
            </span>
          </div>
        </div>

        <button
          onClick={onShareCard}
          className="p-2 rounded-xl bg-[#143327] text-[#D4AF37] hover:bg-[#1A4232] transition-colors"
          title="مشاركة جدول صلوات اليوم"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 rounded-full bg-[#081812] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Daily 5 Prayer Tap Badges */}
      <div className="grid grid-cols-5 gap-1.5 pt-1">
        {prayers.map((prayer) => {
          const isDone = !!todayPrayerLogs[prayer.id];

          return (
            <button
              key={prayer.id}
              onClick={() => handleToggle(prayer.id)}
              className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                isDone
                  ? 'bg-gradient-to-b from-[#184232] to-[#102D22] border border-emerald-500/60 text-emerald-300 shadow-sm'
                  : 'bg-[#081812] border border-[#173B2E] text-[#D9CCA7]/60 hover:border-[#D4AF37]/40'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-[#D9CCA7]/30 shrink-0" />
              )}
              <span className={`text-[11px] font-bold ${isDone ? 'text-white' : ''}`}>
                {prayer.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
