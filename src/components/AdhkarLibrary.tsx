import React, { useMemo, useState } from 'react';
import { getAdhkarByCategory } from '../data/adhkarData';
import { BookOpen, Sun, Moon, Heart, RotateCcw, X } from 'lucide-react';
import { triggerHaptic } from '../utils/audioNotification';
import { SmartTasbihModal } from './SmartTasbihModal';

type DoorId = 'morning' | 'evening' | 'after_prayer' | 'sleep' | 'wake' | 'mosque' | 'home' | 'travel';
type Item = { id: string; title: string; text: string; count: number; source: string; note?: string };

const DOORS: { id: DoorId; title: string; subtitle: string; icon: 'sun' | 'moon' | 'book'; items: Item[] }[] = [
  { id: 'morning', title: 'أذكار الصباح', subtitle: 'بعد الفجر إلى الزوال', icon: 'sun', items: getAdhkarByCategory('morning').map(x => ({ id:x.id,title:x.title,text:x.morningText || x.text,count:x.count,source:x.source,note:x.virtue })) },
  { id: 'evening', title: 'أذكار المساء', subtitle: 'من بعد العصر إلى الليل', icon: 'moon', items: getAdhkarByCategory('evening').map(x => ({ id:x.id,title:x.title,text:x.eveningText || x.text,count:x.count,source:x.source,note:x.virtue })) },
  { id: 'after_prayer', title: 'أذكار بعد الصلاة', subtitle: 'أذكار دبر الصلوات المفروضة', icon: 'book', items: [
    {id:'tasbih_33',title:'التسبيح والتحميد والتكبير',text:'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَاللَّهُ أَكْبَرُ.',count:33,source:'صحيح مسلم',note:'ثلاث وثلاثون تسبيحة، وثلاث وثلاثون تحميدة، وثلاث وثلاثون تكبيرة.'},
    {id:'tahlil_after',title:'تمام المائة',text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',count:1,source:'صحيح مسلم'},
    {id:'astaghfirullah',title:'الاستغفار',text:'أَسْتَغْفِرُ اللَّهَ.',count:3,source:'صحيح مسلم'},
    {id:'allahumma_antasalam',title:'دعاء السلام',text:'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',count:1,source:'صحيح مسلم'},
    {id:'ayat_kursi_after',title:'آية الكرسي',text:'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ وَهُوَ الْعَلِيُّ الْعَظِيمُ.',count:1,source:'سورة البقرة: 255'}
  ]},
  { id: 'sleep', title: 'أذكار النوم', subtitle: 'عند الاستعداد للنوم', icon: 'moon', items: [
    {id:'sleep_bismika',title:'دعاء النوم',text:'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',count:1,source:'صحيح البخاري'},
    {id:'sleep_ikhlas',title:'الإخلاص والمعوذتان',text:'قُلْ هُوَ اللَّهُ أَحَدٌ، قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، قُلْ أَعُوذُ بِرَبِّ النَّاسِ، ثم النفث في الكفين ومسح ما استطاع من الجسد.',count:3,source:'صحيح البخاري'},
    {id:'sleep_last_baqara',title:'آخر آيتين من سورة البقرة',text:'آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ... لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا.',count:1,source:'صحيح البخاري ومسلم',note:'يقرأ آخر آيتين من سورة البقرة.'},
    {id:'sleep_subhan',title:'تسبيح فاطمة رضي الله عنها',text:'سُبْحَانَ اللَّهِ (33)، الْحَمْدُ لِلَّهِ (33)، اللَّهُ أَكْبَرُ (34).',count:1,source:'صحيح البخاري ومسلم'},
    {id:'sleep_protect',title:'دعاء الاستيداع',text:'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.',count:1,source:'سنن أبي داود والترمذي'}
  ]},
  { id: 'wake', title: 'أذكار الاستيقاظ', subtitle: 'عند الاستيقاظ من النوم', icon: 'sun', items: [
    {id:'wake_hamd',title:'الحمد عند الاستيقاظ',text:'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.',count:1,source:'صحيح البخاري'},
    {id:'wake_body',title:'دعاء الحمد والعافية',text:'الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ.',count:1,source:'سنن الترمذي'}
  ]},
  { id: 'mosque', title: 'أذكار المسجد', subtitle: 'الذهاب إلى المسجد ودخوله والخروج منه', icon: 'book', items: [
    {id:'mosque_going',title:'دعاء الذهاب إلى المسجد',text:'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي لِسَانِي نُورًا، وَاجْعَلْ فِي سَمْعِي نُورًا، وَفِي بَصَرِي نُورًا، وَاجْعَلْ مِنْ خَلْفِي نُورًا وَمِنْ أَمَامِي نُورًا.',count:1,source:'صحيح مسلم'},
    {id:'mosque_enter',title:'دخول المسجد',text:'بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ.',count:1,source:'صحيح مسلم'},
    {id:'mosque_exit',title:'الخروج من المسجد',text:'بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ.',count:1,source:'صحيح مسلم'}
  ]},
  { id: 'home', title: 'أذكار المنزل', subtitle: 'دخول المنزل والخروج منه', icon: 'book', items: [
    {id:'home_enter',title:'دخول المنزل',text:'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا.',count:1,source:'سنن أبي داود'},
    {id:'home_leave',title:'الخروج من المنزل',text:'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.',count:1,source:'سنن أبي داود والترمذي'}
  ]},
  { id: 'travel', title: 'أذكار السفر', subtitle: 'دعاء الركوب والسفر', icon: 'book', items: [
    {id:'travel_ride',title:'دعاء الركوب',text:'بِسْمِ اللَّهِ، الْحَمْدُ لِلَّهِ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ.',count:1,source:'سورة الزخرف: 13-14'},
    {id:'travel_dua',title:'دعاء السفر',text:'اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى.',count:1,source:'صحيح مسلم'},
    {id:'travel_return',title:'العودة من السفر',text:'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ.',count:1,source:'صحيح البخاري ومسلم'}
  ]}
];

const readStored = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
};

export const AdhkarLibrary: React.FC = () => {
  const [doorId, setDoorId] = useState<DoorId>('morning');
  const [isOpen, setIsOpen] = useState(false);
  const [isTasbihOpen, setIsTasbihOpen] = useState(false);
  React.useEffect(() => {
    const handleBack = (event: Event) => {
      if (!isOpen) return;
      event.preventDefault();
      closeAdhkar();
    };
    window.addEventListener('iqama:back', handleBack);
    return () => window.removeEventListener('iqama:back', handleBack);
  }, [isOpen]);
  const [favorites, setFavorites] = useState<string[]>(() => readStored('iqama_adhkar_favorites_v1', []));
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const activeDoor = DOORS.find(d => d.id === doorId) || DOORS[0];
  const items = useMemo(() => favoritesOnly
    ? DOORS.flatMap(d => d.items).filter(item => favorites.includes(item.id))
    : activeDoor.items, [activeDoor, favoritesOnly, favorites]);
  const completed = items.filter(item => (progress[item.id] || 0) >= item.count).length;
  const saveProgress = (next: Record<string, number>) => setProgress(next);
  const closeAdhkar = () => { setProgress({}); setIsOpen(false); };
  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
    setFavorites(next); try { localStorage.setItem('iqama_adhkar_favorites_v1', JSON.stringify(next)); } catch {}
    triggerHaptic('tap');
  };
  const increment = (item: Item) => {
    const value = progress[item.id] || 0;
    if (value >= item.count) return;
    saveProgress({ ...progress, [item.id]: value + 1 }); triggerHaptic('tap');
  };
  const reset = () => {
    const next = { ...progress }; items.forEach(item => { delete next[item.id]; }); saveProgress(next);
  };

  return <section className="rounded-3xl bg-[#0D221A] border border-[#1F4536] p-4 shadow-lg" dir="rtl">
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-[#D4AF37]"/><div><h3 className="text-sm font-bold text-[#FAF8F5]">حصن المسلم</h3><p className="text-[11px] text-[#D9CCA7]/75">أبواب الأذكار مع المصادر والعداد والمفضلة</p></div></div>
      <div className="flex items-center gap-2">
        <button onClick={() => setIsTasbihOpen(true)} className="px-3 py-2 rounded-xl bg-[#143327] border border-[#D4AF37]/50 text-[#E5C358] text-xs font-bold flex items-center gap-1.5"><span aria-hidden="true">📿</span> المسبحة</button>
        <button onClick={() => { setFavoritesOnly(true); setIsOpen(true); }} className="px-3 py-2 rounded-xl border border-[#D4AF37]/40 text-[#E5C358] text-xs flex items-center gap-1"><Heart className="w-3.5 h-3.5"/> المفضلة</button>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2">
      {DOORS.map(door => <button key={door.id} onClick={() => { setDoorId(door.id); setFavoritesOnly(false); setIsOpen(true); }} className="p-3 rounded-2xl bg-[#112A20] border border-[#1F4536] text-right hover:border-[#D4AF37]/50">
        <div className="flex items-center justify-between mb-2"><span className="text-[#D4AF37]">{door.icon === 'sun' ? <Sun className="w-4 h-4"/> : door.icon === 'moon' ? <Moon className="w-4 h-4"/> : <BookOpen className="w-4 h-4"/>}</span><span className="text-[10px] text-[#D9CCA7]/70">{door.items.length} أذكار</span></div>
        <span className="block text-xs font-bold text-[#FAF8F5]">{door.title}</span><span className="block text-[10px] text-[#D9CCA7]/60 mt-1">{door.subtitle}</span>
      </button>)}
    </div>
    {isOpen && <div className="fixed inset-0 z-[120] bg-[#07130F] text-[#FAF8F5] flex flex-col" dir="rtl">
      <header className="p-4 bg-[#0D221A] border-b border-[#1F4536] flex items-center justify-between gap-2">
        <div><h2 className="font-bold text-sm text-[#E5C358]">{favoritesOnly ? 'الأذكار المفضلة' : activeDoor.title}</h2><p className="text-[11px] text-[#D9CCA7]/70">{completed} من {items.length} مكتمل</p></div>
        <div className="flex gap-2"><button onClick={reset} className="p-2 rounded-xl bg-[#143327] text-[#D9CCA7]" title="تصفير العدادات"><RotateCcw className="w-4 h-4"/></button><button onClick={closeAdhkar} className="p-2 rounded-xl bg-[#143327]"><X className="w-4 h-4"/></button></div>
      </header>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {items.length === 0 && <p className="text-center text-sm text-[#D9CCA7]/70 py-10">لم تضف أذكاراً إلى المفضلة بعد.</p>}
        {items.map(item => { const count = progress[item.id] || 0; const done = count >= item.count; return <article key={item.id} className="p-4 rounded-2xl bg-[#0D221A] border border-[#1F4536]">
          <div className="flex items-center justify-between gap-2 mb-3"><h3 className="font-bold text-xs text-[#E5C358]">{item.title}</h3><button onClick={() => toggleFavorite(item.id)} className="p-2 rounded-lg bg-[#143327]" aria-label="إضافة إلى المفضلة"><Heart className={`w-4 h-4 ${favorites.includes(item.id) ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-[#D9CCA7]'}`}/></button></div>
          <p className="text-lg leading-loose text-[#FAF8F5] whitespace-pre-line">{item.text}</p>
          {item.note && <p className="mt-2 text-xs leading-6 text-[#D9CCA7]/70">{item.note}</p>}
          <p className="mt-2 text-[10px] text-[#D4AF37]">المصدر: {item.source}</p>
          <button disabled={done} onClick={() => increment(item)} className={`mt-3 w-full py-3 rounded-xl font-bold text-sm ${done ? 'bg-emerald-900/50 text-emerald-300' : 'bg-[#D4AF37] text-[#07130F]'}`}>{done ? 'اكتمل الذكر ✓' : `اضغط للتسبيح  ·  ${count} / ${item.count}`}</button>
        </article>; })}
      </div>
    </div>}
    <SmartTasbihModal isOpen={isTasbihOpen} onClose={() => setIsTasbihOpen(false)} />
  </section>;
};
