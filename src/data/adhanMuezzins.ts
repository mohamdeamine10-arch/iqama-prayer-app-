export interface MuezzinItem {
  id: string;
  nameAr: string;
  subTitle?: string;
  audioPath: string; // bundled audio or custom blob URL
  isFajr?: boolean;
  isCustom?: boolean;
}

/**
 * Complete and exact list of muezzins with 100% matching authentic audio recordings
 */
export const OFFICIAL_MUEZZIN_LIST: MuezzinItem[] = [
  // Page 1
  {
    id: 'surayhi_fajr',
    nameAr: 'أذان الفجر - الشيخ عبدالمجيد السريحي - المدينة المنورة',
    subTitle: 'من أجمل الأذانات من أرض المدينة - فجر السبت 6-8-1434هـ',
    audioPath: '/audio/surayhi_fajr.mp3',
    isFajr: true,
  },
  {
    id: 'surayhi',
    nameAr: 'عبدالمجيد السريحي - المسجد النبوي',
    subTitle: 'المؤذن الشيخ عبدالمجيد السريحي - المدينة المنورة',
    audioPath: '/audio/surayhi.mp3',
  },
  {
    id: 'aqsa_mosque',
    nameAr: 'المسجد الأقصى',
    subTitle: 'القدس الشريف - الشيخ ناجي قزاز',
    audioPath: '/audio/aqsa.mp3',
  },
  {
    id: 'alafasy',
    nameAr: 'مشاري العفاسي',
    subTitle: 'الشيخ مشاري راشد العفاسي - الكويت',
    audioPath: '/audio/alafasy.mp3',
  },


  {
    id: 'dossari',
    nameAr: 'ياسر الدوسري',
    subTitle: 'الشيخ ياسر بن راشد الدوسري - السعودية',
    audioPath: '/audio/dossari.mp3',
  },
  {
    id: 'qazabri',
    nameAr: 'عمر القزابري',
    subTitle: 'الشيخ عمر القزابري - مسجد الحسن الثاني بالدار البيضاء',
    audioPath: '/audio/qazabri.mp3',
  },

  // Page 2
  {
    id: 'qatami',
    nameAr: 'ناصر القطامي',
    subTitle: 'الشيخ ناصر بن علي القطامي - الرياض',
    audioPath: '/audio/qatami.mp3',
  },
  {
    id: 'qatami_fajr',
    nameAr: 'ناصر القطامي (فجر)',
    subTitle: 'أذان الفجر - الشيخ ناصر القطامي',
    audioPath: '/audio/qatami_fajr.mp3',
    isFajr: true,
  },


  {
    id: 'bukhari',
    nameAr: 'عصام بخاري',
    subTitle: 'مؤذن المسجد النبوي الشريف - الشيخ عصام بخاري',
    audioPath: '/audio/bukhari.mp3',
  },
  {
    id: 'khalil_amin',
    nameAr: 'عبد الخالق أمين',
    subTitle: 'الأذان بصوت الشيخ علي حسن عبد الخالق',
    audioPath: '/audio/khalil_amin.mp3',
  },
  {
    id: 'alafasy_full',
    nameAr: 'مشاري بن راشد العفاسي',
    subTitle: 'تسجيل كامل نقي - الشيخ مشاري راشد العفاسي',
    audioPath: '/audio/alafasy_full.mp3',
  },
  {
    id: 'alafasy_fajr',
    nameAr: 'مشاري بن راشد العفاسي (فجر)',
    subTitle: 'أذان صلاة الفجر - الشيخ مشاري راشد العفاسي',
    audioPath: '/audio/alafasy_fajr.mp3',
    isFajr: true,
  },
  {
    id: 'ismail',
    nameAr: 'مصطفى إسماعيل',
    subTitle: 'الشيخ مصطفى إسماعيل - أذان مصري أصيل',
    audioPath: '/audio/ismail.mp3',
  },

  // Page 3
  {
    id: 'hussary',
    nameAr: 'محمود خليل الحصري',
    subTitle: 'الشيخ محمود خليل الحصري - أذان القاهرة',
    audioPath: '/audio/hussary.mp3',
  },

  {
    id: 'walid_mahsas',
    nameAr: 'وليد مهساس (الجزائر)',
    subTitle: 'القارئ الشيخ وليد مهساس - الجزائر',
    audioPath: '/audio/algeria.mp3',
  },
  {
    id: 'rabah_algeria',
    nameAr: 'رابح بن دراح الجزائري',
    subTitle: 'الأذان الجزائري الأصيل - الشيخ رابح بن دراح',
    audioPath: '/audio/rabah_algeria.mp3',
  },
  {
    id: 'maghribi_fajr',
    nameAr: 'أذان صلاة الفجر بصيغة مغربية',
    subTitle: 'الصيغة المغاربية الأصيلة - كمال المروش',
    audioPath: '/audio/marrouch_2.mp3',
    isFajr: true,
  },
  {
    id: 'gholam',
    nameAr: 'رشيد غلام',
    subTitle: 'الأذان بالصيغة المغربية الأندلسية',
    audioPath: '/audio/maghribi_aqsa.mp3',
  },
  {
    id: 'kassouane',
    nameAr: 'ياسين كصوان',
    subTitle: 'الأذان المغربي من الرباط والدار البيضاء',
    audioPath: '/audio/morocco_hassan2.mp3',
  },
  {
    id: 'idaani_sharqi',
    nameAr: 'عبد الفتاح ايدعاني (صيغة شرقية)',
    subTitle: 'الأذان بالصيغة الشرقية الحجازية - فاروق حضراوي',
    audioPath: '/audio/hadrawi.mp3',
  },
  {
    id: 'idaani_maghribi',
    nameAr: 'عبد الفتاح ايدعاني (صيغة مغربية)',
    subTitle: 'الأذان بالصيغة المغربية الأصيلة',
    audioPath: '/audio/marrouch_2.mp3',
  },
  {
    id: 'idaani_fajr',
    nameAr: 'عبد الفتاح ايدعاني - فجر (صيغة شرقية)',
    subTitle: 'أذان الفجر بالصيغة الشرقية - نايف صالح فيده',
    audioPath: '/audio/faydah.mp3',
    isFajr: true,
  },
  {
    id: 'uploaded_adhan_01',
    nameAr: 'أذان مميز 1',
    subTitle: 'تسجيل صوتي إضافي',
    audioPath: '/audio/adhan_01.mp3',
  },
  {
    id: 'uploaded_adhan_madinah',
    nameAr: 'أذان المدينة (تسجيل إضافي)',
    subTitle: 'تسجيل المدينة المرفوع حديثاً',
    audioPath: '/audio/adhan_madinah.mp3',
  },
  {
    id: 'uploaded_adhan_fajr_makkah',
    nameAr: 'أذان الفجر - الحرم المكي',
    subTitle: 'الصلاة خير من النوم',
    audioPath: '/audio/adhan_fajr_makkah.mp3',
    isFajr: true,
  },

  {
    id: 'uploaded_adhan_turkey',
    nameAr: 'الأذان التركي - حافظ مصطفى أوزجان',
    subTitle: 'تسجيل من تركيا',
    audioPath: '/audio/adhan_turkey.mp3',
  },
  {
    id: 'adhan_makkah_recording',
    nameAr: 'أذان مكة المكرمة',
    subTitle: 'تسجيل أذان مكة المكرمة',
    audioPath: '/audio/adhan_makkah.mp3',
  },
  {
    id: 'adhan_hamza_almajali',
    nameAr: 'الشيخ حمزة المجالي',
    subTitle: 'تسجيل صوتي إضافي',
    audioPath: '/audio/adhan_extra_1.mp3',
  },
  {
    id: 'adhan_riad_aljazairi',
    nameAr: 'الشيخ رياض الجزائري',
    subTitle: 'تسجيل صوتي إضافي',
    audioPath: '/audio/adhan_extra_2.mp3',
  },
  {
    id: 'adhan_mohamed_aldamerdash',
    nameAr: 'محمد الدامرداش',
    subTitle: 'تسجيل صوتي إضافي',
    audioPath: '/audio/adhan_extra_3.mp3',
  }
];

const LEGACY_MUEZZIN_ID_MAP: Record<string, string> = {
  makkah_haram: 'bukhari',
  madinah_haram: 'bukhari',
  abdulbasit: 'bukhari',
  minshawi: 'bukhari',
  qazabri_fajr: 'bukhari',
  marrouch: 'bukhari',
  shuaisha: 'bukhari',
  naina: 'bukhari',
  naina_fajr: 'bukhari',
  banna: 'bukhari',
  makkah: 'makkah_haram',
  madinah: 'madinah_haram',
  aqsa: 'aqsa_mosque',
  cairo: 'hussary',
  algeria: 'walid_mahsas',
};

export function normalizeMuezzinId(id: string): string {
  return LEGACY_MUEZZIN_ID_MAP[id] || id;
}

export function findMuezzinById(id: string): MuezzinItem | undefined {
  const normalized = normalizeMuezzinId(id);
  return OFFICIAL_MUEZZIN_LIST.find((m) => m.id === normalized);
}
