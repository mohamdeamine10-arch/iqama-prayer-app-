import React from 'react';
import { Bell, BellOff, Sun, Moon, Sunrise, Sunset, Clock, Sparkles } from 'lucide-react';
import { PrayerId, PrayerItem } from '../types';

interface PrayerListProps {
  prayers: PrayerItem[];
  alarms: Record<PrayerId, boolean>;
  onToggleAlarm: (id: PrayerId) => void;
  onPrayerClick?: (prayer: PrayerItem) => void;
}

export const PrayerList: React.FC<PrayerListProps> = ({
  prayers,
  alarms,
  onToggleAlarm,
  onPrayerClick,
}) => {
  const getPrayerIcon = (id: PrayerId, status: string) => {
    const isGold = status === 'next';
    const colorClass = isGold ? 'text-[#D4AF37]' : 'text-[#D9CCA7]/80';

    switch (id) {
      case 'fajr':
        return <Sunrise className={`w-5 h-5 ${colorClass}`} />;
      case 'sunrise':
        return <Sun className="w-5 h-5 text-amber-300" />;
      case 'dhuhr':
        return <Sun className={`w-5 h-5 ${colorClass}`} />;
      case 'asr':
        return <Sun className={`w-5 h-5 ${colorClass}`} />;
      case 'maghrib':
        return <Sunset className={`w-5 h-5 ${colorClass}`} />;
      case 'isha':
        return <Moon className={`w-5 h-5 ${colorClass}`} />;
      default:
        return <Clock className={`w-5 h-5 ${colorClass}`} />;
    }
  };

  const getStatusBadge = (status: string, isPrayer: boolean) => {
    if (!isPrayer) {
      return (
        <span className="text-[11px] text-amber-400/80 font-medium">
          شروق الشمس
        </span>
      );
    }

    switch (status) {
      case 'next':
        return (
          <span className="text-[11px] font-semibold text-[#D4AF37] flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#D4AF37]" />
            القادمة
          </span>
        );
      case 'current':
        return (
          <span className="text-[11px] font-semibold text-emerald-400">
            الوقت الحالي
          </span>
        );
      case 'passed':
        return (
          <span className="text-[11px] text-[#D9CCA7]/40">
            مضت
          </span>
        );
      default:
        return (
          <span className="text-[11px] text-[#D9CCA7]/60">
            لاحقاً
          </span>
        );
    }
  };

  // Helper to render formatted time without broken line-wrapping of ص / م
  const renderFormattedTime = (formatted: string, isLarge: boolean = false) => {
    const parts = formatted.split(/[\s\u00A0]+/);
    const timeNum = parts[0];
    const ampm = parts[1];

    return (
      <span className="inline-flex items-baseline gap-1 whitespace-nowrap dir-ltr">
        <span className={isLarge ? "font-mono font-bold tracking-tight tabular-nums" : "font-mono font-medium tracking-tight tabular-nums"}>
          {timeNum}
        </span>
        {ampm && (
          <span className={`${isLarge ? "text-xs font-bold" : "text-[10px] font-semibold"} text-[#D4AF37] font-cairo`}>
            {ampm}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#D9CCA7]/80">
        <span className="font-semibold text-[#FAF8F5]">الصلوات الخمس والشروق</span>
        <span>الأذان · الإقامة</span>
      </div>

      <div className="divide-y divide-[#1A382C]/50 rounded-2xl bg-[#0D221A] border border-[#1F4536] overflow-hidden">
        {prayers.map((prayer) => {
          const isAlarmOn = alarms[prayer.id] ?? false;
          const isNext = prayer.status === 'next';
          const isCurrent = prayer.status === 'current';

          return (
            <div
              key={prayer.id}
              onClick={() => onPrayerClick && onPrayerClick(prayer)}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-3.5 transition-colors cursor-pointer ${
                isNext
                  ? 'bg-gradient-to-r from-[#173D2F] to-[#112B21] border-r-4 border-r-[#D4AF37]'
                  : isCurrent
                  ? 'bg-[#122A21] border-r-4 border-r-emerald-500'
                  : 'hover:bg-[#10271E]'
              }`}
            >
              {/* Left Zone: Icon & Name & Iqama */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 basis-[min(100%,14rem)]">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isNext
                      ? 'bg-[#1B4233] border border-[#D4AF37]/40'
                      : 'bg-[#091712] border border-[#193A2D]'
                  }`}
                >
                  {getPrayerIcon(prayer.id, prayer.status)}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-base font-bold whitespace-normal break-words ${
                        isNext ? 'text-[#FAF8F5]' : isCurrent ? 'text-emerald-300' : 'text-[#FAF8F5]/90'
                      }`}
                    >
                      {prayer.nameAr}
                    </span>
                    {getStatusBadge(prayer.status, prayer.isPrayer)}
                  </div>

                  {prayer.isPrayer ? (
                    <div className="text-[11px] text-[#D9CCA7]/70 flex items-center gap-1.5 mt-0.5 whitespace-normal break-words">
                      <span>الإقامة بعد {prayer.iqamaMinutes} دقيقة</span>
                      <span aria-hidden="true" className="text-[#D9CCA7]/40">·</span>
                      <span className="text-[#FAF8F5]/80 font-mono">
                        {renderFormattedTime(prayer.iqamaFormatted, false)}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#D9CCA7]/60 mt-0.5 whitespace-normal break-words">
                      وقت خروج صلاة الفجر
                    </div>
                  )}
                </div>
              </div>

              {/* Right Zone: Time & Alarm Toggle - strictly shrink-0 & non-breaking */}
              <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0 max-w-full sm:shrink-0 ml-auto" onClick={(e) => e.stopPropagation()}>
                <span
                  className={`text-base sm:text-lg font-bold min-w-0 ${
                    isNext
                      ? 'text-[#E5C358]'
                      : isCurrent
                      ? 'text-emerald-400'
                      : 'text-[#FAF8F5]'
                  }`}
                >
                  {renderFormattedTime(prayer.timeFormatted, true)}
                </span>

                {prayer.isPrayer ? (
                  <button
                    onClick={() => onToggleAlarm(prayer.id)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 shrink-0 ${
                      isAlarmOn
                        ? 'text-[#D4AF37] bg-[#173A2E] hover:bg-[#1E4A3B]'
                        : 'text-[#D9CCA7]/30 hover:text-[#D9CCA7]/60 hover:bg-[#122A21]'
                    }`}
                    title={isAlarmOn ? `كتم تنبيه صلاة ${prayer.nameAr}` : `تفعيل تنبيه صلاة ${prayer.nameAr}`}
                    aria-label={`تبديل تنبيه صلاة ${prayer.nameAr}`}
                  >
                    {isAlarmOn ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </button>
                ) : (
                  <div className="w-10 h-10 shrink-0" aria-hidden="true" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
