import React, { useState } from 'react';
import { X, Calendar, ChevronRight, ChevronLeft, Printer } from 'lucide-react';
import { CalculationMethod, City } from '../types';
import { calculateDayPrayerTimes, formatPrayerTime } from '../utils/prayerEngine';
import { getHijriDate } from '../utils/hijriCalendar';

interface MonthlyCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  city: City;
  method: CalculationMethod;
  asrMethod: 'standard' | 'hanafi';
  hijriOffset: number;
  timeFormat: '12h' | '24h';
}

export const MonthlyCalendarModal: React.FC<MonthlyCalendarModalProps> = ({
  isOpen,
  onClose,
  city,
  method,
  asrMethod,
  hijriOffset,
  timeFormat,
}) => {
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  if (!isOpen) return null;

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth(); // 0-indexed

  // Days in month
  const totalDays = new Date(year, month + 1, 0).getDate();
  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);

  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const handlePrevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1));
  };

  const handlePrint = () => {
    const styleId = 'iqama-calendar-print-style';
    let style = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          body * { visibility: hidden !important; }
          #monthly-prayer-calendar-print, #monthly-prayer-calendar-print * { visibility: visible !important; }
          #monthly-prayer-calendar-print { position: absolute !important; inset: 0 !important; width: 100% !important; max-width: none !important; max-height: none !important; overflow: visible !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; background: #fff !important; color: #111 !important; }
          #monthly-prayer-calendar-print * { color: #111 !important; background: transparent !important; border-color: #bbb !important; }
          #monthly-prayer-calendar-print > div { max-height: none !important; height: auto !important; overflow: visible !important; }
          #monthly-prayer-calendar-print > div > div:last-child { overflow: visible !important; height: auto !important; }
          #monthly-prayer-calendar-print .flex-1 { overflow: visible !important; height: auto !important; }
          #monthly-prayer-calendar-print .no-print { display: none !important; }
          #monthly-prayer-calendar-print table { width: 100% !important; border-collapse: collapse !important; }
          #monthly-prayer-calendar-print th, #monthly-prayer-calendar-print td { padding: 5px !important; border: 1px solid #bbb !important; font-size: 10pt !important; }
          #monthly-prayer-calendar-print thead { display: table-header-group !important; }
          #monthly-prayer-calendar-print tr { break-inside: avoid !important; }
        }
      `;
      document.head.appendChild(style);
    }
    const nativePrint = (window as any).AndroidNative?.printCurrentPage;
    if (typeof nativePrint === 'function') nativePrint.call((window as any).AndroidNative);
    else window.print();
  };

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  return (
    <div id="monthly-prayer-calendar-print" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#0D221A] border border-[#1F4536] rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#1A382C] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#143327] text-[#D4AF37] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FAF8F5]">تقويم مواقيت الصلاة الشهري</h3>
              <p className="text-xs text-[#D9CCA7]/70">
                {city.nameAr} · طريقة {method.nameAr}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 no-print">
            <button
              onClick={handlePrint}
              className="p-2 rounded-lg bg-[#143327] text-[#D9CCA7] hover:text-[#FAF8F5] transition-colors"
              title="طباعة الجدول"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#143327] text-[#D9CCA7] flex items-center justify-center hover:bg-[#1B4232] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="px-4 py-2.5 bg-[#091812] border-b border-[#1A382C] flex items-center justify-between no-print">
          <button
            onClick={handlePrevMonth}
            className="flex items-center gap-1 text-xs text-[#D9CCA7] hover:text-[#D4AF37] px-2 py-1 rounded"
          >
            <ChevronRight className="w-4 h-4" />
            <span>الشهر السابق</span>
          </button>

          <span className="text-sm font-bold text-[#FAF8F5]">
            {monthNamesAr[month]} {year}
          </span>

          <button
            onClick={handleNextMonth}
            className="flex items-center gap-1 text-xs text-[#D9CCA7] hover:text-[#D4AF37] px-2 py-1 rounded"
          >
            <span>الشهر التالي</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-y-auto overflow-x-auto p-2">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-[#122A21] text-[#D9CCA7] text-[11px] font-semibold border-b border-[#1A382C]">
                <th className="p-2">اليوم</th>
                <th className="p-2">الهجري</th>
                <th className="p-2">الفجر</th>
                <th className="p-2">الشروق</th>
                <th className="p-2">الظهر</th>
                <th className="p-2">العصر</th>
                <th className="p-2">المغرب</th>
                <th className="p-2">العشاء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17382B]/40 font-mono">
              {daysArray.map((dayNum) => {
                const date = new Date(year, month, dayNum);
                const isToday = isCurrentMonth && today.getDate() === dayNum;
                // Calculate timezone offset in hours
                const tzOffsetHours = -date.getTimezoneOffset() / 60;
                const times = calculateDayPrayerTimes(date, city.lat, city.lng, tzOffsetHours, method, asrMethod);
                const hijri = getHijriDate(date, hijriOffset);
                const is12h = timeFormat === '12h';

                return (
                  <tr
                    key={dayNum}
                    className={`transition-colors ${
                      isToday
                        ? 'bg-[#184232] font-bold text-[#E5C358]'
                        : 'hover:bg-[#10271E] text-[#FAF8F5]'
                    }`}
                  >
                    <td className="p-2 font-cairo">
                      {dayNum} {isToday && <span className="text-[10px] text-emerald-400 font-bold">(اليوم)</span>}
                    </td>
                    <td className="p-2 text-[11px] font-cairo text-[#D9CCA7]/80">
                      {hijri.day} {hijri.monthNameAr}
                    </td>
                    <td className="p-2 whitespace-nowrap">{formatPrayerTime(times.fajr, is12h)}</td>
                    <td className="p-2 whitespace-nowrap text-amber-300/80">{formatPrayerTime(times.sunrise, is12h)}</td>
                    <td className="p-2 whitespace-nowrap">{formatPrayerTime(times.dhuhr, is12h)}</td>
                    <td className="p-2 whitespace-nowrap">{formatPrayerTime(times.asr, is12h)}</td>
                    <td className="p-2 whitespace-nowrap">{formatPrayerTime(times.maghrib, is12h)}</td>
                    <td className="p-2 whitespace-nowrap">{formatPrayerTime(times.isha, is12h)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
