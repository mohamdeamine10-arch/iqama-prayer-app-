import React, { useState, useEffect } from 'react';
import {
  Settings,
  Bell,
  Volume2,
  VolumeX,
  Clock,
  Calendar,
  Smartphone,
  Check,
  Play,
  Pause,
  Sliders,
  ShieldCheck,
  Vibrate,
  Sparkles,
  MapPin,
  Trash2,
} from 'lucide-react';
import { AdhanSoundType, AsrJuristicMethod, PrayerId, UserPreferences } from '../types';
import { CALCULATION_METHODS } from '../utils/prayerEngine';
import { findMuezzinById, normalizeMuezzinId } from '../data/adhanMuezzins';
import {
  playAdhanByType,
  requestNotificationPermission,
  stopAnyActiveAudio,
  triggerHaptic,
  subscribeAudioState,
  playIqamaAudio,
} from '../utils/audioNotification';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (newPrefs: UserPreferences) => void;
  onOpenCitySelector: () => void;
  onOpenAdhanModal: (prayerId?: PrayerId | null) => void;
  currentCountryName: string;
  recommendedMethodId: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  onOpenCitySelector,
  onOpenAdhanModal,
  currentCountryName,
  recommendedMethodId,
}) => {
  const [playingSoundId, setPlayingSoundId] = useState<AdhanSoundType | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  useEffect(() => {
    const unsubscribe = subscribeAudioState((isPlaying, sound) => {
      setPlayingSoundId(isPlaying ? sound : null);
    });
    return unsubscribe;
  }, []);

  const handleToggleSoundTest = async (sound: AdhanSoundType) => {
    const normalized = normalizeMuezzinId(sound);
    if (playingSoundId === normalized || playingSoundId === sound) {
      stopAnyActiveAudio();
      return;
    }
    triggerHaptic('tap');
    await playAdhanByType(normalized, preferences.customAdhanAudio?.dataUrl, preferences.adhanVolume ?? 100);
  };

  const handleIqamaPreview = async () => {
    try {
      triggerHaptic('tap');
      await playIqamaAudio();
    } catch {
      setPermissionStatus((current) => current);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermissionStatus(Notification.permission);
    }
    onUpdatePreferences({
      ...preferences,
      notificationEnabled: granted,
    });
  };

  const updateIqamaOffset = (prayerId: PrayerId, minutes: number) => {
    onUpdatePreferences({
      ...preferences,
      iqamaOffsets: {
        ...preferences.iqamaOffsets,
        [prayerId]: Math.max(0, Math.min(60, minutes)),
      },
    });
  };

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4 text-xs">
      <div className="flex items-center justify-between pb-1">
        <h3 className="text-base font-bold text-[#FAF8F5]">إعدادات التطبيق والمواقيت</h3>
        <span className="text-xs text-[#D9CCA7]/60">إقامة v1.2</span>
      </div>

      {/* 2. Calculation Method & Auto-Country Selection */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#E5C358]">
            <Sliders className="w-4 h-4 text-[#D4AF37]" />
            <span>طريقة حساب مواقيت الصلاة</span>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-[#FAF8F5]">
            <span>التحديد التلقائي بحسب الدولة</span>
            <input
              type="checkbox"
              checked={preferences.autoMethodSelection}
              onChange={(e) => {
                const auto = e.target.checked;
                onUpdatePreferences({
                  ...preferences,
                  autoMethodSelection: auto,
                  methodId: auto ? recommendedMethodId : preferences.methodId,
                });
              }}
              className="w-4 h-4 accent-[#D4AF37]"
            />
          </label>
        </div>

        {preferences.autoMethodSelection && (
          <div className="p-2.5 rounded-xl bg-[#091A13] border border-emerald-500/30 flex items-center gap-2 text-[11px] text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span>
              تم اختيار طريقة الحساب المعتمدة تلقائياً لـ <strong>{currentCountryName}</strong>
            </span>
          </div>
        )}

        <div className="space-y-1.5 pt-1">
          {CALCULATION_METHODS.map((method) => {
            const isSelected = preferences.methodId === method.id;
            const isRecommended = method.id === recommendedMethodId;

            return (
              <button
                key={method.id}
                onClick={() =>
                  onUpdatePreferences({
                    ...preferences,
                    methodId: method.id,
                    autoMethodSelection: false, // user manually chose
                  })
                }
                className={`w-full p-2.5 rounded-xl text-right transition-all flex items-start justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#15382B] border border-[#D4AF37]/50 text-[#FAF8F5]'
                    : 'hover:bg-[#10271E] text-[#D9CCA7]/80 border border-transparent'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs block ${isSelected ? 'font-bold text-[#E5C358]' : ''}`}>
                      {method.nameAr}
                    </span>
                    {isRecommended && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-600/30">
                        موصى بها لدولتك
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[#D9CCA7]/60 block mt-0.5">
                    {method.description}
                  </span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Real Working Adhan Sounds & Previews */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#E5C358]">
            <Volume2 className="w-4 h-4 text-[#D4AF37]" />
            <span>صوت الأذان والمؤذنين</span>
          </div>
          <span className="text-[10px] text-emerald-400">32 مؤذن وصيغة معتمدة ✓</span>
        </div>

        {/* Global Adhan volume */}
        <div className="p-3 rounded-2xl bg-[#091A13] border border-[#1A382D] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="adhan-volume" className="text-xs font-bold text-[#FAF8F5]">مستوى صوت الأذان العام</label>
            <span className="text-xs font-extrabold text-[#E5C358] tabular-nums">{Math.max(0, Math.min(100, preferences.adhanVolume ?? 100))}%</span>
          </div>
          <input id="adhan-volume" type="range" min="0" max="100" step="1"
            value={Math.max(0, Math.min(100, preferences.adhanVolume ?? 100))}
            onChange={(e) => onUpdatePreferences({ ...preferences, adhanVolume: Number(e.target.value) })}
            className="w-full accent-[#D4AF37] cursor-pointer" aria-label="مستوى صوت الأذان" />
          <div className="flex justify-between text-[10px] text-[#D9CCA7]/60"><span>0%</span><span>100%</span></div>
        </div>

        {/* Current Active Adhan Card */}
        <div className="p-3.5 rounded-2xl bg-[#091A13] border border-[#D4AF37]/40 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] text-[#D9CCA7]/70 block">صوت الأذان العام الحالي:</span>
              <span className="text-sm font-extrabold text-[#FAF8F5] block truncate mt-0.5">
                {preferences.adhanSound === 'custom'
                  ? preferences.customAdhanAudio?.name || 'ملف صوتي خاص من الهاتف'
                  : findMuezzinById(preferences.adhanSound)?.nameAr || 'المسجد الحرام بمكة'}
              </span>
              <span className="text-[10px] text-[#D4AF37] block mt-0.5">
                {preferences.adhanSound === 'custom'
                  ? 'ملف من ذاكرة الجهاز'
                  : findMuezzinById(preferences.adhanSound)?.subTitle || 'تسجيل نقي أصيل'}
              </span>
            </div>

            {/* Test Play/Stop button */}
            <button
              onClick={() => handleToggleSoundTest(preferences.adhanSound)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                playingSoundId === normalizeMuezzinId(preferences.adhanSound)
                  ? 'bg-[#D4AF37] text-[#07130F] shadow-md shadow-[#D4AF37]/30 animate-pulse'
                  : 'bg-[#15382B] text-[#E5C358] border border-[#265342] hover:bg-[#1E4A3B]'
              }`}
            >
              {playingSoundId === normalizeMuezzinId(preferences.adhanSound) ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>إيقاف</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>استماع</span>
                </>
              )}
            </button>
          </div>

          {/* Change General Adhan Button */}
          <button
            onClick={() => onOpenAdhanModal(null)}
            className="w-full py-2.5 px-3 rounded-xl bg-[#143327] border border-[#2B604C] hover:border-[#D4AF37] text-[#FAF8F5] font-bold text-xs flex items-center justify-between active:scale-95 transition-all shadow-sm"
          >
            <span>اختيار من قائمة المؤذنين المعتمدة (32 مؤذن)...</span>
            <span className="text-[#D4AF37] font-bold">تغيير ←</span>
          </button>
        </div>

        {/* Fajr Specific Adhan Option */}
        <div className="p-3 rounded-2xl bg-[#081812] border border-[#1A382D] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#FAF8F5] block">أذان صلاة الفجر:</span>
            <span className="text-[11px] text-[#D9CCA7]/80 block truncate">
              {preferences.prayerAdhans?.fajr
                ? findMuezzinById(preferences.prayerAdhans.fajr)?.nameAr || 'صوت مخصص للفجر'
                : 'نفس أذان باقي الصلوات (أو اختر صيغة فجر خاصة)'}
            </span>
          </div>

          <button
            onClick={() => onOpenAdhanModal('fajr')}
            className="px-3 py-1.5 rounded-xl bg-[#122A21] border border-[#214D3D] text-[#E5C358] hover:border-[#D4AF37]/50 text-xs font-bold shrink-0 active:scale-95 transition-all"
          >
            {preferences.prayerAdhans?.fajr ? 'تعديل' : 'تخصيص الفجر'}
          </button>
        </div>

        {/* Quick Presets: Quiet / Chime / Beep */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <button
            onClick={() => onUpdatePreferences({ ...preferences, adhanSound: 'silent' })}
            className={`p-2 rounded-xl text-center border transition-all ${
              preferences.adhanSound === 'silent'
                ? 'bg-[#15382B] border-[#D4AF37] text-[#E5C358] font-bold'
                : 'bg-[#091712] border-[#18382B] text-[#D9CCA7]/70 hover:bg-[#10271E]'
            }`}
          >
            <VolumeX className="w-3.5 h-3.5 mx-auto mb-1 text-red-400/80" />
            <span className="text-[10px] block">صامت (اهتزاز)</span>
          </button>

          <button
            onClick={() => onUpdatePreferences({ ...preferences, adhanSound: 'chime' })}
            className={`p-2 rounded-xl text-center border transition-all ${
              preferences.adhanSound === 'chime'
                ? 'bg-[#15382B] border-[#D4AF37] text-[#E5C358] font-bold'
                : 'bg-[#091712] border-[#18382B] text-[#D9CCA7]/70 hover:bg-[#10271E]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 mx-auto mb-1 text-[#D4AF37]" />
            <span className="text-[10px] block">جرس إسلامي</span>
          </button>

          <button
            onClick={() => onUpdatePreferences({ ...preferences, adhanSound: 'beep' })}
            className={`p-2 rounded-xl text-center border transition-all ${
              preferences.adhanSound === 'beep'
                ? 'bg-[#15382B] border-[#D4AF37] text-[#E5C358] font-bold'
                : 'bg-[#091712] border-[#18382B] text-[#D9CCA7]/70 hover:bg-[#10271E]'
            }`}
          >
            <Bell className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-400" />
            <span className="text-[10px] block">تنبيه رقمي</span>
          </button>
        </div>

        {/* Advance Reminder Minutes */}
        <div className="pt-2 border-t border-[#17382B]/60 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[#FAF8F5]">التنبيه المبكر قبل الأذان:</span>
            <span className="font-bold text-[#E5C358]">
              {preferences.advanceReminderMinutes === 0
                ? 'عند دخول الوقت فقط'
                : `قبل ${preferences.advanceReminderMinutes} دقائق`}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 5, 10, 15].map((mins) => (
              <button
                key={mins}
                onClick={() => onUpdatePreferences({ ...preferences, advanceReminderMinutes: mins })}
                className={`py-1.5 rounded-lg text-center font-medium transition-all ${
                  preferences.advanceReminderMinutes === mins
                    ? 'bg-[#D4AF37] text-[#07130F] font-bold'
                    : 'bg-[#081812] border border-[#173B2E] text-[#D9CCA7]/70'
                }`}
              >
                {mins === 0 ? 'بدون' : `${mins} د`}
              </button>
            ))}
          </div>
        </div>

        {/* Stop the active Adhan using phone motion */}
        <div className="pt-3 border-t border-[#17382B]/60 space-y-3">
          <div className="text-xs font-bold text-[#E5C358]">إيقاف الأذان بحركة الهاتف</div>
          <div className="flex items-center justify-between gap-3"><div><div className="text-[#FAF8F5]">قلب الهاتف على وجهه</div><div className="text-[10px] text-[#D9CCA7]/60 mt-1">يوقف الأذان الجاري عند وضع الهاتف ووجهه إلى الأسفل</div></div><input type="checkbox" checked={preferences.stopAdhanOnFlip === true} onChange={(e) => onUpdatePreferences({ ...preferences, stopAdhanOnFlip: e.target.checked })} className="w-5 h-5 accent-[#D4AF37] shrink-0" aria-label="إيقاف الأذان عند قلب الهاتف" /></div>
          <div className="flex items-center justify-between gap-3"><div><div className="text-[#FAF8F5]">هز الهاتف</div><div className="text-[10px] text-[#D9CCA7]/60 mt-1">يوقف الأذان الجاري عند هز الهاتف بقوة</div></div><input type="checkbox" checked={preferences.stopAdhanOnShake === true} onChange={(e) => onUpdatePreferences({ ...preferences, stopAdhanOnShake: e.target.checked })} className="w-5 h-5 accent-[#D4AF37] shrink-0" aria-label="إيقاف الأذان عند هز الهاتف" /></div>
          <p className="text-[10px] leading-5 text-[#D9CCA7]/60">تعمل هذه الخيارات أثناء تشغيل الأذان فقط، ولا توقف تنبيهات الصلاة أو الإشعارات الأخرى.</p>
        </div>

        {/* Vibration and Notification */}
        <div className="pt-2 border-t border-[#17382B]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#FAF8F5]">
            <Vibrate className="w-4 h-4 text-[#D4AF37]" />
            <span>الاهتزاز والتفاعل اللمسي (Haptic)</span>
          </div>
          <input
            type="checkbox"
            checked={preferences.vibrate}
            onChange={(e) => onUpdatePreferences({ ...preferences, vibrate: e.target.checked })}
            className="w-4 h-4 accent-[#D4AF37] cursor-pointer"
          />
        </div>

        <div className="pt-2 border-t border-[#17382B]/60 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#FAF8F5]">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>إشعارات شاشة القفل المنبثقة</span>
          </div>
          <button
            onClick={handleEnableNotifications}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              permissionStatus === 'granted'
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50'
                : 'bg-[#D4AF37] text-[#07130F]'
            }`}
          >
            {permissionStatus === 'granted' ? 'مفعّلة ✓' : 'تفعيل الإذن'}
          </button>
        </div>
      </div>

      {/* Adhkar and sunrise reminder controls */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="text-xs font-bold text-[#E5C358] flex items-center gap-2"><Bell className="w-4 h-4"/> تنبيهات الأذكار والشروق</div>
        {([
          { key: 'adhkarMorningReminderEnabled', offset: 'adhkarMorningReminderOffset', title: 'تذكير أذكار الصباح', hint: 'بعد صلاة الفجر' },
          { key: 'adhkarEveningReminderEnabled', offset: 'adhkarEveningReminderOffset', title: 'تذكير أذكار المساء', hint: 'بعد صلاة العصر' },
          { key: 'sunriseReminderEnabled', offset: 'sunriseReminderOffset', title: 'تنبيه الشروق', hint: 'قبل الشروق أو عنده' },
        ] as const).map((item) => (
          <div key={item.key} className="rounded-2xl bg-[#091A13] border border-[#173B2E] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div><div className="text-xs font-bold text-[#FAF8F5]">{item.title}</div><div className="text-[10px] text-[#D9CCA7]/60 mt-1">{item.hint}</div></div>
              <input type="checkbox" checked={preferences[item.key]} onChange={(e) => onUpdatePreferences({ ...preferences, [item.key]: e.target.checked })} className="w-5 h-5 accent-[#D4AF37]"/>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#D9CCA7]/70">التوقيت</span>
              <div className="flex gap-1">
                {[0, 5, 10, 15].map((mins) => <button key={mins} onClick={() => onUpdatePreferences({ ...preferences, [item.offset]: mins })} className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${preferences[item.offset] === mins ? 'bg-[#D4AF37] text-[#07130F]' : 'bg-[#143327] text-[#D9CCA7] border border-[#235342]'}`}>{mins === 0 ? 'الوقت' : `${mins} د`}</button>)}
              </div>
            </div>
          </div>
        ))}
        <p className="text-[10px] leading-5 text-[#D9CCA7]/60">تُجدول التنبيهات على أندرويد عند تفعيل إذن الإشعارات، وتُحدّث تلقائياً مع مواقيت الصلاة.</p>
      </div>

      {/* 4. Asr Juristic Method */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#E5C358]">
          <Clock className="w-4 h-4 text-[#D4AF37]" />
          <span>مذهب حساب وقت صلاة العصر</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onUpdatePreferences({ ...preferences, asrMethod: 'standard' })}
            className={`p-3 rounded-xl text-center text-xs transition-all ${
              preferences.asrMethod === 'standard'
                ? 'bg-[#173D2F] border border-[#D4AF37]/50 text-[#FAF8F5] font-bold'
                : 'bg-[#081812] border border-[#183B2E] text-[#D9CCA7]/70 hover:bg-[#0E241B]'
            }`}
          >
            <span className="block mb-0.5">الجمهور (شافعي، مالكي، حنبلي)</span>
            <span className="text-[10px] text-[#D9CCA7]/50 block">ظل الشيء مثله (1:1)</span>
          </button>

          <button
            onClick={() => onUpdatePreferences({ ...preferences, asrMethod: 'hanafi' })}
            className={`p-3 rounded-xl text-center text-xs transition-all ${
              preferences.asrMethod === 'hanafi'
                ? 'bg-[#173D2F] border border-[#D4AF37]/50 text-[#FAF8F5] font-bold'
                : 'bg-[#081812] border border-[#183B2E] text-[#D9CCA7]/70 hover:bg-[#0E241B]'
            }`}
          >
            <span className="block mb-0.5">المذهب الحنفي</span>
            <span className="text-[10px] text-[#D9CCA7]/50 block">ظل الشيء مثليه (2:1)</span>
          </button>
        </div>
      </div>


      {/* Independent Iqama audio setting */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#E5C358]">صوت الإقامة</div>
            <div className="text-[11px] text-[#D9CCA7]/70 mt-1">تشغيل التسجيل المرفوع بعد وقت الانتظار المحدد لكل صلاة</div>
          </div>
          <input
            type="checkbox"
            checked={preferences.iqamaSoundEnabled !== false}
            onChange={(e) => onUpdatePreferences({ ...preferences, iqamaSoundEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#D4AF37] shrink-0"
            aria-label="تفعيل صوت الإقامة"
          />
        </div>
        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#091A13] border border-[#D4AF37]/30">
          <div>
            <div className="text-xs font-bold text-[#FAF8F5]">ملف الإقامة الحالي</div>
            <div className="text-[10px] text-[#D9CCA7]/60 mt-1">iqama.mp3 · يعمل دون إنترنت</div>
          </div>
          <button
            onClick={() => handleIqamaPreview()}
            className="px-3 py-2 rounded-xl bg-[#D4AF37] text-[#07130F] text-xs font-bold"
          >
            استماع للتجربة
          </button>
        </div>
      </div>

      {/* 5. Iqama Delays */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#E5C358]">
          <Clock className="w-4 h-4 text-[#D4AF37]" />
          <span>وقت الإقامة بعد الأذان (بالدقائق)</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            { id: 'fajr', label: 'الفجر' },
            { id: 'dhuhr', label: 'الظهر' },
            { id: 'asr', label: 'العصر' },
            { id: 'maghrib', label: 'المغرب' },
            { id: 'isha', label: 'العشاء' },
          ].map((item) => {
            const prayerId = item.id as PrayerId;
            const currentOffset = preferences.iqamaOffsets[prayerId] || 20;

            return (
              <div
                key={item.id}
                className="min-w-0 p-2.5 rounded-xl bg-[#081812] border border-[#173B2E] flex items-center justify-between gap-1"
              >
                <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-[#FAF8F5]">{item.label}</span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => updateIqamaOffset(prayerId, currentOffset - 5)}
                    className="w-6 h-6 rounded bg-[#143327] text-white flex items-center justify-center font-bold active:scale-90"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono font-bold text-[#E5C358] tabular-nums">
                    {currentOffset}د
                  </span>
                  <button
                    onClick={() => updateIqamaOffset(prayerId, currentOffset + 5)}
                    className="w-6 h-6 rounded bg-[#143327] text-white flex items-center justify-center font-bold active:scale-90"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Hijri Date & Time format */}
      <div className="p-4 rounded-3xl bg-[#0D221A] border border-[#1F4536] space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#E5C358]">
          <Calendar className="w-4 h-4 text-[#D4AF37]" />
          <span>تعديل التاريخ الهجري وتنسيق الوقت</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#FAF8F5]">تعديل رؤية الهلال (أيام):</span>
          <div className="flex items-center gap-1">
            {[-2, -1, 0, 1, 2].map((offset) => (
              <button
                key={offset}
                onClick={() => onUpdatePreferences({ ...preferences, hijriOffset: offset })}
                className={`w-7 h-7 rounded-lg text-xs font-mono font-bold tabular-nums transition-all ${
                  preferences.hijriOffset === offset
                    ? 'bg-[#D4AF37] text-[#07130F]'
                    : 'bg-[#081812] border border-[#183B2E] text-[#D9CCA7]/70'
                }`}
              >
                {offset > 0 ? `+${offset}` : offset}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-[#17382B]/60 flex items-center justify-between">
          <span className="shrink-0 whitespace-nowrap text-[13px] text-[#FAF8F5]">تنسيق عرض الساعة:</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => onUpdatePreferences({ ...preferences, timeFormat: '12h' })}
              className={`whitespace-nowrap px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
                preferences.timeFormat === '12h'
                  ? 'bg-[#184232] text-[#D4AF37] border border-[#D4AF37]/50 font-bold'
                  : 'bg-[#081812] text-[#D9CCA7]/60'
              }`}
            >
              12 ساعة (ص/م)
            </button>
            <button
              onClick={() => onUpdatePreferences({ ...preferences, timeFormat: '24h' })}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                preferences.timeFormat === '24h'
                  ? 'bg-[#184232] text-[#D4AF37] border border-[#D4AF37]/50 font-bold'
                  : 'bg-[#081812] text-[#D9CCA7]/60'
              }`}
            >
              24 ساعة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
