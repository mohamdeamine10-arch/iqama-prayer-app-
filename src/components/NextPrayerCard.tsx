import React from 'react';
import { Volume2, VolumeX, CheckCircle2 } from 'lucide-react';
import { HijriDateInfo, PrayerItem } from '../types';

interface NextPrayerCardProps {
  cityName: string;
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
  cityName,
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
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeString = `${pad(currentTime.getHours())}:${pad(currentTime.getMinutes())}:${pad(currentTime.getSeconds())}`;
  const safeProgress = Math.max(0, Math.min(1, Number.isFinite(progressRatio) ? progressRatio : 0));
  const radius = 106;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - safeProgress);

  const renderFormattedTime = (formatted: string) => {
    const parts = formatted.trim().split(/[\s\u00A0]+/);
    return (
      <span className="inline-flex items-baseline gap-1 whitespace-nowrap" dir="ltr">
        <span className="font-mono font-bold tracking-tight tabular-nums">{parts[0]}</span>
        {parts[1] && <span className="text-sm font-semibold text-[#D4AF37]">{parts[1]}</span>}
      </span>
    );
  };

  return (
    <section
      dir="rtl"
      className="relative isolate overflow-hidden rounded-[2rem] border border-[#B99A45]/70 bg-[#06271C] px-3.5 py-4 text-[#F5F0DC] shadow-[0_14px_40px_rgba(0,0,0,0.34)] sm:px-5 sm:py-5"
      aria-label="بطاقة الصلاة القادمة"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_48%_48%,rgba(24,83,59,0.25),transparent_68%)]" />

      {/* One-line date and location strip, matching the reference image. */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 border-b border-[#28513F] pb-3 text-[10px] font-semibold sm:text-xs" dir="ltr">
        <div className="min-w-0 text-left text-[#E9DFC0]" dir="rtl">
          <span className="block truncate">{gregorianDateString}</span>
        </div>
        <div className="max-w-[5.5rem] truncate px-1 text-center text-sm font-bold text-[#F4E9C7] sm:max-w-[8rem] sm:text-base" dir="rtl">
          {cityName}
        </div>
        <div className="min-w-0 text-right text-[#E5C358]" dir="rtl">
          <span className="block truncate">{hijriDate.formatted}</span>
        </div>
      </div>

      {/* The live clock stays on the left and the next prayer stays opposite it. */}
      <div className="grid grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] items-center gap-1 py-5 sm:gap-4 sm:py-7" dir="ltr">
        <div className="flex min-w-0 items-center justify-center">
          <div className="relative aspect-square w-full max-w-[22rem]">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle cx="120" cy="120" r={radius} fill="none" stroke="#194B37" strokeWidth="9" />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#E5BD35"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center px-1 text-center" dir="rtl">
              <span className="mb-2 text-[clamp(1.15rem,4.6vw,1.725rem)] font-bold text-[#E8DDBD]">الوقت الآن</span>
              <span className="whitespace-nowrap font-mono text-[clamp(1.955rem,8.05vw,3.565rem)] font-semibold leading-none tracking-tight text-white tabular-nums" dir="ltr">
                {timeString}
              </span>
              <span className="mt-3 text-[clamp(1.035rem,4.25vw,1.495rem)] font-bold text-[#E5BD35]">
                انقضى {Math.round(safeProgress * 100)}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex w-full min-w-0 flex-col items-start text-right" dir="rtl">
          <span className="mb-2 text-[clamp(0.85rem,3.5vw,1.25rem)] font-semibold text-[#E8DDBD]">
            الصلاة القادمة
          </span>
          <h2 className="mb-3 max-w-full whitespace-nowrap text-[clamp(1.5rem,5.8vw,2.5rem)] font-extrabold leading-[1.15] text-white">
            {nextPrayer.nameAr}
          </h2>
          <div className="mb-3 text-[clamp(2rem,8.3vw,3.8rem)] font-bold leading-none text-[#E9C34D]">
            {renderFormattedTime(nextPrayer.timeFormatted)}
          </div>
          <div className="mb-1 text-[clamp(0.95rem,3.8vw,1.35rem)] font-semibold text-[#E8DDBD]">
            الإقامة:
          </div>
          <div className="mb-3 text-[clamp(1.35rem,5.5vw,2rem)] font-semibold leading-tight text-[#F3E8C8]">
            {renderFormattedTime(nextPrayer.iqamaFormatted)}
          </div>
          <div className="text-[clamp(0.95rem,3.8vw,1.3rem)] font-semibold text-[#E8DDBD]">
            متبقي:
          </div>
          <div className="mt-1 font-mono text-[clamp(1.35rem,5.5vw,2rem)] font-bold leading-tight text-[#16C99A] tabular-nums" dir="ltr">
            {countdown.text}
          </div>
        </div>
      </div>

      <div className="border-t border-[#28513F] pt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={isPlayingAudio ? onStopAudio : onPlayAdhanPreview}
            className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-3 text-xs font-bold transition-colors sm:text-sm ${
              isPlayingAudio
                ? 'border-[#E5BD35] bg-[#E5BD35] text-[#071A12]'
                : 'border-[#37684F] bg-[#103B2B] text-[#E9C34D]'
            }`}
            aria-label={isPlayingAudio ? 'إيقاف صوت الأذان' : 'الاستماع لصوت الأذان'}
          >
            {isPlayingAudio ? <VolumeX className="h-4 w-4 shrink-0" /> : <Volume2 className="h-4 w-4 shrink-0" />}
            <span className="truncate">{isPlayingAudio ? 'إيقاف الأذان' : 'سماع الأذان'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAlarm}
            className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-3 text-xs font-bold transition-colors sm:text-sm ${
              isPrayerAlarmActive
                ? 'border-emerald-500/40 bg-[#103B2B] text-[#16C99A]'
                : 'border-[#37684F] bg-[#0A2D20] text-[#D9CCA7]'
            }`}
            aria-label={isPrayerAlarmActive ? 'التنبيه مفعّل لهذه الصلاة' : 'التنبيه غير مفعّل لهذه الصلاة'}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{isPrayerAlarmActive ? 'التنبيه مفعّل' : 'تنبيه صامت'}</span>
          </button>
        </div>

        {activeMuezzinName && (
          <button
            type="button"
            onClick={onOpenAdhanSelector}
            className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#28513F] bg-[#08251A] px-3 py-2 text-xs text-[#E8DDBD] transition-colors hover:border-[#D4AF37]/60"
            title={`المؤذن الحالي: ${activeMuezzinName} (انقر للتغيير)`}
          >
            <span className="text-[#E5BD35]">المؤذن:</span>
            <span className="font-semibold">{activeMuezzinName}</span>
          </button>
        )}
      </div>
    </section>
  );
};
