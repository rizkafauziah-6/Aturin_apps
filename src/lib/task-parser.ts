import type {
  EnergyMode,
  PrayerName,
  PrayerRelation,
  PrayerTimes,
} from "@/types";
import { resolvePrayerAnchoredTime } from "./prayer-times";

export interface ParsedTaskInput {
  title: string;
  prayerAnchor?: PrayerName;
  prayerRelation?: PrayerRelation;
  prayerOffsetMinutes: number;
  startTime?: string;
  estimatedPomodoros: number;
  energyMode: EnergyMode;
  durationMinutes: number;
}

const PRAYER_PATTERNS: { key: PrayerName; regex: RegExp }[] = [
  { key: "subuh", regex: /\b(subuh|shubuh|fajr)\b/i },
  { key: "dzuhur", regex: /\b(dzuhur|zuhur|dhuhur|dhuhr)\b/i },
  { key: "ashar", regex: /\b(ashar|asar|asr)\b/i },
  { key: "maghrib", regex: /\b(maghrib|magrib)\b/i },
  { key: "isya", regex: /\b(isya|isha)\b/i },
];

/**
 * Parser input bahasa bebas (Bahasa Indonesia + istilah salat).
 * Contoh:
 * - "Belajar struktur data ba'da Isya 2 sesi"
 * - "Review catatan sebelum Dzuhur santai"
 * - "Revisi BAB 1 jam 09:30 3 sesi"
 */
export function parseNaturalTaskInput(
  rawInput: string,
  prayerTimes: PrayerTimes,
  focusMinutes = 25
): ParsedTaskInput {
  let working = rawInput.trim();
  let prayerAnchor: PrayerName | undefined;
  let prayerRelation: PrayerRelation | undefined;
  let prayerOffsetMinutes = 15;
  let startTime: string | undefined;
  let estimatedPomodoros = 1;
  let energyMode: EnergyMode = "fokus";

  // 1. Deteksi jumlah sesi pomodoro (mis: "2 sesi", "3 pomodoro", "2x")
  const sesiMatch = working.match(/\b(\d{1,2})\s*(sesi|pomodoro|pomo|x)\b/i);
  if (sesiMatch) {
    estimatedPomodoros = Math.min(12, Math.max(1, parseInt(sesiMatch[1], 10)));
    working = working.replace(sesiMatch[0], " ");
  }

  // 2. Deteksi mode energi
  if (/\b(santai|ringan|easy|chill)\b/i.test(working)) {
    energyMode = "santai";
    working = working.replace(/\b(santai|ringan|easy|chill)\b/i, " ");
  } else if (/\b(fokus|berat|deep|urgent)\b/i.test(working)) {
    energyMode = "fokus";
    working = working.replace(/\b(fokus|berat|deep|urgent)\b/i, " ");
  }

  // 3. Deteksi acuan waktu salat (mis: "ba'da Isya", "setelah Subuh", "sebelum Maghrib")
  for (const p of PRAYER_PATTERNS) {
    const relRegex = new RegExp(
      `\\b(ba['’]?da|bada|setelah|sesudah|habis|sebelum|menjelang)\\s+${p.regex.source}`,
      "i"
    );
    const match = working.match(relRegex);
    if (match) {
      prayerAnchor = p.key;
      const relWord = match[1].toLowerCase();
      prayerRelation =
        relWord === "sebelum" || relWord === "menjelang"
          ? "sebelum"
          : "sesudah";
      prayerOffsetMinutes = prayerRelation === "sebelum" ? 45 : 15;
      working = working.replace(match[0], " ");
      break;
    }
    if (p.regex.test(working)) {
      prayerAnchor = p.key;
      prayerRelation = "sesudah";
      prayerOffsetMinutes = 15;
      working = working.replace(p.regex, " ");
      break;
    }
  }

  // 4. Deteksi jam eksplisit (mis: "jam 09:30", "pukul 14.00", "08:00")
  const timeMatch = working.match(
    /(?:\b(?:jam|pukul|at)\s*)?(\b[01]?\d|2[0-3])[:.](\d{2})\b/i
  );
  if (timeMatch) {
    const hh = String(parseInt(timeMatch[1], 10)).padStart(2, "0");
    const mm = timeMatch[2];
    startTime = `${hh}:${mm}`;
    working = working.replace(timeMatch[0], " ");
  } else if (prayerAnchor) {
    startTime = resolvePrayerAnchoredTime(
      prayerTimes,
      prayerAnchor,
      prayerRelation ?? "sesudah",
      prayerOffsetMinutes
    );
  }

  // Bersihkan spasi berlebih
  const cleanedTitle = working
    .replace(/\s{2,}/g, " ")
    .replace(/^[-–—,\s]+|[-–—,\s]+$/g, "")
    .trim();

  return {
    title: cleanedTitle || rawInput.trim(),
    prayerAnchor,
    prayerRelation,
    prayerOffsetMinutes,
    startTime,
    estimatedPomodoros,
    energyMode,
    durationMinutes: estimatedPomodoros * focusMinutes,
  };
}
