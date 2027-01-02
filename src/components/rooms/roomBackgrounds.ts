export interface RoomBackgroundOption {
  id: string;
  label: string;
  desc: string;
  bgClass: string;
  swatchStyle: string;
}

export const ROOM_BACKGROUNDS: RoomBackgroundOption[] = [
  {
    id: 'default',
    label: 'داكن كلاسيكي',
    desc: 'خلفية هادئة داكنة مطابقة للتصميم الأساسي',
    bgClass: 'bg-[#141418]',
    swatchStyle: 'linear-gradient(135deg, #141418 0%, #24242E 100%)',
  },
  {
    id: 'emerald_night',
    label: 'ليل زمردي',
    desc: 'تدرج فيروزي عميق مريح للعين',
    bgClass: 'bg-[radial-gradient(ellipse_at_top,#0F3B36_0%,#11191D_55%,#0C0E12_100%)]',
    swatchStyle: 'linear-gradient(135deg, #0D9488 0%, #11191D 100%)',
  },
  {
    id: 'royal_gold',
    label: 'فخامة ذهبية',
    desc: 'لمعة كهرمانية دافئة للـ Rooms الراقية',
    bgClass: 'bg-[radial-gradient(ellipse_at_top,#3D2C10_0%,#181512_55%,#101014_100%)]',
    swatchStyle: 'linear-gradient(135deg, #D97706 0%, #181512 100%)',
  },
  {
    id: 'midnight_indigo',
    label: 'سماء منتصف الليل',
    desc: 'تدرج ليلي أزرق بنفسجي عميق',
    bgClass: 'bg-[radial-gradient(ellipse_at_top,#231B4B_0%,#141422_55%,#0E0E14_100%)]',
    swatchStyle: 'linear-gradient(135deg, #4F46E5 0%, #141422 100%)',
  },
  {
    id: 'crimson_velvet',
    label: 'مخمل قرمزي',
    desc: 'إضاءة دافئة لأمسيات الطرب والتحديات',
    bgClass: 'bg-[radial-gradient(ellipse_at_top,#451726_0%,#1A1217_55%,#111014_100%)]',
    swatchStyle: 'linear-gradient(135deg, #E11D48 0%, #1A1217 100%)',
  },
  {
    id: 'ocean_deep',
    label: 'أعماق المحيط',
    desc: 'أزرق سماوي هادئ مع تباين مريح',
    bgClass: 'bg-[radial-gradient(ellipse_at_top,#10324A_0%,#101A24_55%,#0D1016_100%)]',
    swatchStyle: 'linear-gradient(135deg, #0284C7 0%, #101A24 100%)',
  },
];
