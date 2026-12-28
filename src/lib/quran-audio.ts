/**
 * Helper audio Murottal Al-Qur'an menggunakan EQuran.id API v2
 * (gratis, tanpa API key, mendukung audio MP3 full surah).
 */

export interface SurahPreset {
  number: number;
  name: string;
  meaning: string;
  ayahs: number;
}

export interface QariOption {
  id: string; // key di response equran.id ("01" - "05")
  name: string;
}

export const POPULAR_SURAHS: SurahPreset[] = [
  { number: 1, name: "Al-Fatihah", meaning: "Pembukaan", ayahs: 7 },
  { number: 67, name: "Al-Mulk", meaning: "Kerajaan", ayahs: 30 },
  { number: 55, name: "Ar-Rahman", meaning: "Maha Pemurah", ayahs: 78 },
  { number: 56, name: "Al-Waqi'ah", meaning: "Hari Kiamat", ayahs: 96 },
  { number: 18, name: "Al-Kahfi", meaning: "Goa", ayahs: 110 },
  { number: 36, name: "Yasin", meaning: "Yasin", ayahs: 83 },
  { number: 78, name: "An-Naba'", meaning: "Berita Besar", ayahs: 40 },
  { number: 87, name: "Al-A'la", meaning: "Yang Paling Tinggi", ayahs: 19 },
];

export const QARI_OPTIONS: QariOption[] = [
  { id: "05", name: "Misyari Rasyid Al-Afasi" },
  { id: "03", name: "Abdurrahman As-Sudais" },
  { id: "01", name: "Abdullah Al-Juhany" },
  { id: "02", name: "Abdul Muhsin Al-Qasim" },
  { id: "04", name: "Ibrahim Al-Dossari" },
];

const surahAudioCache = new Map<number, Record<string, string>>();

export async function fetchSurahAudioUrl(
  surahNumber: number,
  qariId = "05"
): Promise<string> {
  const cached = surahAudioCache.get(surahNumber);
  if (cached?.[qariId]) {
    return cached[qariId];
  }

  const res = await fetch(`https://equran.id/api/v2/surat/${surahNumber}`);
  if (!res.ok) {
    throw new Error("Gagal mengambil audio surah dari EQuran.id.");
  }
  const json = await res.json();
  const audioFull: Record<string, string> | undefined = json?.data?.audioFull;
  if (!audioFull || Object.keys(audioFull).length === 0) {
    throw new Error("Audio surah tidak tersedia.");
  }

  surahAudioCache.set(surahNumber, audioFull);
  const url = audioFull[qariId] || audioFull["05"] || Object.values(audioFull)[0];
  if (!url) {
    throw new Error("URL audio qari tidak ditemukan.");
  }
  return url;
}
