import React from 'react';
import { MapPin, CalendarDays, Volume2, VolumeX, LayoutGrid } from 'lucide-react';
import { City } from '../types';
import { IqamaLogo } from './IqamaLogo';

interface HeaderProps {
  currentCity: City;
  customCoordsName: string | null;
  useGps: boolean;
  onOpenCitySelector: () => void;
  onOpenMonthlyCalendar: () => void;
  onOpenApkModal: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentCity,
  customCoordsName,
  useGps,
  onOpenCitySelector,
  onOpenMonthlyCalendar,
  onOpenApkModal,
  isMuted,
  onToggleMute,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#07130F]/95 backdrop-blur-md border-b border-[#1A382C] px-3 py-2.5">
      <div className="max-w-md mx-auto flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Brand with Distinctive Islamic Emblem */}
        <div className="shrink-0">
          <IqamaLogo size={36} showText={true} />
        </div>

        {/* Location Selector - clean, prominent, never truncated */}
        <button
          onClick={onOpenCitySelector}
          className="min-w-0 max-w-[150px] sm:max-w-[200px] flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-full bg-[#122A21] border border-[#214D3D] text-[#FAF8F5] text-xs font-semibold hover:border-[#D4AF37]/50 active:scale-95 transition-all shadow-sm group"
          title="تغيير المدينة أو تحديد الموقع الجغرافي"
          aria-label="تغيير المدينة أو تحديد الموقع الجغرافي"
        >
          <div className="flex items-center gap-1 min-w-0 truncate">
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${useGps ? 'text-[#34D399]' : 'text-[#D4AF37]'}`} />
            <span className="truncate text-xs font-bold text-[#FAF8F5]">
              {customCoordsName || currentCity.nameAr}
            </span>
          </div>
          <span className="text-[10px] text-[#D4AF37] shrink-0 group-hover:translate-y-0.5 transition-transform">▾</span>
        </button>

        {/* Quick Action Controls (Sound, Calendar, Android Widget) */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Sound Mute */}
          <button
            onClick={onToggleMute}
            className={`w-8 h-8 flex items-center justify-center rounded-xl transition-all ${
              isMuted
                ? 'text-red-400 bg-red-950/40 border border-red-700/50'
                : 'text-[#D9CCA7] hover:text-[#D4AF37] hover:bg-[#122A21]'
            }`}
            title={isMuted ? 'إلغاء كتم التنبيهات' : 'كتم أصوات التنبيهات'}
            aria-label="تبديل وضع الصوت"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Monthly Calendar */}
          <button
            onClick={onOpenMonthlyCalendar}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-[#D9CCA7] hover:text-[#D4AF37] hover:bg-[#122A21] active:scale-95 transition-all"
            title="تقويم مواقيت الشهر الكامل"
            aria-label="فتح جدول مواقيت الشهر الكامل"
          >
            <CalendarDays className="w-4 h-4" />
          </button>

          {/* Android Widget / APK Modal */}
          <button
            onClick={onOpenApkModal}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-[#D9CCA7] hover:text-[#D4AF37] hover:bg-[#122A21] active:scale-95 transition-all"
            title="ودجات أندرويد وتغليف APK"
            aria-label="ودجات أندرويد وتغليف APK"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
