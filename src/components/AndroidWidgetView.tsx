import React, { useState } from 'react';
import { Sparkles, Clock, Volume2, VolumeX, Smartphone, Check, Copy, Code, Layers } from 'lucide-react';
import { HijriDateInfo, PrayerItem } from '../types';
import { triggerHaptic } from '../utils/audioNotification';

interface AndroidWidgetViewProps {
  currentTime: Date;
  hijriDate: HijriDateInfo;
  nextPrayer: PrayerItem;
  countdown: { hours: number; minutes: number; seconds: number; text: string };
  progressRatio: number;
  isSilentActive: boolean;
  mosqueName: string | null;
  isPlayingAudio: boolean;
  onToggleAdhan: () => void;
}

export const AndroidWidgetView: React.FC<AndroidWidgetViewProps> = ({
  currentTime,
  hijriDate,
  nextPrayer,
  countdown,
  progressRatio,
  isSilentActive,
  mosqueName,
  isPlayingAudio,
  onToggleAdhan,
}) => {
  const [widgetSize, setWidgetSize] = useState<'circular' | 'expanded' | 'minimal'>('circular');
  const [widgetTheme, setWidgetTheme] = useState<'emerald' | 'dark' | 'gold'>('emerald');
  const [copiedCode, setCopiedCode] = useState(false);

  const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
  const timeStr = `${pad(currentTime.getHours())}:${pad(currentTime.getMinutes())}:${pad(currentTime.getSeconds())}`;

  const radius = 95;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressRatio * circumference;

  const handleCopyCode = () => {
    const code = `<!-- Android AppWidget Layout: res/layout/widget_iqama_circular.xml -->
<RelativeLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:padding="8dp">

    <!-- Outer Circular Frame -->
    <ImageView
        android:id="@+id/widget_circle_bg"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:src="@drawable/bg_widget_emerald_circle" />

    <!-- Inner Rotated Square -->
    <ImageView
        android:id="@+id/widget_inner_square"
        android:layout_width="160dp"
        android:layout_height="160dp"
        android:layout_centerInParent="true"
        android:src="@drawable/bg_widget_gold_square" />

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_centerInParent="true"
        android:gravity="center"
        android:orientation="vertical">

        <TextView
            android:id="@+id/tv_prayer_name"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="${nextPrayer.nameAr}"
            android:textColor="#FAF8F5"
            android:textSize="20sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tv_countdown"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="${countdown.text}"
            android:textColor="#E5C358"
            android:textSize="16sp"
            android:fontFamily="monospace" />

        <TextView
            android:id="@+id/tv_hijri"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="${hijriDate.formatted}"
            android:textColor="#D9CCA7"
            android:textSize="10sp" />
    </LinearLayout>
</RelativeLayout>`;

    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    triggerHaptic('tap');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4 text-xs">
      <div className="flex items-center justify-between pb-1">
        <div>
          <h3 className="text-base font-bold text-[#FAF8F5]">ودجة أندرويد الدائرية (Home Widget)</h3>
          <p className="text-[11px] text-[#D9CCA7]/70">ودجة الشاشة الرئيسية الدائرية مع المربع الإسلامي المتطابق</p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-[#183B2E] text-[#D4AF37] font-mono">2x2 Widget</span>
      </div>

      {/* Interactive Widget Display Canvas */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#0B2117] via-[#071610] to-[#040C08] border border-[#1F4536] p-6 shadow-2xl flex flex-col items-center justify-center overflow-hidden">
        {/* Subtle Smartphone Home Wallpaper Simulation backdrop */}
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:16px_16px]" />

        {/* Status Chip */}
        <div className="relative z-10 mb-4 flex flex-wrap items-center justify-center gap-2 max-w-full text-center">
          {isSilentActive ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[11px]">
              <VolumeX className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>وضع المسجد الصامت مفعّل ({mosqueName || 'المسجد'})</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E291F] border border-[#D4AF37]/30 text-[#E5C358] text-[11px]">
              <Sparkles className="w-3 h-3 text-[#D4AF37]" />
              <span>ودجة حية متصلة بمواقيت الصلاة</span>
            </div>
          )}
        </div>

        {/* THE CIRCULAR WIDGET WITH INNER SQUARE */}
        <div
          className={`relative flex items-center justify-center select-none transition-all duration-300 ${
            widgetSize === 'circular'
              ? 'w-64 h-64'
              : widgetSize === 'expanded'
              ? 'w-72 h-72'
              : 'w-56 h-56'
          }`}
        >
          {/* 1. Outer Circular Ring with Progress Arc */}
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 220 220">
            <defs>
              <linearGradient id="widgetGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F9F1D8" />
                <stop offset="50%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#AA821C" />
              </linearGradient>

              <linearGradient id="widgetBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#15382B" />
                <stop offset="100%" stopColor="#081A12" />
              </linearGradient>
            </defs>

            {/* Circular Base Disk */}
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="url(#widgetBgGrad)"
              stroke="#1D4A39"
              strokeWidth="4"
              className="drop-shadow-lg"
            />

            {/* Subtle Circular Radial Tick Marks */}
            <circle
              cx="110"
              cy="110"
              r={radius - 6}
              fill="none"
              stroke="#D4AF37"
              strokeWidth="1"
              strokeDasharray="2 10"
              opacity="0.35"
            />

            {/* Progress Arc */}
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="url(#widgetGoldGrad)"
              strokeWidth="5"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* 2. Inner Rotated Decorative Square (المربع الذي بداخل الدائرة مثل الشاشة الرئيسية) */}
          <div
            className={`absolute flex items-center justify-center border transition-all ${
              widgetTheme === 'emerald'
                ? 'bg-gradient-to-br from-[#123628] to-[#0A1F16] border-[#D4AF37]/50 shadow-xl'
                : widgetTheme === 'dark'
                ? 'bg-[#06110D] border-[#D4AF37]/70 shadow-2xl'
                : 'bg-gradient-to-br from-[#1E4D3B] to-[#123628] border-[#E5C358]'
            } ${
              widgetSize === 'circular'
                ? 'w-40 h-40 rounded-2xl'
                : widgetSize === 'expanded'
                ? 'w-48 h-48 rounded-3xl'
                : 'w-36 h-36 rounded-xl'
            }`}
            style={{
              boxShadow: 'inset 0 0 15px rgba(0,0,0,0.6), 0 4px 20px rgba(0,0,0,0.5)',
            }}
          >
            {/* Subtle Inner Filigree border */}
            <div className="absolute inset-1.5 rounded-xl border border-[#D4AF37]/20 pointer-events-none" />

            {/* Central Content Inside the Square */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center p-2 sm:p-3 leading-snug w-full min-w-0 max-w-full break-words">
              {/* Prayer Name */}
              <span className="text-xs text-[#D9CCA7]/80 font-medium">الصلاة القادمة</span>
              <h4 className="text-lg sm:text-2xl font-extrabold text-[#FAF8F5] my-0.5 tracking-tight font-serif max-w-full break-words">
                {nextPrayer.nameAr}
              </h4>

              {/* Time */}
              <div className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums max-w-full break-words">
                {nextPrayer.timeFormatted}
              </div>

              {/* Countdown Pill */}
              <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-[#071812]/90 border border-[#214D3D] text-[11px] font-mono font-bold text-emerald-400 tabular-nums max-w-full break-words">
                {countdown.text}
              </div>

              {/* Hijri Date */}
              <span className="text-xs text-[#D9CCA7]/60 mt-1.5 whitespace-normal break-words max-w-full">
                {hijriDate.day} {hijriDate.monthNameAr} {hijriDate.year} هـ
              </span>
            </div>
          </div>

          {/* Quick Sound Button On Widget */}
          <button
            onClick={onToggleAdhan}
            className={`absolute bottom-2 right-2 w-8 h-8 rounded-full flex items-center justify-center z-20 transition-all ${
              isPlayingAudio
                ? 'bg-[#D4AF37] text-[#07130F] shadow-lg animate-pulse'
                : 'bg-[#0E2D22] text-[#D4AF37] border border-[#D4AF37]/40 hover:bg-[#164232]'
            }`}
            title="سماع الأذان مباشرة من الودجة"
          >
            {isPlayingAudio ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {/* Live Seconds Indicator */}
          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#081C14] border border-[#194031] text-[9px] font-mono text-[#D9CCA7]/70 z-20 tabular-nums">
            {timeStr}
          </div>
        </div>

        {/* Caption */}
        <p className="mt-4 text-[11px] text-[#D9CCA7]/70 text-center">
          هذه الودجة تعرض الوقت المتبقي وتحديثات الصلاة مباشرة وتتفاعل مع وضع المسجد الصامت تلقائياً.
        </p>
      </div>

      {/* Widget Customization Controls */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <h4 className="font-bold text-sm text-[#E5C358] flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-[#D4AF37]" />
          <span>تخصيص شكل ومقاس الودجة</span>
        </h4>

        {/* Size Selection */}
        <div className="space-y-1">
          <span className="text-[#FAF8F5] block">مقاس الودجة:</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'circular', label: 'دائرية متوازنة (2x2)' },
              { id: 'expanded', label: 'كبيرة بارزة (3x3)' },
              { id: 'minimal', label: 'مدمجة صغيرة (2x1)' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setWidgetSize(s.id as any)}
                className={`py-2 px-1 rounded-xl text-center transition-all ${
                  widgetSize === s.id
                    ? 'bg-[#184232] text-[#D4AF37] border border-[#D4AF37]/50 font-bold'
                    : 'bg-[#081812] border border-[#173B2E] text-[#D9CCA7]/70'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme Selection */}
        <div className="space-y-1 pt-2 border-t border-[#17382B]">
          <span className="text-[#FAF8F5] block">سمة ألوان الودجة:</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'emerald', label: 'الزمردي الملكي' },
              { id: 'dark', label: 'الأسود الليلي' },
              { id: 'gold', label: 'الذهبي الفاخر' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setWidgetTheme(t.id as any)}
                className={`py-1.5 rounded-xl font-medium transition-all ${
                  widgetTheme === t.id
                    ? 'bg-[#D4AF37] text-[#07130F] font-bold'
                    : 'bg-[#081812] border border-[#173B2E] text-[#D9CCA7]/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Code Export For APK Developers */}
      <div className="p-4 rounded-3xl bg-[#081812] border border-[#1A3F30] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[#E5C358] font-bold">
            <Code className="w-4 h-4 text-[#D4AF37]" />
            <span>كود الودجة لتطبيق أندرويد الأصلي (AppWidget XML)</span>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'تم النسخ' : 'نسخ الكود'}</span>
          </button>
        </div>

        <p className="text-[11px] text-[#D9CCA7]/70">
          عند بناء ملف الـ APK عبر Capacitor أو Android Studio، يمكنك تضمين هذا الـ Layout في مجلد <code>res/layout/</code> ليحصل المستخدم على هذه الودجة الدائرية على شاشة هاتفه الرئيسية فور التثبيت!
        </p>
      </div>
    </div>
  );
};
