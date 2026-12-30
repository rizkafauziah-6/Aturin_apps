/**
 * Helper audio Murottal Al-Qur'an terhubung langsung ke Quran.com API v4
 * (resmi, gratis, tanpa API key, lengkap 114 surah).
 */

export interface SurahPreset {
  number: number;
  name: string;
  meaning: string;
  ayahs: number;
}

export interface QariOption {
  id: string; // reciter_id di Quran.com API v4
  name: string;
}

export const POPULAR_SURAHS: SurahPreset[] = [
  { number: 1, name: "Al-Fatihah", meaning: "Pembukaan", ayahs: 7 },
  { number: 2, name: "Al-Baqarah", meaning: "Sapi", ayahs: 286 },
  { number: 18, name: "Al-Kahfi", meaning: "Goa", ayahs: 110 },
  { number: 36, name: "Yasin", meaning: "Yasin", ayahs: 83 },
  { number: 55, name: "Ar-Rahman", meaning: "Maha Pemurah", ayahs: 78 },
  { number: 56, name: "Al-Waqi'ah", meaning: "Hari Kiamat", ayahs: 96 },
  { number: 67, name: "Al-Mulk", meaning: "Kerajaan", ayahs: 30 },
  { number: 78, name: "An-Naba'", meaning: "Berita Besar", ayahs: 40 },
  { number: 87, name: "Al-A'la", meaning: "Yang Paling Tinggi", ayahs: 19 },
  { number: 93, name: "Ad-Duha", meaning: "Waktu Dhuha", ayahs: 11 },
  { number: 94, name: "Asy-Syarh", meaning: "Kelapangan", ayahs: 8 },
  { number: 112, name: "Al-Ikhlas", meaning: "Ikhlas", ayahs: 4 },
];

export const QARI_OPTIONS: QariOption[] = [
  { id: "7", name: "Mishary Rashid Alafasy" },
  { id: "2", name: "Abdul Basit (Murattal)" },
  { id: "3", name: "Abdur-Rahman as-Sudais" },
  { id: "6", name: "Mahmoud Khalil Al-Husary" },
  { id: "5", name: "Hani ar-Rifai" },
];

let allSurahsCache: SurahPreset[] | null = null;
const audioUrlCache = new Map<string, string>();

/**
 * Ambil seluruh 114 surah dari Quran.com API v4 (fallback ke daftar populer jika offline).
 */
export async function fetchAllSurahs(): Promise<SurahPreset[]> {
  if (allSurahsCache && allSurahsCache.length >= 114) {
    return allSurahsCache;
  }
  try {
    const res = await fetch("https://api.quran.com/api/v4/chapters?language=id");
    if (!res.ok) return POPULAR_SURAHS;
    const json = await res.json();
    const chapters = json?.chapters;
    if (!Array.isArray(chapters) || chapters.length === 0) {
      return POPULAR_SURAHS;
    }
    const mapped: SurahPreset[] = chapters.map(
      (c: {
        id: number;
        name_simple: string;
        translated_name?: { name?: string };
        verses_count: number;
      }) => ({
        number: c.id,
        name: c.name_simple,
        meaning: c.translated_name?.name || "",
        ayahs: c.verses_count,
      })
    );
    allSurahsCache = mapped;
    return mapped;
  } catch {
    return POPULAR_SURAHS;
  }
}

/**
 * Ambil URL MP3 full surah dari Quran.com API v4.
 */
export async function fetchSurahAudioUrl(
  surahNumber: number,
  qariId = "7"
): Promise<string> {
  const key = `${qariId}:${surahNumber}`;
  const cached = audioUrlCache.get(key);
  if (cached) return cached;

  const res = await fetch(
    `https://api.quran.com/api/v4/chapter_recitations/${encodeURIComponent(
      qariId
    )}/${surahNumber}`
  );
  if (!res.ok) {
    throw new Error("Gagal memuat audio dari Quran.com.");
  }
  const json = await res.json();
  const url: string | undefined = json?.audio_file?.audio_url;
  if (!url) {
    throw new Error("Audio surah tidak ditemukan.");
  }
  audioUrlCache.set(key, url);
  return url;
}
