"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_SETTINGS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  type EnergyMode,
  type NoteMood,
  type ParkingLotNote,
  type PersonalNote,
  type PomodoroMode,
  type PomodoroSessionLog,
  type PrayerName,
  type PrayerTimes,
  type TaskItem,
  type TimeTheme,
  type UserProfile,
  type UserSettings,
} from "@/types";
import {
  detectTimeTheme,
  formatCountdownLabel,
  getCurrentMinutes,
  getFallbackPrayerTimes,
  getNextPrayer,
  getPrayerSlotForTime,
  getTodayISO,
  resolvePrayerAnchoredTime,
  timeToMinutes,
} from "@/lib/prayer-times";
import { parseNaturalTaskInput } from "@/lib/task-parser";
import {
  createSeedNotes,
  createSeedParkingLot,
  createSeedSessions,
  createSeedTasks,
} from "@/lib/demo-data";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { AuthScreens } from "./AuthScreens";
import { BlobBackdrop } from "./BlobBackdrop";
import { Mascot } from "./Mascot";
import { IslamicGeometryBloom } from "./IslamicGeometryBloom";
import { TaskModal } from "./TaskModal";
import { PomodoroModal } from "./PomodoroModal";
import { MuhasabahModal } from "./MuhasabahModal";
import { SettingsModal } from "./SettingsModal";
import { NotesTrackerSection } from "./NotesTrackerSection";
import {
  Plus,
  Play,
  CalendarCheck,
  CalendarPlus,
  Check,
  Edit3,
  Trash2,
  BarChart3,
  Settings,
  LogOut,
  Sparkles,
  Zap,
  Coffee,
  Clock,
  Split,
  CalendarClock,
  ArrowRight,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  MapPin,
  LocateFixed,
  Loader2,
  NotebookPen,
} from "lucide-react";

const STORAGE_KEYS = {
  demoSession: "aturin_demo_session_v1",
  tasks: "aturin_tasks_v1",
  sessions: "aturin_sessions_v1",
  parking: "aturin_parking_v1",
  notes: "aturin_notes_v1",
  settings: "aturin_settings_v1",
};

const THEME_META: Record<
  TimeTheme,
  { label: string; icon: React.ReactNode; greeting: string }
> = {
  subuh: {
    label: "Subuh",
    icon: <Sunrise className="h-3.5 w-3.5" />,
    greeting: "Selamat pagi, semoga harimu berkah",
  },
  siang: {
    label: "Siang",
    icon: <Sun className="h-3.5 w-3.5" />,
    greeting: "Yuk lanjut pelan-pelan",
  },
  maghrib: {
    label: "Maghrib",
    icon: <Sunset className="h-3.5 w-3.5" />,
    greeting: "Sudah sore, cukupkan secukupnya ya",
  },
  malam: {
    label: "Malam",
    icon: <Moon className="h-3.5 w-3.5" />,
    greeting: "Malam yang tenang buat beresin sedikit-sedikit",
  },
};

export function RemindMeApp() {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes>(() =>
    getFallbackPrayerTimes(getTodayISO(), "Bandung", "Indonesia")
  );
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [sessions, setSessions] = useState<PomodoroSessionLog[]>([]);
  const [parkingLot, setParkingLot] = useState<ParkingLotNote[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [nowMinutes, setNowMinutes] = useState<number>(getCurrentMinutes());
  const [gpsLoading, setGpsLoading] = useState(false);

  // UI state
  const [activePage, setActivePage] = useState<"schedule" | "notes">("schedule");
  const [quickInput, setQuickInput] = useState("");
  const [energyFilter, setEnergyFilter] = useState<"all" | EnergyMode>("all");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [defaultPrayerAnchor, setDefaultPrayerAnchor] =
    useState<PrayerName>("isya");
  const [pomodoroTask, setPomodoroTask] = useState<TaskItem | null>(null);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [muhasabahOpen, setMuhasabahOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncingTaskId, setSyncingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  // Load initial data from localStorage / Supabase
  useEffect(() => {
    const loadState = async () => {
      try {
        const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);
        if (savedSettings) {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
        }

        const savedTasks = localStorage.getItem(STORAGE_KEYS.tasks);
        const savedSessions = localStorage.getItem(STORAGE_KEYS.sessions);
        const savedParking = localStorage.getItem(STORAGE_KEYS.parking);
        const savedNotes = localStorage.getItem(STORAGE_KEYS.notes);

        if (savedTasks) {
          setTasks(JSON.parse(savedTasks));
        } else {
          setTasks(createSeedTasks(getTodayISO()));
        }
        if (savedSessions) {
          setSessions(JSON.parse(savedSessions));
        } else {
          setSessions(createSeedSessions(getTodayISO()));
        }
        if (savedParking) {
          setParkingLot(JSON.parse(savedParking));
        } else {
          setParkingLot(createSeedParkingLot());
        }
        if (savedNotes) {
          setNotes(JSON.parse(savedNotes));
        } else {
          setNotes(createSeedNotes(getTodayISO()));
        }

        if (isSupabaseConfigured()) {
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email || "",
              name:
                session.user.user_metadata?.full_name ||
                session.user.user_metadata?.name ||
                session.user.email?.split("@")[0] ||
                "Pengguna",
              avatarUrl: session.user.user_metadata?.avatar_url,
              isDemo: false,
              hasGoogleProvider:
                session.user.app_metadata?.provider === "google" ||
                Boolean(session.provider_token),
              googleAccessToken: session.provider_token ?? null,
            });
            setHydrated(true);
            return;
          }
        }

        const savedDemo = localStorage.getItem(STORAGE_KEYS.demoSession);
        if (savedDemo) {
          setUser(JSON.parse(savedDemo));
        }
      } catch {
        setTasks(createSeedTasks(getTodayISO()));
        setSessions(createSeedSessions(getTodayISO()));
        setParkingLot(createSeedParkingLot());
        setNotes(createSeedNotes(getTodayISO()));
      } finally {
        setHydrated(true);
      }
    };

    loadState();
  }, []);

  // Save local state whenever updated
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
  }, [sessions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.parking, JSON.stringify(parkingLot));
  }, [parkingLot, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
  }, [notes, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings, hydrated]);

  // Update clock every 60s for live prayer awareness & time theme
  useEffect(() => {
    const id = setInterval(() => {
      setNowMinutes(getCurrentMinutes());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Fetch prayer times from our API route (supports GPS coords!)
  useEffect(() => {
    let active = true;
    const loadPrayers = async () => {
      try {
        const params = new URLSearchParams({
          date: selectedDate,
          city: settings.city,
          country: settings.country,
          method: String(settings.prayerMethod),
        });
        if (settings.latitude != null && settings.longitude != null) {
          params.set("lat", String(settings.latitude));
          params.set("lng", String(settings.longitude));
        }
        const res = await fetch(`/api/prayer-times?${params.toString()}`);
        if (!res.ok) return;
        const data: PrayerTimes = await res.json();
        if (active) setPrayerTimes(data);
      } catch {
        // Fallback already active
      }
    };
    loadPrayers();
    return () => {
      active = false;
    };
  }, [
    selectedDate,
    settings.city,
    settings.country,
    settings.latitude,
    settings.longitude,
    settings.prayerMethod,
  ]);

  // Minta izin GPS untuk melacak lokasi & menyesuaikan waktu salat
  const handleRequestGpsLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      showToast("Browser kamu belum mendukung fitur lokasi GPS.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let detectedCity = "Lokasimu sekarang";
        try {
          const geoRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=id`
          );
          if (geoRes.ok) {
            const geoJson = await geoRes.json();
            detectedCity =
              geoJson.city ||
              geoJson.locality ||
              geoJson.principalSubdivision ||
              detectedCity;
          }
        } catch {
          // Safe fallback name
        }

        setSettings((prev) => ({
          ...prev,
          latitude,
          longitude,
          city: detectedCity,
        }));
        setGpsLoading(false);
        showToast(`Lokasi ketemu! Jadwal salat ikut ${detectedCity}.`);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast(
            "Izin lokasi ditolak. Kamu tetap bisa ubah kota di Pengaturan."
          );
        } else {
          showToast("Belum bisa mendeteksi lokasimu. Coba lagi sebentar ya.");
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, [showToast]);

  // Load user notes from Supabase when authenticated
  useEffect(() => {
    if (!user || user.isDemo || !isSupabaseConfigured()) return;
    let active = true;
    const loadRemoteNotes = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("user_notes")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data && active) {
          setNotes(
            data.map((row) => ({
              id: row.id,
              userId: row.user_id,
              title: row.title || undefined,
              content: row.content,
              mood: row.mood as NoteMood,
              tag: row.tag || undefined,
              noteDate: row.note_date,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            }))
          );
        }
      } catch {
        // Keep local copy gracefully
      }
    };
    void loadRemoteNotes();
    return () => {
      active = false;
    };
  }, [user]);

  const handleAddPersonalNote = async (payload: {
    title?: string;
    content: string;
    mood: NoteMood;
    tag?: string;
    noteDate: string;
  }) => {
    const now = new Date().toISOString();
    const localNote: PersonalNote = {
      id: `note-${Date.now()}`,
      userId: user?.id,
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [localNote, ...prev]);
    showToast("Catatanmu tersimpan di profil.");

    if (user && !user.isDemo && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("user_notes")
          .insert({
            user_id: user.id,
            title: payload.title || null,
            content: payload.content,
            mood: payload.mood,
            tag: payload.tag || null,
            note_date: payload.noteDate,
          })
          .select()
          .single();
        if (data) {
          setNotes((prev) =>
            prev.map((n) => (n.id === localNote.id ? { ...n, id: data.id } : n))
          );
        }
      } catch {
        // Kept locally
      }
    }
  };

  const handleUpdatePersonalNote = async (
    id: string,
    patch: { title?: string; content: string; mood: NoteMood; tag?: string }
  ) => {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n))
    );
    showToast("Catatan diperbarui.");

    if (user && !user.isDemo && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase
          .from("user_notes")
          .update({
            content: patch.content,
            mood: patch.mood,
            updated_at: now,
          })
          .eq("id", id);
      } catch {
        // Kept locally
      }
    }
  };

  const handleDeletePersonalNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast("Catatan dihapus.");

    if (user && !user.isDemo && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from("user_notes").delete().eq("id", id);
      } catch {
        // Ignore
      }
    }
  };

  // Apply dynamic time-of-day theme to <html>
  const activeTimeTheme: TimeTheme = useMemo(() => {
    if (settings.themeOverride !== "auto") return settings.themeOverride;
    return detectTimeTheme(nowMinutes, prayerTimes);
  }, [settings.themeOverride, nowMinutes, prayerTimes]);

  useEffect(() => {
    document.documentElement.setAttribute("data-time-theme", activeTimeTheme);
  }, [activeTimeTheme]);

  // Sync task with Google Calendar Events API
  const syncTaskToGoogleCalendar = useCallback(
    async (task: TaskItem) => {
      if (!task.startTime) {
        showToast("Tambahkan jam mulai dulu untuk sinkron ke Google Calendar.");
        return;
      }
      setSyncingTaskId(task.id);
      try {
        const res = await fetch("/api/google-calendar/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: task.title,
            notes: task.notes,
            firstStep: task.firstStep,
            scheduledDate: task.scheduledDate,
            startTime: task.startTime,
            durationMinutes: task.durationMinutes,
            reminderMinutes: task.reminderMinutes,
            timezone: settings.timezone,
            calendarId: settings.googleCalendarId,
            googleEventId: task.googleEventId,
            providerToken: user?.googleAccessToken || undefined,
          }),
        });
        const data = await res.json();
        if (data.synced && data.eventId) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === task.id
                ? {
                    ...t,
                    googleEventId: data.eventId,
                    googleEventSyncedAt: data.syncedAt,
                  }
                : t
            )
          );
          showToast("Berhasil disinkronkan ke Google Calendar!");
        } else if (data.reason === "missing_google_token") {
          showToast(
            "Hubungkan akun Google di Pengaturan untuk sinkronisasi otomatis."
          );
        } else {
          showToast(data.message || "Belum bisa sinkron ke Google Calendar.");
        }
      } catch {
        showToast("Koneksi ke Google Calendar gagal.");
      } finally {
        setSyncingTaskId(null);
      }
    },
    [settings.timezone, settings.googleCalendarId, user, showToast]
  );

  // Handlers: Auth
  const handleDemoLogin = (name?: string, email?: string) => {
    const profile: UserProfile = {
      id: "demo-user",
      name: name || settings.displayName || "Teman Fokus",
      email: email || "demo@aturin.app",
      isDemo: true,
      hasGoogleProvider: false,
    };
    setUser(profile);
    localStorage.setItem(STORAGE_KEYS.demoSession, JSON.stringify(profile));
    if (name) {
      setSettings((s) => ({ ...s, displayName: name }));
    }
    showToast("Selamat datang di Aturin! Data tersimpan lokal di browser.");
  };

  const handleSupabaseAuthenticated = async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      setUser({
        id: session.user.id,
        email: session.user.email || "",
        name:
          session.user.user_metadata?.full_name ||
          session.user.email?.split("@")[0] ||
          "Pengguna",
        isDemo: false,
        hasGoogleProvider:
          session.user.app_metadata?.provider === "google" ||
          Boolean(session.provider_token),
        googleAccessToken: session.provider_token ?? null,
      });
    }
  };

  const handleConnectGoogle = async () => {
    if (!isSupabaseConfigured()) {
      showToast(
        "Isi NEXT_PUBLIC_SUPABASE_URL & KEY di .env.local untuk aktifkan Google OAuth."
      );
      return;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: "https://www.googleapis.com/auth/calendar.events",
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
  };

  const handleSignOut = async () => {
    if (!user?.isDemo && isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    localStorage.removeItem(STORAGE_KEYS.demoSession);
    setUser(null);
  };

  // Handlers: Tasks
  const handleSaveTask = (
    payload: Omit<TaskItem, "id" | "createdAt" | "updatedAt">,
    editingId?: string
  ) => {
    const now = new Date().toISOString();
    if (editingId) {
      const updated = tasks.map((t) =>
        t.id === editingId ? { ...t, ...payload, updatedAt: now } : t
      );
      setTasks(updated);
      showToast("Tugas diperbarui.");
      const target = updated.find((t) => t.id === editingId);
      if (target && settings.googleCalendarSync && user?.hasGoogleProvider) {
        void syncTaskToGoogleCalendar(target);
      }
    } else {
      const newTask: TaskItem = {
        ...payload,
        id: `task-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [...prev, newTask]);
      showToast("Tugas ditambahkan ke timeline!");
      if (settings.googleCalendarSync && user?.hasGoogleProvider) {
        void syncTaskToGoogleCalendar(newTask);
      }
    }
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    const parsed = parseNaturalTaskInput(
      quickInput,
      prayerTimes,
      settings.pomodoroFocusMin
    );
    const now = new Date().toISOString();
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: parsed.title,
      scheduledDate: selectedDate,
      startTime:
        parsed.startTime ||
        resolvePrayerAnchoredTime(prayerTimes, "isya", "sesudah", 15),
      durationMinutes: parsed.durationMinutes,
      prayerAnchor: parsed.prayerAnchor,
      prayerRelation: parsed.prayerRelation,
      prayerOffsetMinutes: parsed.prayerOffsetMinutes,
      energyMode: parsed.energyMode,
      estimatedPomodoros: parsed.estimatedPomodoros,
      completedPomodoros: 0,
      status: "todo",
      reminderMinutes: 10,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    };
    setTasks((prev) => [...prev, newTask]);
    setQuickInput("");
    showToast(
      `Terjadwal pukul ${newTask.startTime} (${newTask.estimatedPomodoros} sesi)!`
    );
    if (settings.googleCalendarSync && user?.hasGoogleProvider) {
      void syncTaskToGoogleCalendar(newTask);
    }
  };

  const handleToggleDone = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: t.status === "done" ? "todo" : "done",
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast("Tugas dihapus.");
  };

  // Non-guilt missed task actions (Jadwal ulang, Pecah, Lepas)
  const handleRescheduleNextPrayer = (task: TaskItem) => {
    const next = getNextPrayer(nowMinutes, prayerTimes);
    const newTime = resolvePrayerAnchoredTime(
      prayerTimes,
      next.name,
      "sesudah",
      15
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              prayerAnchor: next.name,
              prayerRelation: "sesudah",
              prayerOffsetMinutes: 15,
              startTime: newTime,
              status: "todo",
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    showToast(
      `Dijadwalkan ulang ke ba'da ${PRAYER_LABELS[next.name]} (${newTime}).`
    );
  };

  const handleSplitTask = (task: TaskItem) => {
    const now = new Date().toISOString();
    const half = Math.max(1, Math.ceil(task.estimatedPomodoros / 2));
    const part2: TaskItem = {
      ...task,
      id: `task-${Date.now()}-b`,
      title: `${task.title} (Bagian 2)`,
      estimatedPomodoros: Math.max(1, task.estimatedPomodoros - half),
      completedPomodoros: 0,
      status: "todo",
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    };
    setTasks((prev) =>
      prev
        .map((t) =>
          t.id === task.id
            ? {
                ...t,
                title: t.title.includes("(Bagian")
                  ? t.title
                  : `${t.title} (Bagian 1)`,
                estimatedPomodoros: half,
                durationMinutes: half * settings.pomodoroFocusMin,
                updatedAt: now,
              }
            : t
        )
        .concat(part2)
    );
    showToast("Tugas dipecah menjadi 2 bagian yang lebih ringan!");
  };

  const handleDeferTask = (task: TaskItem) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, status: "deferred", updatedAt: new Date().toISOString() }
          : t
      )
    );
    showToast("Tugas dilepas sementara tanpa beban.");
  };

  // Handlers: Pomodoro & Parking Lot
  const handleCompletePomodoro = (
    taskId: string | null,
    mode: PomodoroMode,
    durationMinutes: number
  ) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    const log: PomodoroSessionLog = {
      id: `sess-${Date.now()}`,
      taskId,
      taskTitle: targetTask?.title,
      mode,
      durationMinutes,
      completedAt: new Date().toISOString(),
      sessionDate: selectedDate,
    };
    setSessions((prev) => [...prev, log]);

    if (mode === "focus" && taskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                completedPomodoros: t.completedPomodoros + 1,
                status: t.status === "todo" ? "in_progress" : t.status,
                updatedAt: new Date().toISOString(),
              }
            : t
        )
      );
      showToast("Alhamdulillah! 1 kelopak pola geometris tumbuh.");
    } else if (mode === "focus") {
      showToast("Sesi fokus selesai! 1 kelopak pola geometris tumbuh.");
    }
  };

  const handleAddParkingNote = (content: string, taskId?: string) => {
    const note: ParkingLotNote = {
      id: `park-${Date.now()}`,
      taskId,
      content,
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    setParkingLot((prev) => [note, ...prev]);
  };

  const handleToggleParkingNote = (id: string) => {
    setParkingLot((prev) =>
      prev.map((n) => (n.id === id ? { ...n, resolved: !n.resolved } : n))
    );
  };

  // Derived data for timeline
  const todayCompletedFocus = useMemo(
    () =>
      sessions.filter(
        (s) => s.mode === "focus" && s.sessionDate === selectedDate
      ).length,
    [sessions, selectedDate]
  );

  const nextPrayer = useMemo(
    () => getNextPrayer(nowMinutes, prayerTimes),
    [nowMinutes, prayerTimes]
  );

  const groupedTasks = useMemo(() => {
    const dayTasks = tasks.filter(
      (t) =>
        t.scheduledDate === selectedDate &&
        t.status !== "deferred" &&
        (energyFilter === "all" || t.energyMode === energyFilter)
    );

    const groups: Record<PrayerName, TaskItem[]> = {
      subuh: [],
      dzuhur: [],
      ashar: [],
      maghrib: [],
      isya: [],
    };

    for (const task of dayTasks) {
      const slot =
        task.prayerAnchor || getPrayerSlotForTime(task.startTime, prayerTimes);
      groups[slot].push(task);
    }

    for (const key of PRAYER_ORDER) {
      groups[key].sort(
        (a, b) =>
          timeToMinutes(a.startTime || "23:59") -
          timeToMinutes(b.startTime || "23:59")
      );
    }

    return groups;
  }, [tasks, selectedDate, energyFilter, prayerTimes]);

  const deferredTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.scheduledDate === selectedDate && t.status === "deferred"
      ),
    [tasks, selectedDate]
  );

  const activePomodoroTask = useMemo(
    () => tasks.find((t) => t.id === pomodoroTask?.id) || null,
    [tasks, pomodoroTask]
  );

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#14213D]">
        <div className="flex flex-col items-center gap-3">
          <Mascot
            variant="face-only"
            size={160}
            mood="idle"
            className="animate-float"
          />
          <p className="text-sm font-extrabold text-[#FCA311]">
            Menyiapkan Aturin...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreens
        onDemoLogin={handleDemoLogin}
        onAuthenticated={handleSupabaseAuthenticated}
      />
    );
  }

  const isDark = false;
  const doneCount = tasks.filter(
    (t) => t.scheduledDate === selectedDate && t.status === "done"
  ).length;
  const activeTotalCount = tasks.filter(
    (t) => t.scheduledDate === selectedDate && t.status !== "deferred"
  ).length;

  return (
    <div className="relative min-h-screen pb-24">
      <BlobBackdrop />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-full bg-[#000000] text-[#FCA311] px-5 py-2.5 text-xs font-extrabold shadow-xl border border-[#FCA311]/40 flex items-center gap-2 whitespace-nowrap">
          <Sparkles className="h-3.5 w-3.5" />
          {toast}
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[960px] px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#14213D] p-1.5 shadow-sm border border-[#FCA311]/30">
              <Mascot variant="face-only" size={44} mood="idle" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                  Aturin<span className="text-[#FCA311]">.</span>
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    const order: ("auto" | TimeTheme)[] = [
                      "subuh",
                      "siang",
                      "maghrib",
                      "malam",
                      "auto",
                    ];
                    const nextIdx =
                      (order.indexOf(settings.themeOverride) + 1) %
                      order.length;
                    const next = order[nextIdx];
                    setSettings((s) => ({ ...s, themeOverride: next }));
                    showToast(
                      next === "auto"
                        ? "Latar otomatis mengikuti waktu salat."
                        : `Latar diganti ke nuansa ${THEME_META[next].label}.`
                    );
                  }}
                  title="Ketuk untuk ganti nuansa latar (Subuh / Siang / Maghrib / Malam)"
                  className="inline-flex items-center gap-1 rounded-full bg-[#FCA311] px-2.5 py-0.5 text-[10px] font-extrabold text-[#000000] hover:bg-[#E08E05] transition cursor-pointer"
                >
                  {THEME_META[activeTimeTheme].icon}
                  {THEME_META[activeTimeTheme].label}
                </button>
              </div>
              <p
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                {THEME_META[activeTimeTheme].greeting}, {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setActivePage((p) => (p === "notes" ? "schedule" : "notes"))
              }
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                activePage === "notes"
                  ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                  : ""
              }`}
              style={
                activePage === "notes"
                  ? undefined
                  : {
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }
              }
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Catatan</span>
            </button>
            <button
              type="button"
              onClick={() => setMuhasabahOpen(true)}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Muhasabah</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 rounded-full p-2 sm:px-3.5 sm:py-2 text-xs font-bold border transition cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
              title="Pengaturan"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full p-2 text-xs font-bold border transition cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
              title="Keluar"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {activePage === "notes" ? (
          <NotesTrackerSection
            notes={notes}
            onAddNote={handleAddPersonalNote}
            onUpdateNote={handleUpdatePersonalNote}
            onDeleteNote={handleDeletePersonalNote}
            onBackToSchedule={() => setActivePage("schedule")}
          />
        ) : (
          <>
            {/* Hero Summary Card */}
        <section className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 rounded-2xl bg-[#14213D] text-[#FFFFFF] border border-[#14213D] p-5 sm:p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-5 overflow-hidden relative">
            {/* Aksen gelombang organik + garis kontur tipis elegan */}
            <svg
              viewBox="0 0 420 260"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 h-full w-[62%] sm:w-[55%]"
              preserveAspectRatio="none"
            >
              <path
                d="M170 0C148 56 176 112 238 134C298 156 322 208 292 260H420V0H170Z"
                fill="#FCA311"
                fillOpacity="0.14"
              />
              <path
                d="M250 0C226 62 262 118 320 144C364 164 386 210 368 260H420V0H250Z"
                fill="#FCA311"
                fillOpacity="0.12"
              />
              <path
                d="M150 -8C128 60 162 122 228 148C294 174 316 218 286 270"
                stroke="#FCA311"
                strokeOpacity="0.42"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M214 -10C196 50 232 106 296 132C352 154 378 202 356 268"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex-1 z-10 w-full">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                  <MapPin className="h-3 w-3 text-[#FCA311]" />
                  {settings.city}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FCA311]/20 text-[#FCA311] px-2.5 py-1">
                  <Clock className="h-3 w-3" />
                  {PRAYER_LABELS[nextPrayer.name]} {nextPrayer.time} ·{" "}
                  {formatCountdownLabel(nextPrayer.minutesRemaining)}
                </span>
              </div>

              <h2 className="mt-3 text-2xl sm:text-[28px] font-extrabold leading-tight tracking-tight">
                {doneCount} dari {activeTotalCount} hal sudah beres hari ini
              </h2>
              <p className="mt-1 text-xs text-[#E5E5E5]/80 max-w-[380px]">
                Nggak usah buru-buru. Kalau ada yang lewat sedikit, atur ulang
                aja pelan-pelan — setiap sesi fokusmu tetap berarti.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCA311] px-4 py-2.5 text-xs font-extrabold text-[#000000] hover:bg-[#E08E05] active:scale-[0.98] transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Tugas Baru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPomodoroTask(null);
                    setPomodoroOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] hover:bg-white/20 transition cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 text-[#FCA311]" />
                  Pomodoro Bebas
                </button>
              </div>
            </div>

            <div className="shrink-0 flex flex-col items-center z-10">
              <IslamicGeometryBloom
                completedSessions={todayCompletedFocus}
                goalSessions={8}
                size={128}
              />
              <span className="mt-1 text-[10px] font-bold tracking-wide text-[#E5E5E5]/80">
                Target fokus harian
              </span>
            </div>
          </div>

          {/* Card Kanan: Jadwal Salat Ringkas */}
          <div
            className="md:col-span-4 rounded-2xl p-5 border shadow-xs flex flex-col justify-between"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider opacity-70">
                  Jadwal Salat
                </h3>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-xl px-2 py-1 text-[11px] font-bold outline-none cursor-pointer"
                  style={{ backgroundColor: "var(--bg-surface-muted)" }}
                />
              </div>
              <div className="space-y-1.5">
                {PRAYER_ORDER.map((p) => {
                  const isNext = nextPrayer.name === p;
                  return (
                    <div
                      key={p}
                      className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        isNext
                          ? "bg-[#FCA311] text-[#000000]"
                          : ""
                      }`}
                      style={
                        isNext
                          ? undefined
                          : { backgroundColor: "var(--bg-surface-muted)" }
                      }
                    >
                      <span>{PRAYER_LABELS[p]}</span>
                      <span className="tabular-nums">{prayerTimes[p]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <p
                className="text-[10px] font-semibold truncate"
                style={{ color: "var(--text-secondary)" }}
              >
                {settings.latitude != null
                  ? `GPS aktif · ${settings.city}`
                  : prayerTimes.source === "aladhan"
                  ? `Sesuai jadwal ${settings.city}`
                  : "Jadwal cadangan offline"}
              </p>
              <button
                type="button"
                disabled={gpsLoading}
                onClick={handleRequestGpsLocation}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#14213D] px-2.5 py-1 text-[10px] font-bold text-[#FCA311] hover:bg-[#000000] transition cursor-pointer disabled:opacity-60"
                title="Izinkan GPS untuk otomatis menyesuaikan waktu salat"
              >
                {gpsLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <LocateFixed className="h-3 w-3" />
                )}
                Lokasiku
              </button>
            </div>
          </div>
        </section>

        {/* Quick Add Natural Language Bar + Energy Filter */}
        <section className="mt-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <form
            onSubmit={handleQuickAdd}
            className="flex-1 flex items-center gap-2 rounded-xl p-1.5 border shadow-xs"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span className="pl-2.5 text-[#FCA311]">
              <Sparkles className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={`Tulis langsung tugas & waktunya, mis: "Baca buku ba'da Isya 2 sesi"`}
              className="flex-1 bg-transparent py-2 text-xs sm:text-sm font-semibold outline-none placeholder:opacity-55"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#14213D] px-4 py-2 text-xs font-extrabold text-[#FCA311] hover:bg-[#000000] transition cursor-pointer"
            >
              Tambah
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div
            className="inline-flex rounded-2xl p-1 border self-start sm:self-auto"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {(
              [
                { id: "all", label: "Semua" },
                { id: "fokus", label: "Fokus" },
                { id: "santai", label: "Santai" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEnergyFilter(opt.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  energyFilter === opt.id
                    ? "bg-[#FCA311] text-[#000000]"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Daily Timeline Divided by Prayer Times */}
        <main className="mt-7 space-y-6">
          {PRAYER_ORDER.map((prayer) => {
            const items = groupedTasks[prayer];
            return (
              <section key={prayer} className="relative">
                {/* Prayer divider header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#14213D] text-[#FFFFFF] px-3.5 py-1 text-xs font-extrabold shadow-xs">
                    <span className="h-2 w-2 rounded-full bg-[#FCA311]" />
                    <span>{PRAYER_LABELS[prayer]}</span>
                    <span className="text-[#FCA311] tabular-nums">
                      {prayerTimes[prayer]}
                    </span>
                  </div>
                  <div
                    className="h-px flex-1"
                    style={{ backgroundColor: "var(--border-subtle)" }}
                  />
                  <span
                    className="text-[11px] font-bold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {items.length} tugas
                  </span>
                </div>

                {items.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setDefaultPrayerAnchor(prayer);
                      setTaskModalOpen(true);
                    }}
                    className="w-full rounded-xl border border-dashed px-4 py-3 text-left text-xs font-semibold opacity-70 hover:opacity-100 hover:bg-white/60 transition cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    + Tambah tugas untuk waktu {PRAYER_LABELS[prayer]}
                  </button>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {items.map((task) => {
                      const isDone = task.status === "done";
                      const taskMin = task.startTime
                        ? timeToMinutes(task.startTime)
                        : null;
                      // Gentle missed detection (no red guilt color!)
                      const isPassed =
                        selectedDate === getTodayISO() &&
                        !isDone &&
                        taskMin !== null &&
                        taskMin + task.durationMinutes < nowMinutes;

                      return (
                        <article
                          key={task.id}
                          className={`rounded-xl border border-l-[3px] p-4 sm:p-5 shadow-xs transition-all ${
                            isDone ? "opacity-70" : ""
                          }`}
                          style={{
                            backgroundColor: isPassed
                              ? isDark
                                ? "rgba(252, 163, 17, 0.14)"
                                : "#FFF6E6"
                              : "var(--bg-surface)",
                            borderColor: isPassed
                              ? "rgba(252, 163, 17, 0.55)"
                              : "var(--border-subtle)",
                            borderLeftColor: isDone
                              ? "#FCA311"
                              : isPassed
                              ? "#E08E05"
                              : "#14213D",
                          }}
                        >
                          <div className="flex items-start gap-3.5">
                            {/* Done toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleDone(task.id)}
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition cursor-pointer ${
                                isDone
                                  ? "bg-[#FCA311] border-[#000000] text-[#000000]"
                                  : "border-[#14213D]/30 hover:border-[#FCA311]"
                              }`}
                              title={
                                isDone ? "Tandai belum selesai" : "Tandai selesai"
                              }
                            >
                              {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums"
                                  style={{
                                    backgroundColor: "var(--bg-surface-muted)",
                                  }}
                                >
                                  <Clock className="h-3 w-3" />
                                  {task.startTime || "Fleksibel"} ·{" "}
                                  {task.durationMinutes} mnt
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    task.energyMode === "fokus"
                                      ? "bg-[#14213D] text-[#FCA311]"
                                      : "bg-[#E5E5E5] text-[#14213D]"
                                  }`}
                                >
                                  {task.energyMode === "fokus" ? (
                                    <Zap className="h-3 w-3" />
                                  ) : (
                                    <Coffee className="h-3 w-3" />
                                  )}
                                  {task.energyMode === "fokus"
                                    ? "Fokus"
                                    : "Santai"}
                                </span>
                                {task.prayerAnchor && (
                                  <span className="rounded-full bg-[#FFF2D6] text-[#14213D] px-2 py-0.5 text-[10px] font-bold">
                                    {task.prayerRelation === "sebelum"
                                      ? "Sebelum"
                                      : "Ba'da"}{" "}
                                    {PRAYER_LABELS[task.prayerAnchor]}
                                  </span>
                                )}
                                {isPassed && (
                                  <span className="rounded-full bg-[#FCA311]/25 text-[#14213D] px-2.5 py-0.5 text-[10px] font-extrabold">
                                    Terlewat · santai saja
                                  </span>
                                )}
                              </div>

                              <h3
                                className={`text-sm sm:text-base font-extrabold leading-snug ${
                                  isDone ? "line-through" : ""
                                }`}
                              >
                                {task.title}
                              </h3>

                              {task.firstStep && (
                                <p
                                  className="mt-1 text-xs font-medium"
                                  style={{ color: "var(--text-secondary)" }}
                                >
                                  Langkah 5 mnt: {task.firstStep}
                                </p>
                              )}

                              {/* Progress & Actions */}
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPomodoroTask(task);
                                    setPomodoroOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCA311] px-3 py-1.5 text-[11px] font-extrabold text-[#000000] hover:bg-[#E08E05] transition cursor-pointer"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                  Pomodoro ({task.completedPomodoros}/
                                  {task.estimatedPomodoros})
                                </button>

                                <button
                                  type="button"
                                  disabled={syncingTaskId === task.id}
                                  onClick={() =>
                                    void syncTaskToGoogleCalendar(task)
                                  }
                                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                                    task.googleEventId
                                      ? "bg-[#FFF2D6] border-[#FCA311] text-[#000000]"
                                      : "hover:opacity-85"
                                  }`}
                                  style={
                                    task.googleEventId
                                      ? undefined
                                      : {
                                          backgroundColor:
                                            "var(--bg-surface-muted)",
                                          borderColor: "transparent",
                                        }
                                  }
                                >
                                  {task.googleEventId ? (
                                    <>
                                      <CalendarCheck className="h-3.5 w-3.5" />
                                      Tersinkron
                                    </>
                                  ) : (
                                    <>
                                      <CalendarPlus className="h-3.5 w-3.5" />
                                      {syncingTaskId === task.id
                                        ? "Menyinkronkan..."
                                        : "Google Cal"}
                                    </>
                                  )}
                                </button>

                                {/* Gentle missed actions */}
                                {isPassed && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRescheduleNextPrayer(task)
                                      }
                                      className="inline-flex items-center gap-1 rounded-xl bg-white text-[#071033] border border-[#071033]/10 px-2.5 py-1.5 text-[11px] font-bold hover:bg-[#E7FBBA] cursor-pointer"
                                    >
                                      <CalendarClock className="h-3 w-3" />
                                      Jadwal ulang
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSplitTask(task)}
                                      className="inline-flex items-center gap-1 rounded-xl bg-white text-[#071033] border border-[#071033]/10 px-2.5 py-1.5 text-[11px] font-bold hover:bg-[#E7FBBA] cursor-pointer"
                                    >
                                      <Split className="h-3 w-3" />
                                      Pecah
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeferTask(task)}
                                      className="rounded-xl bg-white/70 text-[#4A5473] px-2.5 py-1.5 text-[11px] font-bold hover:bg-white cursor-pointer"
                                    >
                                      Lepas
                                    </button>
                                  </>
                                )}

                                <div className="ml-auto flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTask(task);
                                      setTaskModalOpen(true);
                                    }}
                                    className="rounded-lg p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 cursor-pointer"
                                    title="Edit tugas"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTask(task.id)}
                                    className="rounded-lg p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 cursor-pointer"
                                    title="Hapus tugas"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}

          {/* Deferred tasks section */}
          {deferredTasks.length > 0 && (
            <section className="pt-2">
              <h3
                className="text-xs font-extrabold uppercase tracking-wider mb-2"
                style={{ color: "var(--text-secondary)" }}
              >
                Disimpan untuk nanti ({deferredTasks.length})
              </h3>
              <div className="space-y-2">
                {deferredTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-semibold border opacity-75"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span>{t.title}</span>
                    <button
                      type="button"
                      onClick={() => handleRescheduleNextPrayer(t)}
                      className="rounded-full bg-[#FCA311] text-[#000000] px-3 py-1 text-[10px] font-extrabold cursor-pointer"
                    >
                      Kembalikan
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
          </>
        )}

        {/* Footer sederhana */}
        <footer
          className="mt-12 pt-5 pb-2 border-t text-center text-xs font-medium"
          style={{
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          <span className="font-bold" style={{ color: "var(--text-primary)" }}>
            Aulia&rsquo;s sign
          </span>{" "}
          · semoga bermanfaat buat harimu.
        </footer>
      </div>

      {/* Floating Add Button (Mobile-friendly) */}
      <button
        type="button"
        onClick={() => {
          setEditingTask(null);
          setTaskModalOpen(true);
        }}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#14213D] text-[#FCA311] border border-[#FCA311]/40 shadow-2xl hover:scale-105 active:scale-95 transition cursor-pointer"
        title="Tambah tugas baru"
      >
        <Plus className="h-7 w-7 stroke-[2.5]" />
      </button>

      {/* Modals */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
        defaultPrayerAnchor={defaultPrayerAnchor}
        prayerTimes={prayerTimes}
        focusMinutes={settings.pomodoroFocusMin}
        selectedDate={selectedDate}
      />

      <PomodoroModal
        open={pomodoroOpen}
        onClose={() => setPomodoroOpen(false)}
        task={activePomodoroTask}
        prayerTimes={prayerTimes}
        todayCompletedSessions={todayCompletedFocus}
        parkingLot={parkingLot}
        onAddParkingNote={handleAddParkingNote}
        onToggleParkingNote={handleToggleParkingNote}
        onCompleteSession={handleCompletePomodoro}
      />

      <MuhasabahModal
        open={muhasabahOpen}
        onClose={() => setMuhasabahOpen(false)}
        tasks={tasks}
        sessions={sessions}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        tasks={tasks}
        sessions={sessions}
        notes={notes}
        settings={settings}
        onSave={(next) => {
          setSettings(next);
          showToast("Pengaturan disimpan!");
        }}
        isDemo={user.isDemo}
        hasGoogleProvider={user.hasGoogleProvider}
        onConnectGoogle={handleConnectGoogle}
        onRequestGpsLocation={handleRequestGpsLocation}
        gpsLoading={gpsLoading}
      />
    </div>
  );
}
