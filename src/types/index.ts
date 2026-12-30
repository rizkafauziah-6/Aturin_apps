export type PrayerName = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";
export type PrayerRelation = "sebelum" | "sesudah";
export type EnergyMode = "fokus" | "santai";
export type TaskStatus = "todo" | "in_progress" | "done" | "deferred";
export type TimeTheme = "subuh" | "siang" | "maghrib" | "malam";
export type ThemePreference = "auto" | TimeTheme;
export type PomodoroMode = "focus" | "short_break" | "long_break";
export type PomodoroPreset = "25/5" | "50/10" | "custom";
export type NoteMood = "tenang" | "semangat" | "bersyukur" | "lelah";

export interface PrayerTimes {
  date: string; // YYYY-MM-DD
  city: string;
  country: string;
  subuh: string; // HH:mm
  terbit?: string; // HH:mm
  dzuhur: string; // HH:mm
  ashar: string; // HH:mm
  maghrib: string; // HH:mm
  isya: string; // HH:mm
  source: "aladhan" | "fallback";
}

export interface TaskItem {
  id: string;
  userId?: string;
  title: string;
  notes?: string;
  firstStep?: string;
  scheduledDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  durationMinutes: number;
  prayerAnchor?: PrayerName;
  prayerRelation?: PrayerRelation;
  prayerOffsetMinutes: number;
  energyMode: EnergyMode;
  estimatedPomodoros: number;
  completedPomodoros: number;
  status: TaskStatus;
  reminderMinutes: number;
  googleEventId?: string | null;
  googleEventSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PomodoroSessionLog {
  id: string;
  taskId?: string | null;
  taskTitle?: string;
  mode: PomodoroMode;
  durationMinutes: number;
  completedAt: string;
  sessionDate: string; // YYYY-MM-DD
}

export interface ParkingLotNote {
  id: string;
  taskId?: string | null;
  content: string;
  resolved: boolean;
  createdAt: string;
}

export interface PersonalNote {
  id: string;
  userId?: string;
  title?: string;
  content: string;
  mood: NoteMood;
  tag?: string;
  /** Prompt Jurnal opsional (sesuai desain baru) */
  grateful?: string;
  improve?: string;
  noteDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface MuhasabahReflection {
  id: string;
  weekStart: string; // YYYY-MM-DD
  wentWell: string;
  toImprove: string;
  nextIntention: string;
  createdAt: string;
}

export interface UserSettings {
  displayName: string;
  email?: string;
  city: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
  timezone: string;
  prayerMethod: number; // 20 = Kemenag RI
  pomodoroFocusMin: number;
  pomodoroShortBreakMin: number;
  pomodoroLongBreakMin: number;
  themeOverride: ThemePreference;
  googleCalendarSync: boolean;
  googleCalendarId: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  isDemo: boolean;
  hasGoogleProvider: boolean;
  googleAccessToken?: string | null;
}

export const PRAYER_LABELS: Record<PrayerName, string> = {
  subuh: "Subuh",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

export const PRAYER_ORDER: PrayerName[] = [
  "subuh",
  "dzuhur",
  "ashar",
  "maghrib",
  "isya",
];

export const NOTE_MOOD_META: Record<
  NoteMood,
  { label: string; emoji: string; hint: string }
> = {
  tenang: { label: "Tenang", emoji: "🌿", hint: "Hati adem & stabil" },
  semangat: { label: "Semangat", emoji: "✨", hint: "Lagi enak buat gerak" },
  bersyukur: { label: "Bersyukur", emoji: "🤍", hint: "Ada hal baik hari ini" },
  lelah: { label: "Lelah", emoji: "🌙", hint: "Waktunya pelan-pelan" },
};

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: "Teman Fokus",
  city: "Bandung",
  country: "Indonesia",
  latitude: null,
  longitude: null,
  timezone: "Asia/Jakarta",
  prayerMethod: 20,
  pomodoroFocusMin: 25,
  pomodoroShortBreakMin: 5,
  pomodoroLongBreakMin: 15,
  themeOverride: "auto",
  googleCalendarSync: true,
  googleCalendarId: "primary",
};
