import {
  PRAYER_ORDER,
  type PrayerName,
  type PrayerRelation,
  type PrayerTimes,
  type TimeTheme,
} from "@/types";

/**
 * Fallback waktu salat realistis untuk Bandung, Indonesia (WIB)
 * jika Aladhan API tidak dapat diakses / offline.
 */
export function getFallbackPrayerTimes(
  date: string,
  city = "Bandung",
  country = "Indonesia"
): PrayerTimes {
  return {
    date,
    city,
    country,
    subuh: "04:22",
    terbit: "05:38",
    dzuhur: "11:52",
    ashar: "15:14",
    maghrib: "18:04",
    isya: "19:16",
    source: "fallback",
  };
}

/**
 * Ubah "HH:mm" menjadi menit sejak tengah malam.
 */
export function timeToMinutes(hhmm: string): number {
  const clean = hhmm.trim().split(" ")[0]; // buang "(WIB)" jika ada
  const [h, m] = clean.split(":").map((v) => parseInt(v, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Ubah menit sejak tengah malam kembali ke "HH:mm".
 */
export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Ambil waktu salat berdasarkan koordinat GPS (latitude/longitude) dari Aladhan API.
 */
export async function fetchPrayerTimesByCoords(
  dateISO: string,
  latitude: number,
  longitude: number,
  cityLabel = "Lokasimu",
  method = 20
): Promise<PrayerTimes> {
  try {
    const [yyyy, mm, dd] = dateISO.split("-");
    const formattedDate = `${dd}-${mm}-${yyyy}`;
    const url = `https://api.aladhan.com/v1/timings/${formattedDate}?latitude=${latitude}&longitude=${longitude}&method=${method}`;

    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return getFallbackPrayerTimes(dateISO, cityLabel, "Indonesia");
    }
    const json = await res.json();
    const t = json?.data?.timings;
    if (!t?.Fajr || !t?.Dhuhr || !t?.Asr || !t?.Maghrib || !t?.Isha) {
      return getFallbackPrayerTimes(dateISO, cityLabel, "Indonesia");
    }

    const clean = (val: string) => val.split(" ")[0].slice(0, 5);
    return {
      date: dateISO,
      city: cityLabel,
      country: "Indonesia",
      subuh: clean(t.Fajr),
      terbit: t.Sunrise ? clean(t.Sunrise) : undefined,
      dzuhur: clean(t.Dhuhr),
      ashar: clean(t.Asr),
      maghrib: clean(t.Maghrib),
      isya: clean(t.Isha),
      source: "aladhan",
    };
  } catch {
    return getFallbackPrayerTimes(dateISO, cityLabel, "Indonesia");
  }
}

/**
 * Ambil waktu salat untuk kota & tanggal tertentu dari Aladhan API (method 20 = Kemenag RI).
 */
export async function fetchPrayerTimes(
  dateISO: string,
  city = "Bandung",
  country = "Indonesia",
  method = 20
): Promise<PrayerTimes> {
  try {
    const [yyyy, mm, dd] = dateISO.split("-");
    const formattedDate = `${dd}-${mm}-${yyyy}`;
    const url = `https://api.aladhan.com/v1/timingsByCity/${formattedDate}?city=${encodeURIComponent(
      city
    )}&country=${encodeURIComponent(country)}&method=${method}`;

    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return getFallbackPrayerTimes(dateISO, city, country);
    }
    const json = await res.json();
    const t = json?.data?.timings;
    if (!t?.Fajr || !t?.Dhuhr || !t?.Asr || !t?.Maghrib || !t?.Isha) {
      return getFallbackPrayerTimes(dateISO, city, country);
    }

    const clean = (val: string) => val.split(" ")[0].slice(0, 5);
    return {
      date: dateISO,
      city,
      country,
      subuh: clean(t.Fajr),
      terbit: t.Sunrise ? clean(t.Sunrise) : undefined,
      dzuhur: clean(t.Dhuhr),
      ashar: clean(t.Asr),
      maghrib: clean(t.Maghrib),
      isya: clean(t.Isha),
      source: "aladhan",
    };
  } catch {
    return getFallbackPrayerTimes(dateISO, city, country);
  }
}

/**
 * Hitung jam mulai (HH:mm) berdasarkan acuan waktu salat (mis. "ba'da Isya +15m").
 */
export function resolvePrayerAnchoredTime(
  prayerTimes: PrayerTimes,
  anchor: PrayerName,
  relation: PrayerRelation = "sesudah",
  offsetMinutes = 15
): string {
  const baseMin = timeToMinutes(prayerTimes[anchor]);
  const resolved =
    relation === "sebelum"
      ? baseMin - Math.max(0, offsetMinutes)
      : baseMin + Math.max(0, offsetMinutes);
  return minutesToTime(resolved);
}

/**
 * Tentukan blok waktu salat dari sebuah jam "HH:mm".
 */
export function getPrayerSlotForTime(
  time: string | undefined,
  prayerTimes: PrayerTimes
): PrayerName {
  if (!time) return "dzuhur";
  const mins = timeToMinutes(time);
  const subuh = timeToMinutes(prayerTimes.subuh);
  const dzuhur = timeToMinutes(prayerTimes.dzuhur);
  const ashar = timeToMinutes(prayerTimes.ashar);
  const maghrib = timeToMinutes(prayerTimes.maghrib);
  const isya = timeToMinutes(prayerTimes.isya);

  if (mins < dzuhur) {
    return mins >= subuh ? "subuh" : "isya";
  }
  if (mins < ashar) return "dzuhur";
  if (mins < maghrib) return "ashar";
  if (mins < isya) return "maghrib";
  return "isya";
}

/**
 * Tentukan tema warna latar otomatis sesuai waktu salat (Subuh, Siang, Maghrib, Malam).
 */
export function detectTimeTheme(
  nowMinutes: number,
  prayerTimes: PrayerTimes
): TimeTheme {
  const subuh = timeToMinutes(prayerTimes.subuh);
  const terbit = prayerTimes.terbit
    ? timeToMinutes(prayerTimes.terbit) + 30
    : subuh + 90;
  const maghrib = timeToMinutes(prayerTimes.maghrib) - 25;
  const isya = timeToMinutes(prayerTimes.isya) + 10;

  if (nowMinutes >= subuh && nowMinutes < terbit) return "subuh";
  if (nowMinutes >= terbit && nowMinutes < maghrib) return "siang";
  if (nowMinutes >= maghrib && nowMinutes < isya) return "maghrib";
  return "malam";
}

/**
 * Cari waktu salat terdekat berikutnya beserta sisa menitnya.
 * Digunakan oleh Pomodoro yang "sadar waktu salat".
 */
export function getNextPrayer(
  nowMinutes: number,
  prayerTimes: PrayerTimes
): { name: PrayerName; time: string; minutesRemaining: number } {
  for (const name of PRAYER_ORDER) {
    const pMin = timeToMinutes(prayerTimes[name]);
    if (pMin > nowMinutes) {
      return { name, time: prayerTimes[name], minutesRemaining: pMin - nowMinutes };
    }
  }
  // Setelah Isya, berikutnya adalah Subuh besok
  const subuhTomorrow = timeToMinutes(prayerTimes.subuh) + 1440;
  return {
    name: "subuh",
    time: prayerTimes.subuh,
    minutesRemaining: subuhTomorrow - nowMinutes,
  };
}

/**
 * Format durasi menit menjadi teks singkat Bahasa Indonesia.
 */
export function formatCountdownLabel(minutes: number): string {
  if (minutes < 1) return "sebentar lagi";
  if (minutes < 60) return `${Math.round(minutes)} menit lagi`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m === 0 ? `${h} jam lagi` : `${h} jam ${m} mnt lagi`;
}

/**
 * Ambil tanggal lokal hari ini dalam format YYYY-MM-DD.
 */
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}
