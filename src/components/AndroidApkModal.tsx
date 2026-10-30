import React, { useState } from 'react';
import { X, Smartphone, Terminal, ShieldAlert, CheckCircle, Copy, Check, ExternalLink } from 'lucide-react';

interface AndroidApkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidApkModal: React.FC<AndroidApkModalProps> = ({ isOpen, onClose }) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const bubblewrapCommands = `# 1. تثبيت أداة Google Bubblewrap الرسمية
npm install -g @bubblewrap/cli

# 2. تهيئة مشروع أندرويد من تطبيق الويب الحالي
bubblewrap init --manifest="https://YOUR_APP_URL/manifest.json"

# 3. بناء ملف APK أو AAB الموقّع لمتجر Google Play
bubblewrap build`;

  const capacitorCommands = `# 1. تثبيت Capacitor في مجلد المشروع
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. تهيئة إعدادات التطبيق
npx cap init "إقامة" "com.iqama.prayertimes" --web-dir dist

# 3. بناء تطبيق React وإضافته لنظام أندرويد
npm run build
npx cap add android
npx cap copy

# 4. فتح المشروع في Android Studio لتفعيل الـ Foreground Service والـ AlarmManager
npx cap open android`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-[#0D221A] border border-[#1F4536] rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#FAF8F5]">
        {/* Header */}
        <div className="p-4 border-b border-[#1A382C] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#143327] text-[#D4AF37] flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FAF8F5]">دليل تحويل التطبيق إلى ملف APK لأندرويد</h3>
              <p className="text-xs text-[#D9CCA7]/70">التقنية المستخدمة وخطوات التغليف لنظام Android</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#143327] text-[#D9CCA7] flex items-center justify-center hover:bg-[#1B4232] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Direct Download Project ZIP for GitHub */}
          <a
            href="/iqama-prayer-app.zip"
            download="iqama-prayer-app.zip"
            className="p-3.5 rounded-2xl bg-gradient-to-r from-[#173D2E] to-[#0E261D] border border-[#D4AF37] flex items-center justify-between cursor-pointer hover:brightness-110 transition-all shadow-lg"
          >
            <div>
              <span className="text-xs font-extrabold text-[#E5C358] block">
                📦 تحميل المشروع كاملاً بصيغة ZIP (جاهز لـ GitHub)
              </span>
              <span className="text-[11px] text-[#FAF8F5]/80 mt-0.5 block">
                يحتوي على كافة ملفات الكود المصدري والأصوات والإعدادات
              </span>
            </div>
            <span className="px-3.5 py-2 rounded-xl bg-[#D4AF37] text-[#07130F] font-extrabold text-xs shrink-0">
              تحميل ZIP ↓
            </span>
          </a>

          {/* Important Technical Honesty Note */}
          <div className="p-3.5 rounded-2xl bg-[#14261D] border border-amber-500/40 text-amber-200">
            <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>توضيح تقني مهم بخصوص الأذان في الخلفية (Background Alarms)</span>
            </div>
            <p className="leading-relaxed text-[11px] text-amber-200/90">
              في بيئة متصفحات الويب (Web Browsers) على الهواتف المحمولة، تفرض أنظمة التشغيل (Android و iOS) قيوداً صارمة لتوفير البطارية توقف الـ JavaScript والـ Audio عند قفل الشاشة أو إغلاق التبويب.
              <br />
              لذلك، يعمل الصوت والأذان في هذا النموذج الأولي بشكل كامل ومباشر <strong>طالما كان التطبيق مفتوحاً في الشاشة</strong>. ولتشغيل الأذان في الخلفية بدقة حتى والهاتف مغلق، يجب تغليف التطبيق كـ APK أصيل باستخدام إحدى الطريقتين أدناه:
            </p>
          </div>

          {/* Section 1: Architecture Overview */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-sm text-[#E5C358]">1. البنية التقنية للتطبيق الحالي</h4>
            <div className="p-3 rounded-xl bg-[#081812] border border-[#193B2D] space-y-1 text-[#D9CCA7]/80">
              <p>• <strong>الواجهة والتصميم:</strong> مبني باستخدام React 19، Tailwind CSS v4، بتصميم Mobile-First يحاكي تطبيقات أندرويد الأصلية بنظام ألوان إسلامي (أخضر داكن، كريمي، ذهبي خافت).</p>
              <p>• <strong>محرك الحساب:</strong> خوارزميات فلكية دقيقة لحساب زوايا الشمس ومعادلة الوقت لجميع المذاهب وطرق الحساب العالمية دون أي اعتماد على خوادم خارجية.</p>
              <p>• <strong>الصوت والتنبيهات:</strong> توليد صوتي عبر Web Audio API، وتوافق مع Web Notification API والاهتزاز اللمسي (Haptic Feedback).</p>
              <p>• <strong>التخزين:</strong> حفظ كامل تفضيلات المستخدم محلياً على الهاتف عبر LocalStorage دون الحاجة لتسجيل دخول أو خوادم خارجية.</p>
            </div>
          </div>

          {/* Section 2: Method A (Google Bubblewrap TWA) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#E5C358]">الطريقة الأولى: Google Bubblewrap (TWA) - الأسرع</h4>
              <button
                onClick={() => handleCopy(bubblewrapCommands, 'bw')}
                className="flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline"
              >
                {copiedCode === 'bw' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>نسخ الأوامر</span>
              </button>
            </div>
            <p className="text-[11px] text-[#D9CCA7]/70">
              تقنية معتمدة رسمياً من Google تقوم بتوليد ملف APK / AAB جاهز لمتجر Google Play في دقائق:
            </p>
            <pre className="p-3 rounded-xl bg-[#040D0A] border border-[#193B2D] font-mono text-[11px] text-emerald-300 overflow-x-auto text-left dir-ltr">
              {bubblewrapCommands}
            </pre>
          </div>

          {/* Section 3: Method B (Capacitor for Exact Background Alarms) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#E5C358]">الطريقة الثانية: Capacitor (للأذان الدقيق أثناء قفل الهاتف)</h4>
              <button
                onClick={() => handleCopy(capacitorCommands, 'cap')}
                className="flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline"
              >
                {copiedCode === 'cap' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>نسخ الأوامر</span>
              </button>
            </div>
            <p className="text-[11px] text-[#D9CCA7]/70">
              تتيح لك الوصول إلى الـ Android Native APIs مثل <code>AlarmManager.setExactAndAllowWhileIdle</code> و <code>ForegroundService</code> لضمان انطلاق الأذان في موعده بدقة ثانية حتى عند تفعيل وضع توفير الطاقة:
            </p>
            <pre className="p-3 rounded-xl bg-[#040D0A] border border-[#193B2D] font-mono text-[11px] text-emerald-300 overflow-x-auto text-left dir-ltr">
              {capacitorCommands}
            </pre>
          </div>

          {/* Verification Checklist */}
          <div className="p-3 rounded-xl bg-[#091812] border border-[#1C4233] space-y-1.5">
            <h5 className="font-bold text-xs text-[#FAF8F5]">متطلبات النشر على متجر Google Play:</h5>
            <div className="space-y-1 text-[11px] text-[#D9CCA7]/80">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>أيقونة تطبيق 512x512 بكسل بصيغة PNG شفافة.</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>حساب مطور Google Play Console مسجل ($25 لمرة واحدة).</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>مفتاح توقيع رقمي (Android Keystore) لتوقيع الـ Release AAB.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-[#1A382C] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#07130F] font-bold text-xs hover:bg-[#E5C358] transition-colors"
          >
            فهمت، العودة للتطبيق
          </button>
        </div>
      </div>
    </div>
  );
};
