export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: "Meccan" | "Medinan" | string;
}

export interface Ayah {
  number: number;
  audio: string;
  audioSecondary?: string[];
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | any;
  translation?: string;
  transliteration?: string;
}

export interface Reciter {
  id: string;
  name: string;
  subname: string;
  serverName: string; // Used in audio URLs
}

export interface Bookmark {
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  timestamp: number;
}

export interface AppSettings {
  arabicFontSize: number; // in px or rem scale
  translationFontSize: number;
  showTranslation: boolean;
  showTransliteration: boolean;
  reciterId: string;
  autoScroll: boolean;
  repeatMode: "single" | "surah" | "none";
}
