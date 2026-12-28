"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  NOTE_MOOD_META,
  type NoteMood,
  type PersonalNote,
  type PomodoroSessionLog,
  type TaskItem,
  type ThemePreference,
  type UserProfile,
  type UserSettings,
} from "@/types";
import { X, MapPin, Palette, Calendar, LocateFixed, Loader2 } from "lucide-react";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  tasks: TaskItem[];
  sessions: PomodoroSessionLog[];
  notes: PersonalNote[];
  settings: UserSettings;
  onSave: (next: UserSettings) => void;
  isDemo: boolean;
  hasGoogleProvider: boolean;
  onConnectGoogle: () => void;
  onRequestGpsLocation?: () => void;
  gpsLoading?: boolean;
}

export function SettingsModal({
  open,
  onClose,
  user,
  tasks,
  sessions,
  notes,
  settings,
  onSave,
  isDemo,
  hasGoogleProvider,
  onConnectGoogle,
  onRequestGpsLocation,
  gpsLoading = false,
}: SettingsModalProps) {
  const [city, setCity] = useState(settings.city);
  const [country, setCountry] = useState(settings.country);
  const [focusMin, setFocusMin] = useState(settings.pomodoroFocusMin);
  const [shortBreakMin, setShortBreakMin] = useState(
    settings.pomodoroShortBreakMin
  );
  const [themeOverride, setThemeOverride] = useState<ThemePreference>(
    settings.themeOverride
  );
  const [googleSync, setGoogleSync] = useState(settings.googleCalendarSync);

  useEffect(() => {
    if (!open) return;
    setCity(settings.city);
    setCountry(settings.country);
    setFocusMin(settings.pomodoroFocusMin);
    setShortBreakMin(settings.pomodoroShortBreakMin);
    setThemeOverride(settings.themeOverride);
    setGoogleSync(settings.googleCalendarSync);
  }, [open, settings]);

  const report = useMemo(() => {
    const doneTasks = tasks.filter((t) => t.status === "done").length;
    const focusSessions = sessions.filter((s) => s.mode === "focus");
    const totalMinutes = focusSessions.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    const moodCount: Record<NoteMood, number> = {
      tenang: 0,
      semangat: 0,
      bersyukur: 0,
      lelah: 0,
    };
    for (const n of notes) {
      moodCount[n.mood] = (moodCount[n.mood] || 0) + 1;
    }
    const topMood = (Object.keys(moodCount) as NoteMood[]).sort(
      (a, b) => moodCount[b] - moodCount[a]
    )[0];

    return {
      doneTasks,
      totalTasks: tasks.length,
      focusCount: focusSessions.length,
      totalMinutes,
      notesCount: notes.length,
      topMood: notes.length > 0 ? NOTE_MOOD_META[topMood].label : "—",
    };
  }, [tasks, sessions, notes]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...settings,
      city: city.trim() || "Bandung",
      country: country.trim() || "Indonesia",
      pomodoroFocusMin: Math.max(5, Math.min(120, focusMin)),
      pomodoroShortBreakMin: Math.max(1, Math.min(30, shortBreakMin)),
      themeOverride,
      googleCalendarSync: googleSync,
    });
    onClose();
  };

  const themes: { id: ThemePreference; label: string; dot: string }[] = [
    { id: "auto", label: "Otomatis", dot: "#FCA311" },
    { id: "subuh", label: "Subuh", dot: "#E5E5E5" },
    { id: "siang", label: "Siang", dot: "#FFFFFF" },
    { id: "maghrib", label: "Maghrib", dot: "#14213D" },
    { id: "malam", label: "Malam", dot: "#000000" },
  ];

  const initials = (user.name || "A")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-[500px] max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FFFFFF] text-[#14213D] shadow-2xl border border-[#E5E5E5] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-extrabold tracking-tight text-[#000000]">
            Pengaturan &amp; Profil
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 bg-[#F2F2F2] hover:bg-[#E5E5E5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Profil & Report Tracker User di bagian paling atas */}
        <div className="mb-5 rounded-xl border border-[#E5E5E5] bg-[#F8F9FB] p-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-[#E5E5E5]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#14213D] text-sm font-extrabold text-[#FCA311]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold text-[#000000] truncate">
                {user.name}
              </div>
              <div className="text-xs text-[#526079] truncate">
                {user.email} · {isDemo ? "Tersimpan lokal" : "Akun tersinkron"}
              </div>
            </div>
          </div>

          {/* Ringkasan Report Tracker */}
          <div className="grid grid-cols-3 divide-x divide-[#E5E5E5] pt-3.5 text-center">
            <div className="px-2">
              <div className="text-lg font-black text-[#000000] tabular-nums">
                {report.doneTasks}/{report.totalTasks}
              </div>
              <div className="text-[11px] font-medium text-[#526079]">
                Tugas beres
              </div>
            </div>
            <div className="px-2">
              <div className="text-lg font-black text-[#000000] tabular-nums">
                {report.focusCount}
              </div>
              <div className="text-[11px] font-medium text-[#526079]">
                Sesi fokus
              </div>
            </div>
            <div className="px-2">
              <div className="text-lg font-black text-[#000000] tabular-nums">
                {report.notesCount}
              </div>
              <div className="text-[11px] font-medium text-[#526079]">
                Catatan
              </div>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] flex items-center justify-between text-[11px] font-medium text-[#526079]">
            <span>Total waktu fokus: {report.totalMinutes} menit</span>
            <span>Suasana dominan: {report.topMood}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-[#E5E5E5] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#000000]">
                <MapPin className="h-3.5 w-3.5 text-[#FCA311]" />
                Lokasi Waktu Salat
              </h3>
              {onRequestGpsLocation && (
                <button
                  type="button"
                  disabled={gpsLoading}
                  onClick={onRequestGpsLocation}
                  className="inline-flex items-center gap-1 rounded-full bg-[#14213D] px-3 py-1 text-[10px] font-bold text-[#FCA311] hover:bg-[#000000] transition cursor-pointer disabled:opacity-60"
                >
                  {gpsLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <LocateFixed className="h-3 w-3" />
                  )}
                  Pakai Lokasiku
                </button>
              )}
            </div>
            {settings.latitude != null && settings.longitude != null && (
              <p className="text-[10px] font-medium text-[#526079]">
                GPS aktif ({settings.latitude.toFixed(3)},{" "}
                {settings.longitude.toFixed(3)}) — jadwal salat menyesuaikan
                posisimu.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#526079] mb-1">
                  Kota
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none focus:border-[#FCA311]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#526079] mb-1">
                  Negara
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none focus:border-[#FCA311]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] p-4 space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#000000]">
              <Palette className="h-3.5 w-3.5 text-[#14213D]" />
              Nuansa Latar
            </h3>
            <div className="flex flex-wrap gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeOverride(t.id)}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    themeOverride === t.id
                      ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                      : "bg-[#F8F9FB] text-[#14213D] border-[#E5E5E5]"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: t.dot }}
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] p-4 space-y-3">
            <h3 className="text-xs font-extrabold text-[#000000]">
              Durasi Pomodoro Default
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#526079] mb-1">
                  Fokus (menit)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={focusMin}
                  onChange={(e) => setFocusMin(Number(e.target.value) || 25)}
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#526079] mb-1">
                  Istirahat pendek (menit)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={shortBreakMin}
                  onChange={(e) =>
                    setShortBreakMin(Number(e.target.value) || 5)
                  }
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#000000]">
                <Calendar className="h-3.5 w-3.5 text-[#FCA311]" />
                Sinkron Google Calendar Events
              </h3>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={googleSync}
                  onChange={(e) => setGoogleSync(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[#D4D4D4] peer-focus:outline-none rounded-full peer peer-checked:bg-[#14213D] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
              </label>
            </div>
            <p className="text-[11px] text-[#526079]">
              {isDemo
                ? "Kamu sedang di Mode Demo. Isi konfigurasi Supabase + Google OAuth di .env.local untuk sinkron otomatis."
                : hasGoogleProvider
                ? "Terhubung ke akun Google. Setiap tugas berjam disimpan sebagai 1 blok fokus."
                : "Hubungkan akun Google agar tugas otomatis tersimpan sebagai event ber-reminder."}
            </p>
            {!hasGoogleProvider && (
              <button
                type="button"
                onClick={onConnectGoogle}
                className="rounded-full bg-[#FCA311] px-4 py-1.5 text-xs font-extrabold text-[#000000] hover:bg-[#E08E05] cursor-pointer"
              >
                Hubungkan Google Calendar
              </button>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E5E5E5] px-5 py-2.5 text-xs font-bold text-[#526079] cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-extrabold text-[#FCA311] hover:bg-[#000000] cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
