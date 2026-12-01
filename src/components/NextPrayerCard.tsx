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

      {/* Main Focus: Digital Live Clock & Next Prayer Countdown */}
      <div className="grid grid-cols-1 min-[390px]:grid-cols-[minmax(0,1fr)_7rem] items-center gap-3 min-[390px]:gap-2">
        {/* Left Column: Prayer Details */}
        <div className="w-full min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs uppercase tracking-wider text-[#D9CCA7]/90 font-medium">
              الصلاة القادمة
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAF8F5] mb-1 break-words">
            {nextPrayer.nameAr}
          </h2>

          <div className="flex items-baseline gap-2 mb-3 flex-wrap">
            <span className="text-xl sm:text-2xl font-bold text-[#E5C358]">
              {renderFormattedTime(nextPrayer.timeFormatted, true)}
            </span>
            <span className="text-xs text-[#D9CCA7]/70 whitespace-normal">
              (الإقامة {renderFormattedTime(nextPrayer.iqamaFormatted, false)})
            </span>
          </div>

          {/* Countdown Pill Container */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#081812]/80 border border-[#235342]">
            <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[#D9CCA7]/80">متبقي:</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {countdown.text}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Circular Progress Ring & Live Seconds Clock */}
        <div className="relative flex items-center justify-center shrink-0 self-center mx-auto min-[390px]:mx-0">
          <svg className="w-28 h-28 min-[390px]:w-26 min-[390px]:h-26 sm:w-32 sm:h-32 -rotate-90" viewBox="0 0 160 160">
            {/* Background ring */}
            <circle
              cx="80"
              cy="80"
              r={radius}
              className="stroke-[#183D2F]"
              strokeWidth="7"
              fill="transparent"
            />
            {/* Progress ring */}
            <circle
              cx="80"
              cy="80"
              r={radius}
              className="stroke-[#D4AF37] transition-all duration-1000 ease-out"
              strokeWidth="7"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          {/* Centered Live Time */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] text-[#D9CCA7]/70">الوقت الآن</span>
            <span className="text-lg font-bold font-mono text-[#FAF8F5] tabular-nums tracking-tight">
              {timeString}
            </span>
            <span className="text-[10px] text-[#E5C358]">
              {Math.round(progressRatio * 100)}% انقضى
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Action Ribbon */}
      <div className="mt-3 pt-3 border-t border-[#214D3D]/50 grid grid-cols-2 gap-2 text-xs">
        <div className="col-span-1 flex flex-wrap items-center justify-center gap-1.5 min-w-0 max-w-full">
          {/* Sound Preview Button */}
          <button
            onClick={isPlayingAudio ? onStopAudio : onPlayAdhanPreview}
            className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-medium transition-all min-w-0 ${
              isPlayingAudio
                ? 'bg-[#D4AF37] text-[#07130F] font-bold shadow-md shadow-[#D4AF37]/30'
                : 'bg-[#15382B] text-[#E5C358] hover:bg-[#1C473A] border border-[#2A5D4B]'
            }`}
            aria-label={isPlayingAudio ? 'إيقاف صوت الأذان' : 'الاستماع لصوت الأذان'}
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-4 h-4 animate-pulse shrink-0" />
                <span>إيقاف الأذان</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>سماع الأذان</span>
              </>
            )}
          </button>

          {/* Active Muezzin Name Chip (Click to change) */}
          {activeMuezzinName && (
            <button
              onClick={onOpenAdhanSelector}
              className="px-2.5 py-2 rounded-xl bg-[#091A13] border border-[#214D3D] hover:border-[#D4AF37]/50 text-[11px] text-[#D9CCA7] whitespace-normal break-words max-w-full transition-colors"
              title={`المؤذن الحالي: ${activeMuezzinName} (انقر للتغيير)`}
            >
              {activeMuezzinName}
            </button>
          )}
        </div>

        {/* Individual Alarm Toggle */}
        <button
          onClick={onToggleAlarm}
          className={`col-span-1 justify-self-stretch justify-center flex items-center gap-1.5 px-2 py-2 rounded-xl font-medium transition-all ${
            isPrayerAlarmActive
              ? 'bg-[#15382B] text-emerald-400 border border-emerald-500/30'
              : 'bg-[#0E2017] text-[#D9CCA7]/60 border border-[#214D3D]'
          }`}
          aria-label={isPrayerAlarmActive ? 'التنبيه مفعّل لهذه الصلاة' : 'التنبيه ملغى لهذه الصلاة'}
        >
          <CheckCircle2 className={`w-3.5 h-3.5 ${isPrayerAlarmActive ? 'text-emerald-400' : 'text-[#D9CCA7]/40'}`} />
          <span>{isPrayerAlarmActive ? 'التنبيه مفعّل' : 'تنبيه صامت'}</span>
        </button>
      </div>
    </div>
  );
};
