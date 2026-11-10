import React, { useEffect, useRef, useState } from 'react';
import { X, MapPin, Navigation, Plus, Check } from 'lucide-react';
import { CustomMosque } from '../types';
import { triggerHaptic } from '../utils/audioNotification';
import { getPreciseDevicePosition } from '../utils/locationService';

interface AddMosqueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMosque: (mosque: CustomMosque) => void;
  onCurrentLocationDetected: (lat: number, lng: number, accuracy: number) => void;
  defaultLat: number;
  defaultLng: number;
}

export const AddMosqueModal: React.FC<AddMosqueModalProps> = ({
  isOpen,
  onClose,
  onAddMosque,
  onCurrentLocationDetected,
  defaultLat,
  defaultLng,
}) => {
  const [nameAr, setNameAr] = useState('');
  const [lat, setLat] = useState(defaultLat.toFixed(5));
  const [lng, setLng] = useState(defaultLng.toFixed(5));
  const [addressAr, setAddressAr] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(100);
  const [hasJumuah, setHasJumuah] = useState(true);
  const [hasWomenSection, setHasWomenSection] = useState(true);
  const [hasParking, setHasParking] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [gpsLocationConfirmed, setGpsLocationConfirmed] = useState(false);
  const [latitudeEdited, setLatitudeEdited] = useState(false);
  const [longitudeEdited, setLongitudeEdited] = useState(false);
  const manualCoordinatesRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLat(defaultLat.toFixed(6));
    setLng(defaultLng.toFixed(6));
    setGpsLocationConfirmed(false);
    setLatitudeEdited(false);
    setLongitudeEdited(false);
    manualCoordinatesRef.current = false;
    setIsLocating(true);
    setLocationMessage('جارٍ تحديد موقع المسجد الحالي بدقة GPS قبل الحفظ…');
    void getPreciseDevicePosition(35000).then((position) => {
      if (!active || manualCoordinatesRef.current) return;
      const { latitude, longitude, accuracy } = position;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracy) || accuracy > 150) {
        setLocationMessage(`إشارة GPS غير دقيقة (±${Math.round(accuracy || 0)} م). اضغط زر تحديد الموقع لإعادة المحاولة أو أدخل الإحداثيات يدوياً.`);
        return;
      }
      setLat(latitude.toFixed(6));
      setLng(longitude.toFixed(6));
      setGpsLocationConfirmed(true);
      setLocationMessage(`تم التقاط موقع الإضافة الفعلي بدقة تقريبية ±${Math.round(accuracy)} متر.`);
      onCurrentLocationDetected(latitude, longitude, accuracy);
    }).catch((error: Error) => {
      if (active) setLocationMessage(error.message || 'تعذر تحديد GPS تلقائياً. استخدم زر تحديد الموقع أو أدخل الإحداثيات يدوياً.');
    }).finally(() => {
      if (active) setIsLocating(false);
    });
    return () => { active = false; };
  }, [isOpen, defaultLat, defaultLng]);

  if (!isOpen) return null;

  const handleUseCurrentLocation = () => {
    manualCoordinatesRef.current = false;
    setIsLocating(true);
    setLocationMessage('جارٍ انتظار إشارة GPS من الأقمار الصناعية…');
    void getPreciseDevicePosition(35000).then((position) => {
      setIsLocating(false);
      const { latitude, longitude, accuracy } = position;
      if (!Number.isFinite(accuracy) || accuracy > 150) {
        setLocationMessage(`إشارة GPS غير دقيقة حالياً (±${Math.round(accuracy || 0)} م). انتظر تحسن الإشارة ثم أعد المحاولة.`);
        return;
      }
      setLat(latitude.toFixed(6));
      setLng(longitude.toFixed(6));
      setGpsLocationConfirmed(true);
      setLatitudeEdited(false);
      setLongitudeEdited(false);
      setLocationMessage(`تم تحديد موقع GPS بدقة تقريبية ±${Math.round(accuracy)} متر.`);
      onCurrentLocationDetected(latitude, longitude, accuracy);
      triggerHaptic('tap');
    }).catch((error: Error) => {
      setIsLocating(false);
      setLocationMessage(error.message || 'تعذر قراءة GPS. تحقق من إعدادات الموقع وحاول مجدداً.');
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (!nameAr.trim() || !Number.isFinite(latNum) || !Number.isFinite(lngNum) ||
        latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
      setLocationMessage('تحقق من صحة خط العرض وخط الطول.');
      return;
    }
    if (!gpsLocationConfirmed && !(latitudeEdited && longitudeEdited)) {
      setLocationMessage('لم يتم تأكيد موقع هذا المصلى. اضغط «استخدام موقعي الحالي الآن» لالتقاط GPS دقيق، أو أدخل خط العرض وخط الطول يدوياً قبل الحفظ.');
      return;
    }

    const newMosque: CustomMosque = {
      id: `custom-${Date.now()}`,
      nameAr: nameAr.trim().startsWith('مسجد') || nameAr.trim().startsWith('جامع') ? nameAr.trim() : `مسجد ${nameAr.trim()}`,
      lat: latNum,
      lng: lngNum,
      radiusMeters,
      addressAr: addressAr.trim() || 'مسجد مخصص مضاف من قبلك',
      hasJumuah,
      hasWomenSection,
      hasParking,
      autoSilentEnabled: true,
      createdAt: new Date().toISOString(),
    };

    onAddMosque(newMosque);
    triggerHaptic('tap');
    setNameAr('');
    setAddressAr('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0D221A] border border-[#1F4536] rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#FAF8F5]">
        {/* Header */}
        <div className="p-4 border-b border-[#1A382C] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#143327] text-[#D4AF37] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FAF8F5]">إضافة مسجد أو مصلى جديد</h3>
              <p className="text-xs text-[#D9CCA7]/70">أضف مسجد حيك لتفعيل الوضع الصامت التلقائي داخله</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#143327] text-[#D9CCA7] flex items-center justify-center hover:bg-[#1B4232] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* Mosque Name */}
          <div>
            <label className="block text-[#FAF8F5] font-semibold mb-1">اسم المسجد أو الجامع *</label>
            <input
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: جامع التقوى، مصلى العمل، مسجد الحي"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#081812] border border-[#1C4233] text-[#FAF8F5] placeholder-[#D9CCA7]/40 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* Location / Coordinates with Current GPS trigger */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[#FAF8F5] font-semibold">موقع المسجد الجغرافي *</label>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="text-[11px] text-[#D4AF37] hover:underline flex items-center gap-1 font-medium"
              >
                <Navigation className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} />
                <span>{isLocating ? 'جاري التحديد...' : 'استخدام موقعي الحالي الآن'}</span>
              </button>
            </div>

            {locationMessage && <p className="mb-2 text-[10px] leading-5 text-[#E5C358]" role="status">{locationMessage}</p>}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-[#D9CCA7]/60 block mb-0.5">خط العرض (Latitude)</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={lat}
                  onChange={(e) => { manualCoordinatesRef.current = true; setLat(e.target.value); setLatitudeEdited(true); setGpsLocationConfirmed(false); }}
                  className="w-full px-3 py-2 rounded-xl bg-[#081812] border border-[#1C4233] text-[#FAF8F5] font-mono tabular-nums text-xs"
                />
              </div>
              <div>
                <span className="text-[10px] text-[#D9CCA7]/60 block mb-0.5">خط الطول (Longitude)</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={lng}
                  onChange={(e) => { manualCoordinatesRef.current = true; setLng(e.target.value); setLongitudeEdited(true); setGpsLocationConfirmed(false); }}
                  className="w-full px-3 py-2 rounded-xl bg-[#081812] border border-[#1C4233] text-[#FAF8F5] font-mono tabular-nums text-xs"
                />
              </div>
            </div>
          </div>

          {/* Optional address or notes */}
          <div>
            <label className="block text-[#FAF8F5] font-semibold mb-1">العنوان أو الحي (اختياري)</label>
            <input
              type="text"
              value={addressAr}
              onChange={(e) => setAddressAr(e.target.value)}
              placeholder="مثال: حي العليا، بجوار حديقة الحي"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#081812] border border-[#1C4233] text-[#FAF8F5] placeholder-[#D9CCA7]/40 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* Geofence Radius Selection */}
          <div className="p-3 rounded-2xl bg-[#081812] border border-[#17382B] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#FAF8F5]">نطاق تفعيل الوضع الصامت:</span>
              <span className="font-bold text-[#E5C358]">{radiusMeters} متر</span>
            </div>
            <p className="text-[10px] text-[#D9CCA7]/60">
              المسافة الجغرافية المحيطة بالمسجد التي يتحول الهاتف فيها تلقائياً إلى صامت أثناء وقت الصلاة.
            </p>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[50, 100, 150, 200].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusMeters(r)}
                  className={`py-1.5 rounded-lg font-medium transition-all ${
                    radiusMeters === r
                      ? 'bg-[#D4AF37] text-[#07130F] font-bold'
                      : 'bg-[#10271E] border border-[#1B4031] text-[#D9CCA7]/80'
                  }`}
                >
                  {r} م
                </button>
              ))}
            </div>
          </div>

          {/* Facilities Checkboxes */}
          <div className="p-3 rounded-2xl bg-[#081812] border border-[#17382B] space-y-2">
            <span className="font-semibold text-[#FAF8F5] block">مرافق المسجد:</span>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasJumuah}
                  onChange={(e) => setHasJumuah(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                <span className="text-[11px]">صلاة الجمعة</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasWomenSection}
                  onChange={(e) => setHasWomenSection(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                <span className="text-[11px]">مصلى نساء</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasParking}
                  onChange={(e) => setHasParking(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                <span className="text-[11px]">مواقف</span>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C358] text-[#07130F] font-bold text-sm shadow-lg shadow-[#D4AF37]/20 active:scale-[0.99] transition-all"
            >
              حفظ المسجد وإدراجه في قائمة الصامت التلقائي
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
