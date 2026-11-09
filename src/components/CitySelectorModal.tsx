import React, { useState } from 'react';
import { X, Search, Navigation, AlertCircle, Check, MapPin, Sparkles } from 'lucide-react';
import { POPULAR_CITIES } from '../data/cities';
import { City } from '../types';
import { getSmartUserLocation, LocationResult } from '../utils/locationService';
import { triggerHaptic } from '../utils/audioNotification';

interface CitySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCityId: string;
  onSelectCity: (city: City) => void;
  onAutoLocated: (location: LocationResult) => void;
  onSetCustomCoords: (lat: number, lng: number, name: string) => void;
  customCoordsName: string | null;
}

export const CitySelectorModal: React.FC<CitySelectorModalProps> = ({
  isOpen,
  onClose,
  selectedCityId,
  onSelectCity,
  onAutoLocated,
  onSetCustomCoords,
  customCoordsName,
}) => {
  const [search, setSearch] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customLat, setCustomLat] = useState('');
  const [customLng, setCustomLng] = useState('');
  const [customName, setCustomName] = useState('');

  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredCities = POPULAR_CITIES.filter(
    (c) =>
      c.nameAr.toLowerCase().includes(search.toLowerCase()) ||
      c.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      c.countryAr.toLowerCase().includes(search.toLowerCase())
  );

  const handleSmartLocation = async () => {
    setIsLocating(true);
    setLocationStatus('جاري تحديد موقعك من GPS الدقيق...');
    triggerHaptic('tap');

    try {
      const result = await getSmartUserLocation();
      setLocationStatus(
        result.source === 'gps'
          ? `تم تحديد موقعك بدقة عبر GPS (${result.cityName})`
          : `تم تحديد موقعك (${result.cityName})`
      );

      onAutoLocated(result);
      setTimeout(() => {
        setIsLocating(false);
        setLocationStatus(null);
        onClose();
      }, 700);
    } catch (error: any) {
      setIsLocating(false);
      setLocationStatus(error?.message || 'تعذر تحديد GPS. يمكنك اختيار مدينة يدوياً من القائمة أدناه.');
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lng = parseFloat(customLng);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      onSetCustomCoords(lat, lng, customName.trim() || 'إحداثيات مخصصة');
      setShowCustomForm(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0D221A] border-t sm:border border-[#1F4536] rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#1A382C] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#FAF8F5]">اختيار المدينة والموقع</h3>
            <p className="text-xs text-[#D9CCA7]/70">تحديد موقعك تلقائياً أو اختيار مدينتك يدوياً</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#143327] text-[#D9CCA7] flex items-center justify-center hover:bg-[#1B4232] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Smart GPS / Auto Location Button */}
        <div className="p-4 border-b border-[#1A382C] space-y-2">
          <button
            onClick={handleSmartLocation}
            disabled={isLocating}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#173D2F] via-[#143527] to-[#122E23] border border-[#D4AF37]/50 text-[#E5C358] font-bold text-sm flex items-center justify-center gap-2 hover:border-[#D4AF37] active:scale-[0.99] transition-all disabled:opacity-70 shadow-md"
          >
            <Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin text-[#D4AF37]' : 'text-emerald-400'}`} />
            <span>{isLocating ? 'جاري تحديد موقعك الفعلي...' : 'تحديد موقعي تلقائياً (GPS والشبكة)'}</span>
          </button>

          {locationStatus && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[#091812] border border-[#1C4233] text-emerald-300 text-xs animate-in fade-in">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>{locationStatus}</span>
            </div>
          )}
        </div>

        {/* Search Input */}
        <div className="p-4 pb-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#D9CCA7]/50 absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن مدينة أو دولة..."
              className="w-full pr-10 pl-4 py-2 rounded-xl bg-[#081812] border border-[#1B4031] text-[#FAF8F5] text-sm placeholder-[#D9CCA7]/40 focus:outline-none focus:border-[#D4AF37]/60"
            />
          </div>
        </div>

        {/* Cities List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5 divide-y divide-[#17382B]/40">
          {customCoordsName && (
            <div className="p-3 rounded-xl bg-[#143528] border border-[#D4AF37]/50 flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D4AF37]" />
                <div>
                  <span className="text-sm font-bold text-[#FAF8F5] block">{customCoordsName}</span>
                  <span className="text-[11px] text-[#D9CCA7]/70">الموقع الحالي المحدد تلقائياً</span>
                </div>
              </div>
              <Check className="w-4 h-4 text-[#D4AF37]" />
            </div>
          )}

          {filteredCities.map((city) => {
            const isSelected = selectedCityId === city.id && !customCoordsName;
            return (
              <button
                key={city.id}
                onClick={() => {
                  onSelectCity(city);
                  onClose();
                }}
                className={`w-full p-3 rounded-xl flex items-center justify-between text-right transition-all pt-2.5 ${
                  isSelected
                    ? 'bg-[#153A2D] text-[#E5C358] font-bold border border-[#D4AF37]/30'
                    : 'text-[#FAF8F5] hover:bg-[#10291F]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm block">{city.nameAr}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#091812] text-[#D9CCA7]/70">
                      {city.countryAr}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#D9CCA7]/50 mt-0.5 block">
                    {city.nameEn} · الطريقة المعتمدة: {
                      city.recommendedMethodId === 'algeria' ? 'وزارة الشؤون الدينية (الجزائر)' :
                      city.recommendedMethodId === 'morocco' ? 'وزارة الأوقاف (المغرب)' :
                      city.recommendedMethodId === 'tunisia' ? 'الشؤون الدينية (تونس)' :
                      city.recommendedMethodId === 'makkah' ? 'تقويم أم القرى (السعودية)' :
                      city.recommendedMethodId === 'egypt' ? 'المساحة المصرية ودار الإفتاء' :
                      city.recommendedMethodId === 'kuwait' ? 'وزارة الأوقاف (الكويت)' :
                      city.recommendedMethodId === 'dubai' ? 'دبي (الإمارات)' :
                      city.recommendedMethodId === 'qatar' ? 'وزارة الأوقاف (قطر)' :
                      city.recommendedMethodId === 'diyanet' ? 'ديانت (تركيا)' :
                      city.recommendedMethodId === 'karachi' ? 'جامعة كراتشي' :
                      'رابطة العالم الإسلامي'
                    }
                  </span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#D4AF37]" />}
              </button>
            );
          })}

          {filteredCities.length === 0 && (
            <div className="text-center py-8 text-xs text-[#D9CCA7]/60">
              لم يتم العثور على مدينة مطابقة. يمكنك إدخال إحداثياتك يدوياً أدناه.
            </div>
          )}
        </div>

        {/* Custom Coordinates Collapsible Trigger */}
        <div className="p-4 border-t border-[#1A382C] bg-[#0A1A14]">
          {!showCustomForm ? (
            <button
              onClick={() => setShowCustomForm(true)}
              className="text-xs text-[#D4AF37] hover:underline font-medium block w-full text-center"
            >
              + إدخال إحداثيات خط العرض والطول يدوياً
            </button>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#FAF8F5]">إحداثيات مخصصة</span>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="text-[#D9CCA7]/60 hover:text-white"
                >
                  إلغاء
                </button>
              </div>
              <input
                type="text"
                placeholder="اسم الموقع (مثال: منزلي، مخيم)"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[#07130F] border border-[#1C4435] text-[#FAF8F5]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  placeholder="خط العرض Lat (24.7)"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 rounded-lg bg-[#07130F] border border-[#1C4435] text-[#FAF8F5]"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="خط الطول Lng (46.6)"
                  value={customLng}
                  onChange={(e) => setCustomLng(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 rounded-lg bg-[#07130F] border border-[#1C4435] text-[#FAF8F5]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-[#D4AF37] text-[#07130F] font-bold text-xs"
              >
                تطبيق الإحداثيات
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
