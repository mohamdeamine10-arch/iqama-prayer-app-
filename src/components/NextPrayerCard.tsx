import React from 'react';
import { Volume2, VolumeX, Sparkles, Clock, CheckCircle2 } from 'lucide-react';
import { HijriDateInfo, PrayerItem } from '../types';

interface NextPrayerCardProps {
  currentTime: Date;
  hijriDate: HijriDateInfo;
  gregorianDateString: string;
  nextPrayer: PrayerItem;
  countdown: { hours: number; minutes: number; seconds: number; text: string };
  progressRatio: number;
  isPlayingAudio: boolean;
  onPlayAdhanPreview: () => void;
  onStopAudio: () => void;
  isPrayerAlarmActive: boolean;
  onToggleAlarm: () => void;
  activeMuezzinName?: string;
  onOpenAdhanSelector?: () => void;
}

export const NextPrayerCard: React.FC<NextPrayerCardProps> = ({
  currentTime,
  hijriDate,
  gregorianDateString,
  nextPrayer,
  countdown,
  progressRatio,
  isPlayingAudio,
  onPlayAdhanPreview,
  onStopAudio,
  isPrayerAlarmActive,
  onToggleAlarm,
  activeMuezzinName,
  onOpenAdhanSelector,
}) => {
  // Pad with Western digits (0-9)
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();
  const timeString = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  // SVG arc calculation for 360 circle
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressRatio * circumference;

  const renderFormattedTime = (formatted: string, isLarge: boolean = false) => {
    const parts = formatted.split(/[\s\u00A0]+/);
    const timeNum = parts[0];
    const ampm = parts[1];

    return (
      <span className="inline-flex items-baseline gap-1 whitespace-nowrap dir-ltr">
        <span className={isLarge ? "font-mono font-extrabold tracking-tight tabular-nums" : "font-mono font-medium tracking-tight tabular-nums"}>
          {timeNum}
        </span>
        {ampm && (
          <span className={`${isLarge ? "text-sm font-bold" : "text-xs font-semibold"} text-[#D4AF37] font-cairo`}>
            {ampm}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#122F24] via-[#0E261D] to-[#0A1B14] border border-[#D4AF37]/25 p-4 sm:p-5 shadow-xl shadow-black/50 text-[#FAF8F5]">
      {/* Subtle Islamic geometric background watermark decoration */}
      <div
        className="absolute -top-12 -left-12 w-48 h-48 opacity-5 pointer-events-none rounded-full border-[12px] border-[#D4AF37]"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-16 -right-16 w-56 h-56 opacity-5 pointer-events-none rotate-45 border-[16px] border-[#D4AF37]"
        aria-hidden="true"
      />

      {/* Date Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-2.5 mb-3 border-b border-[#214D3D]/50 text-xs">
        <div className="flex items-center gap-1.5 text-[#E5C358] font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>{hijriDate.formatted}</span>
        </div>
        <div className="text-[#D9CCA7]/80 text-[11px]">{gregorianDateString}</div>
      </div>

      {/* Fixed side-by-side layout: next prayer opposite the live clock */}
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] sm:grid-cols-[minmax(0,1fr)_9rem] items-center gap-2.5 sm:gap-5">
        <div className="min-w-0 flex flex-col items-start text-right">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs tracking-wide text-[#D9CCA7]/90 font-medium">الصلاة القادمة</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight text-[#FAF8F5] mb-2">{nextPrayer.nameAr}</h2>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-4">
            <span className="text-xl sm:text-3xl font-bold text-[#E5C358]">{renderFormattedTime(nextPrayer.timeFormatted, true)}</span>
            <span className="text-xs text-[#D9CCA7]/75">(الإقامة {renderFormattedTime(nextPrayer.iqamaFormatted, false)})</span>
          </div>
          <div className="max-w-full flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-xl bg-[#081812]/80 border border-[#235342] px-2 py-2">
            <Clock className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span className="text-xs text-[#D9CCA7]/80">متبقي</span>
            <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums" dir="ltr">{countdown.text}</span>
          </div>
        </div>

        <div className="relative flex items-center justify-center justify-self-center">
          <svg className="w-28 h-28 sm:w-36 sm:h-36 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
            <circle cx="80" cy="80" r={radius} className="stroke-[#183D2F]" strokeWidth="7" fill="transparent" />
            <circle cx="80" cy="80" r={radius} className="stroke-[#D4AF37] transition-all duration-1000 ease-out" strokeWidth="7" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" fill="transparent" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] text-[#D9CCA7]/70">الوقت الآن</span>
            <span className="text-sm sm:text-xl font-bold font-mono text-[#FAF8F5] tabular-nums tracking-tight" dir="ltr">{timeString}</span>
            <span className="text-[11px] text-[#E5C358]">{Math.round(progressRatio * 100)}% انقضى</span>
          </div>
        </div>
      </div>

      {/* Consistent two-button row; the selected muezzin is a separate full-width control */}
      <div className="mt-4 pt-4 border-t border-[#214D3D]/50 space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={isPlayingAudio ? onStopAudio : onPlayAdhanPreview}
            className={`min-w-0 min-h-12 flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs sm:text-sm font-semibold transition-all ${
              isPlayingAudio ? 'bg-[#D4AF37] text-[#07130F] shadow-md shadow-[#D4AF37]/20' : 'bg-[#15382B] text-[#E5C358] border border-[#2A5D4B]'
            }`}
            aria-label={isPlayingAudio ? 'إيقاف صوت الأذان' : 'الاستماع لصوت الأذان'}
          >
            {isPlayingAudio ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
            <span className="truncate">{isPlayingAudio ? 'إيقاف الأذان' : 'سماع الأذان'}</span>
          </button>

          <button
            onClick={onToggleAlarm}
            className={`min-w-0 min-h-12 flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs sm:text-sm font-semibold transition-all ${
              isPrayerAlarmActive ? 'bg-[#15382B] text-emerald-400 border border-emerald-500/30' : 'bg-[#0E2017] text-[#D9CCA7]/70 border border-[#214D3D]'
            }`}
            aria-label={isPrayerAlarmActive ? 'التنبيه مفعّل لهذه الصلاة' : 'التنبيه ملغى لهذه الصلاة'}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{isPrayerAlarmActive ? 'التنبيه مفعّل' : 'تنبيه صامت'}</span>
          </button>
        </div>

        {activeMuezzinName && (
          <button
            onClick={onOpenAdhanSelector}
            className="w-full min-h-10 flex items-center justify-center gap-2 rounded-xl px-3 py-2 bg-[#091A13] border border-[#214D3D] text-xs text-[#D9CCA7] transition-colors hover:border-[#D4AF37]/50"
            title={`المؤذن الحالي: ${activeMuezzinName} (انقر للتغيير)`}
          >
            <span className="text-[#D4AF37]">المؤذن:</span>
            <span className="font-semibold">{activeMuezzinName}</span>
          </button>
        )}
      </div>
    </div>
  );
};
