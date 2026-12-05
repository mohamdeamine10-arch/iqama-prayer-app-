import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  FolderOpen,
  Volume2,
  VolumeX,
  Check,
  X,
  Play,
  Square,
  Sparkles,
} from 'lucide-react';
import { OFFICIAL_MUEZZIN_LIST, MuezzinItem, normalizeMuezzinId } from '../data/adhanMuezzins';
import { AdhanSoundType, PrayerId } from '../types';
import {
  playAdhanByType,
  stopAnyActiveAudio,
  triggerHaptic,
  subscribeAudioState,
} from '../utils/audioNotification';

interface AdhanSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSoundId: AdhanSoundType;
  customAudio?: { name: string; dataUrl: string } | null;
  volumePercent?: number;
  prayerId?: PrayerId | null; // e.g. 'dhuhr' or null for global
  onSelectSound: (soundId: AdhanSoundType, customAudio?: { name: string; dataUrl: string } | null) => void;
}

export const AdhanSelectorModal: React.FC<AdhanSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedSoundId,
  customAudio,
  prayerId,
  volumePercent = 100,
  onSelectSound,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [tempSelectedId, setTempSelectedId] = useState<AdhanSoundType>(() =>
    normalizeMuezzinId(selectedSoundId)
  );
  const [tempCustomAudio, setTempCustomAudio] = useState<{ name: string; dataUrl: string } | null>(
    customAudio || null
  );
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTempSelectedId(normalizeMuezzinId(selectedSoundId));
      setTempCustomAudio(customAudio || null);
      setSearchQuery('');
      setIsSearchActive(false);
    } else {
      stopAnyActiveAudio();
    }
  }, [isOpen, selectedSoundId, customAudio]);

  useEffect(() => {
    const unsub = subscribeAudioState((playing, sound) => {
      setCurrentlyPlaying(playing ? sound : null);
    });
    return unsub;
  }, []);

  if (!isOpen) return null;

  // Determine modal title matching user's screenshots ("صوت أذان الظهر", etc.)
  const getModalTitle = () => {
    switch (prayerId) {
      case 'fajr':
        return 'صوت أذان الفجر';
      case 'dhuhr':
        return 'صوت أذان الظهر';
      case 'asr':
        return 'صوت أذان العصر';
      case 'maghrib':
        return 'صوت أذان المغرب';
      case 'isha':
        return 'صوت أذان العشاء';
      default:
        return 'صوت الأذان';
    }
  };

  // Filter muezzins based on search query
  const filteredMuezzins = OFFICIAL_MUEZZIN_LIST.filter((m) => {
    if (!searchQuery.trim()) return true;
    return (
      m.nameAr.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
      (m.subTitle && m.subTitle.toLowerCase().includes(searchQuery.toLowerCase().trim()))
    );
  });

  const handleTogglePlay = async (muezzin: MuezzinItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setTempSelectedId(muezzin.id);
    if (currentlyPlaying === muezzin.id) {
      stopAnyActiveAudio();
      return;
    }
    triggerHaptic('tap');
    await playAdhanByType(muezzin.id, null, volumePercent);
  };

  const handleToggleCustomPlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!tempCustomAudio) return;
    setTempSelectedId('custom');
    if (currentlyPlaying === 'custom') {
      stopAnyActiveAudio();
      return;
    }
    triggerHaptic('tap');
    await playAdhanByType('custom', tempCustomAudio.dataUrl, volumePercent);
  };

  const handleSelectMuezzin = async (id: string) => {
    triggerHaptic('tap');
    setTempSelectedId(id);
    if (id === 'custom') {
      if (tempCustomAudio) {
        await playAdhanByType('custom', tempCustomAudio.dataUrl);
      }
      return;
    }
    await playAdhanByType(id, null, volumePercent);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const customItem = {
        name: file.name.replace(/\.[^/.]+$/, ''),
        dataUrl: result,
      };
      setTempCustomAudio(customItem);
      setTempSelectedId('custom');
      triggerHaptic('tap');
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    triggerHaptic('tap');
    stopAnyActiveAudio();
    onSelectSound(tempSelectedId, tempCustomAudio);
    onClose();
  };

  const handleCancel = () => {
    triggerHaptic('tap');
    stopAnyActiveAudio();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md h-[92vh] max-h-[750px] bg-[#0A1612] border border-[#1A382C] rounded-3xl flex flex-col shadow-2xl overflow-hidden text-[#FAF8F5]">
        
        {/* Top Header - exactly styled like user's Salaat First screenshot */}
        <div className="px-4 py-3.5 bg-[#07130F] border-b border-[#1A382C] flex items-center justify-between gap-2 shrink-0">
          {/* Back arrow on right (RTL start) */}
          <button
            onClick={handleCancel}
            className="w-8 h-8 rounded-full text-[#D4AF37] hover:bg-[#122A21] flex items-center justify-center transition-colors"
            title="رجوع"
          >
            <ArrowRight className="w-5 h-5 rotate-180" />
          </button>

          {/* Title or Search Input */}
          {isSearchActive ? (
            <div className="flex-1 flex items-center gap-2 bg-[#122A21] px-3 py-1 rounded-xl border border-[#214D3D]">
              <Search className="w-4 h-4 text-[#D9CCA7]/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن مؤذن أو صيغة..."
                className="bg-transparent border-none outline-none text-xs text-[#FAF8F5] w-full"
                autoFocus
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-[#D9CCA7]/60 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <h2 className="text-base font-bold text-[#FAF8F5] text-center flex-1">
              {getModalTitle()}
            </h2>
          )}

          {/* Search Toggle Icon */}
          <button
            onClick={() => setIsSearchActive(!isSearchActive)}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              isSearchActive ? 'bg-[#122A21] text-[#D4AF37]' : 'text-[#D4AF37] hover:bg-[#122A21]'
            }`}
            title="بحث"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Muezzins List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#132A20]/60 px-2 py-1">
          {/* Custom audio item if uploaded */}
          {tempCustomAudio && (
            <div
              onClick={() => handleSelectMuezzin('custom')}
              className={`flex items-center justify-between px-3.5 py-3 transition-colors cursor-pointer rounded-2xl my-1 ${
                tempSelectedId === 'custom' ? 'bg-[#163D2F]/70 text-[#FAF8F5]' : 'hover:bg-[#0E2219]'
              }`}
            >
              {/* Radio selection circle on right (RTL start) */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    tempSelectedId === 'custom'
                      ? 'border-[#D4AF37] bg-transparent'
                      : 'border-[#4A6357]'
                  }`}
                >
                  {tempSelectedId === 'custom' && (
                    <div className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                  )}
                </div>

                <div>
                  <span className="text-sm font-bold block text-[#E5C358]">
                    {tempCustomAudio.name}
                  </span>
                  <span className="text-[11px] text-[#34D399]">ملف صوتي خاص من هاتفك</span>
                </div>
              </div>

              {/* Play preview */}
              <button
                onClick={handleToggleCustomPlay}
                className="w-9 h-9 rounded-full bg-[#122A21] border border-[#214D3D] text-[#D4AF37] hover:bg-[#1B4232] flex items-center justify-center shrink-0"
                title="استماع"
              >
                {currentlyPlaying === 'custom' ? (
                  <Square className="w-3.5 h-3.5 fill-[#D4AF37]" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-[#D4AF37]" />
                )}
              </button>
            </div>
          )}

          {/* Standard Muezzins List from Screenshots */}
          {filteredMuezzins.map((muezzin) => {
            const isSelected = tempSelectedId === muezzin.id;
            const isPlayingThis = currentlyPlaying === muezzin.id;

            return (
              <div
                key={muezzin.id}
                onClick={() => handleSelectMuezzin(muezzin.id)}
                className={`flex items-center justify-between px-3.5 py-3 transition-colors cursor-pointer rounded-xl ${
                  isSelected ? 'bg-[#14362A] text-[#FAF8F5]' : 'hover:bg-[#0D2018]'
                }`}
              >
                {/* Right side: Radio circle & Name */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      isSelected
                        ? 'border-[#D4AF37] bg-transparent'
                        : 'border-[#4A6357]'
                    }`}
                  >
                    {isSelected && (
                      <div className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <span
                      className={`text-sm font-semibold block truncate ${
                        isSelected ? 'text-[#FAF8F5] font-bold' : 'text-[#FAF8F5]/90'
                      }`}
                    >
                      {muezzin.nameAr}
                    </span>
                    {muezzin.subTitle && (
                      <span className="text-[10px] text-[#D9CCA7]/60 block truncate">
                        {muezzin.subTitle}
                      </span>
                    )}
                  </div>
                </div>

                {/* Left side: Audio play/preview button with cloud/play icon */}
                <button
                  onClick={(e) => handleTogglePlay(muezzin, e)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isPlayingThis
                      ? 'bg-[#D4AF37] text-[#07130F] shadow-md shadow-[#D4AF37]/40 scale-105'
                      : 'text-[#D9CCA7]/70 hover:text-[#D4AF37] hover:bg-[#122A21]'
                  }`}
                  title={isPlayingThis ? 'إيقاف الاستماع' : 'استماع لصوت الأذان'}
                  aria-label="استماع لصوت الأذان"
                >
                  {isPlayingThis ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            );
          })}

          {filteredMuezzins.length === 0 && (
            <div className="py-12 text-center text-[#D9CCA7]/60 text-xs">
              لا يوجد مؤذن مطابق لبحثك
            </div>
          )}
        </div>

        {/* Floating Action Button: "[Folder] المزيد..." exactly as in screenshot */}
        <div className="relative px-4 py-2 pointer-events-none flex justify-start">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E5B83B] hover:bg-[#F2C542] text-[#0A1612] font-bold text-xs shadow-lg shadow-black/60 transition-transform active:scale-95"
            title="اختيار ملف أذان مخصص من ذاكرة الهاتف"
          >
            <FolderOpen className="w-4 h-4" />
            <span>المزيد...</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Bottom Actions: "تأكيد" and "إلغاء" exactly as in screenshot */}
        <div className="px-6 py-3.5 bg-[#07130F] border-t border-[#1A382C] flex items-center justify-between text-sm font-bold shrink-0">
          <button
            onClick={handleConfirm}
            className="text-[#E5B83B] hover:text-[#F3C851] py-1 px-3 active:scale-95 transition-all"
          >
            تأكيد
          </button>

          <button
            onClick={handleCancel}
            className="text-[#E5B83B]/80 hover:text-[#E5B83B] py-1 px-3 active:scale-95 transition-all"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
