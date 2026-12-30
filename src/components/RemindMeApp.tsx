"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  type MuhasabahReflection,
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
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { AuthScreens } from "./AuthScreens";
import { Mascot } from "./Mascot";
import { FocusPanel } from "./FocusPanel";
import {
  DEFAULT_MUSIC_TRACKS,
  type MusicTrackItem,
} from "./FocusAudioCard";
import { SettingsModal } from "./SettingsModal";
import {
  Home,
  Clock,
  BookText,
  BarChart2,
  Plus,
  Check,
  Calendar,
  Trash2,
  Play,
  Pause,
  Upload,
  Settings,
  LogOut,
  LocateFixed,
  Loader2,
  Sparkles,
  BookOpen,
  ArrowLeft,
  ChevronLeft,
  Menu,
} from "lucide-react";

type AppPage =
  | "home"
  | "focus"
  | "new-task"
  | "songs"
  | "journal"
  | "muhasabah"
  | "guide";

const STORAGE_KEYS = {
  demoSession: "aturin_demo_session_v1",
  tasks: "aturin_tasks_v2",
  sessions: "aturin_sessions_v2",
  parking: "aturin_parking_v2",
  notes: "aturin_notes_v2",
  reflections: "aturin_reflections_v2",
  settings: "aturin_settings_v1",
};

export function RemindMeApp() {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activePage, setActivePage] = useState<AppPage>("home");
  const todayISO = useMemo(() => getTodayISO(), []);
  const tomorrowISO = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes>(() =>
    getFallbackPrayerTimes(getTodayISO(), "Bandung", "Indonesia")
  );
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [sessions, setSessions] = useState<PomodoroSessionLog[]>([]);
  const [parkingLot, setParkingLot] = useState<ParkingLotNote[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [reflections, setReflections] = useState<MuhasabahReflection[]>([]);
  const [customTracks, setCustomTracks] = useState<MusicTrackItem[]>([]);
  const [nowMinutes, setNowMinutes] = useState<number>(getCurrentMinutes());

  // Focused task & user-adjustable timer durations
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [focusMinutes, setFocusMinutes] = useState<number>(25);
  const [breakMinutes, setBreakMinutes] = useState<number>(5);

  // Quick add task (Beranda)
  const [quickTaskInput, setQuickTaskInput] = useState("");
  const [showCompletedTasks, setShowCompletedTasks] = useState(true);

  // New Task page (3 steps + tanggal/deadline)
  const [ntTitle, setNtTitle] = useState("");
  const [ntDate, setNtDate] = useState<string>(todayISO);
  const [ntPrayer, setNtPrayer] = useState<PrayerName>("ashar");
  const [ntSessions, setNtSessions] = useState<number>(1);
  const [ntSyncCal, setNtSyncCal] = useState<boolean>(true);
  const [viewScope, setViewScope] = useState<"today" | "tomorrow" | "upcoming">(
    "today"
  );

  // Journal page (3 prompts)
  const [jDay, setJDay] = useState("");
  const [jGrateful, setJGrateful] = useState("");
  const [jImprove, setJImprove] = useState("");

  // Muhasabah reflection
  const [mGood, setMGood] = useState("");
  const [mImprove, setMImprove] = useState("");
  const [mNext, setMNext] = useState("");

  // Songs manager preview player
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const songUploadRef = useRef<HTMLInputElement | null>(null);

  // UI controls (remember sidebar preference in localStorage + Ctrl/Cmd+B shortcut)
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prayerAlert, setPrayerAlert] = useState<{
    name: PrayerName;
    time: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("aturin_sidebar_open");
      if (saved === "0") setSidebarOpen(false);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("aturin_sidebar_open", sidebarOpen ? "1" : "0");
    } catch {}
  }, [sidebarOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [syncingTaskId, setSyncingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [lastDeletedTask, setLastDeletedTask] = useState<TaskItem | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => {
        if (prev === msg) {
          setLastDeletedTask(null);
          return null;
        }
        return prev;
      });
    }, 4000);
  }, []);

  // Load persisted state
  useEffect(() => {
    const loadState = async () => {
      try {
        const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);
        if (savedSettings) {
          const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) };
          setSettings(parsed);
          setFocusMinutes(parsed.pomodoroFocusMin || 25);
          setBreakMinutes(parsed.pomodoroShortBreakMin || 5);
        }

        const savedTasks = localStorage.getItem(STORAGE_KEYS.tasks);
        const savedSessions = localStorage.getItem(STORAGE_KEYS.sessions);
        const savedParking = localStorage.getItem(STORAGE_KEYS.parking);
        const savedNotes = localStorage.getItem(STORAGE_KEYS.notes);
        const savedRefl = localStorage.getItem(STORAGE_KEYS.reflections);

        const initialTasks = savedTasks
          ? (JSON.parse(savedTasks) as TaskItem[])
          : [];
        setTasks(initialTasks);
        if (initialTasks[0]) setFocusedTaskId(initialTasks[0].id);

        setSessions(savedSessions ? JSON.parse(savedSessions) : []);
        setParkingLot(savedParking ? JSON.parse(savedParking) : []);
        setNotes(savedNotes ? JSON.parse(savedNotes) : []);
        if (savedRefl) setReflections(JSON.parse(savedRefl));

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
        if (savedDemo) setUser(JSON.parse(savedDemo));
      } catch {
        setTasks([]);
        setSessions([]);
        setParkingLot([]);
        setNotes([]);
      } finally {
        setHydrated(true);
      }
    };
    void loadState();
  }, []);

  // Persist changes locally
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
    localStorage.setItem(STORAGE_KEYS.reflections, JSON.stringify(reflections));
  }, [reflections, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings, hydrated]);

  // Bunyi lonceng lembut saat waktu salat tiba (tanpa file eksternal)
  const playGentlePrayerChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 hangat
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const startAt = ctx.currentTime + i * 0.28;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 1.15);
      });
    } catch {
      // Browser mungkin memblokir autoplay sebelum ada interaksi user
    }
  }, []);

  // Cek otomatis tiap 15 detik apakah waktu salat sudah masuk (1x popup per salat/hari)
  useEffect(() => {
    if (!user) return;
    const checkPrayerNow = () => {
      const now = new Date();
      const curMin = now.getHours() * 60 + now.getMinutes();
      setNowMinutes(curMin);
      const todayKey = getTodayISO();

      for (const p of PRAYER_ORDER) {
        const pMin = timeToMinutes(prayerTimes[p]);
        // Trigger jika tepat masuk atau lewat maksimal 1 menit
        if (curMin === pMin || curMin === pMin + 1) {
          const storageKey = `aturin_prayer_alert_${todayKey}_${p}`;
          if (!localStorage.getItem(storageKey)) {
            localStorage.setItem(storageKey, "1");
            setPrayerAlert({ name: p, time: prayerTimes[p] });
            playGentlePrayerChime();

            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              try {
                new Notification(`Waktu ${PRAYER_LABELS[p]} (${prayerTimes[p]})`, {
                  body: "Yuk jeda sebentar, salat dulu dengan tenang.",
                });
              } catch {}
            }
          }
          break;
        }
      }
    };

    checkPrayerNow();
    const id = setInterval(checkPrayerNow, 15_000);
    return () => clearInterval(id);
  }, [user, prayerTimes, playGentlePrayerChime]);

  // Fetch prayer times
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
        // Fallback already set
      }
    };
    void loadPrayers();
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

  // Apply subtle time-of-day page tint
  const activeTimeTheme: TimeTheme = useMemo(() => {
    if (settings.themeOverride !== "auto") return settings.themeOverride;
    return detectTimeTheme(nowMinutes, prayerTimes);
  }, [settings.themeOverride, nowMinutes, prayerTimes]);

  useEffect(() => {
    document.documentElement.setAttribute("data-time-theme", activeTimeTheme);
  }, [activeTimeTheme]);

  // Load user notes from Supabase when signed in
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
              mood: row.mood,
              tag: row.tag || undefined,
              noteDate: row.note_date,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            }))
          );
        }
      } catch {
        // Keep local copy
      }
    };
    void loadRemoteNotes();
    return () => {
      active = false;
    };
  }, [user]);

  // GPS Location permission
  const handleRequestGpsLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      showToast("Browser kamu belum mendukung lokasi GPS.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let detectedCity = "Lokasimu";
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
          // Keep fallback
        }
        setSettings((prev) => ({
          ...prev,
          latitude,
          longitude,
          city: detectedCity,
        }));
        setGpsLoading(false);
        showToast(`Jadwal salat disesuaikan ke ${detectedCity}.`);
      },
      () => {
        setGpsLoading(false);
        showToast("Izin lokasi belum aktif. Kamu bisa ubah kota di Pengaturan.");
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, [showToast]);

  // Google Calendar sync per user account
  const syncTaskToGoogleCalendar = useCallback(
    async (task: TaskItem) => {
      if (!task.startTime) {
        showToast("Atur jam tugas dulu sebelum sinkron ke Google Calendar.");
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
          showToast("Tersinkron ke Google Calendar kamu!");
        } else {
          showToast(
            data.message ||
              "Hubungkan akun Google dulu untuk sinkron ke Google Calendar."
          );
        }
      } catch {
        showToast("Gagal terhubung ke Google Calendar.");
      } finally {
        setSyncingTaskId(null);
      }
    },
    [settings.timezone, settings.googleCalendarId, user, showToast]
  );

  // Auth handlers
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
    if (name) setSettings((s) => ({ ...s, displayName: name }));
    showToast("Selamat datang di Aturin!");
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
      showToast("Hubungkan Supabase terlebih dahulu untuk login Google.");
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

  // Next prayer calculations
  const nextPrayer = useMemo(
    () => getNextPrayer(nowMinutes, prayerTimes),
    [nowMinutes, prayerTimes]
  );

  // Tasks helpers — pisahkan tugas aktif & yang sudah selesai agar tugas selesai turun ke bawah
  const todayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.scheduledDate === selectedDate && t.status !== "deferred")
        .sort(
          (a, b) =>
            timeToMinutes(a.startTime || "23:59") -
            timeToMinutes(b.startTime || "23:59")
        ),
    [tasks, selectedDate]
  );

  const activeTodayTasks = useMemo(
    () => todayTasks.filter((t) => t.status !== "done"),
    [todayTasks]
  );

  const completedTodayTasks = useMemo(
    () => todayTasks.filter((t) => t.status === "done"),
    [todayTasks]
  );

  const completionPct = useMemo(() => {
    if (todayTasks.length === 0) return 0;
    return Math.round((completedTodayTasks.length / todayTasks.length) * 100);
  }, [todayTasks.length, completedTodayTasks.length]);

  const arinCompanionMessage = useMemo(() => {
    if (todayTasks.length === 0) {
      return "Yuk tulis satu tugas ringan dulu.";
    }
    if (completionPct === 100) {
      return "Semua tugasmu beres. Terima kasih sudah berusaha!";
    }
    if (completionPct >= 50) {
      return "Setengah lebih beres, dikit lagi!";
    }
    if (completedTodayTasks.length > 0) {
      return "Satu per satu jalan. Tetap semangat!";
    }
    return "Mulai dari satu tugas dulu ya.";
  }, [todayTasks.length, completionPct, completedTodayTasks.length]);

  const tomorrowTasksCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.scheduledDate === tomorrowISO &&
          t.status !== "deferred" &&
          t.status !== "done"
      ).length,
    [tasks, tomorrowISO]
  );

  // Tugas mendatang (semua tugas setelah besok, atau tanggal > hari ini)
  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.scheduledDate > tomorrowISO &&
            t.status !== "deferred" &&
            t.status !== "done"
        )
        .sort((a, b) => {
          if (a.scheduledDate !== b.scheduledDate) {
            return a.scheduledDate.localeCompare(b.scheduledDate);
          }
          return (
            timeToMinutes(a.startTime || "23:59") -
            timeToMinutes(b.startTime || "23:59")
          );
        }),
    [tasks, tomorrowISO]
  );

  const formatShortDateLabel = (iso: string) => {
    try {
      const [y, m, d] = iso.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    } catch {
      return iso;
    }
  };

  const getDaysFromTodayLabel = (iso: string) => {
    try {
      const [y1, m1, d1] = todayISO.split("-").map(Number);
      const [y2, m2, d2] = iso.split("-").map(Number);
      const t1 = new Date(y1, m1 - 1, d1).getTime();
      const t2 = new Date(y2, m2 - 1, d2).getTime();
      const diff = Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
      if (diff === 0) return "Hari ini";
      if (diff === 1) return "Besok";
      if (diff > 1) return `${diff} hari lagi`;
      return `${Math.abs(diff)} hari lalu`;
    } catch {
      return "";
    }
  };

  const pendingTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.scheduledDate === todayISO && t.status !== "done"
      ),
    [tasks, todayISO]
  );

  const focusedTask = useMemo(
    () => tasks.find((t) => t.id === focusedTaskId) || todayTasks[0] || null,
    [tasks, focusedTaskId, todayTasks]
  );

  const todayCompletedFocus = useMemo(
    () =>
      sessions.filter(
        (s) => s.mode === "focus" && s.sessionDate === selectedDate
      ).length,
    [sessions, selectedDate]
  );

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskInput.trim()) return;
    const parsed = parseNaturalTaskInput(
      quickTaskInput,
      prayerTimes,
      focusMinutes
    );
    const now = new Date().toISOString();
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: parsed.title,
      scheduledDate: selectedDate,
      startTime:
        parsed.startTime ||
        resolvePrayerAnchoredTime(prayerTimes, nextPrayer.name, "sesudah", 15),
      durationMinutes: parsed.estimatedPomodoros * focusMinutes,
      prayerAnchor: parsed.prayerAnchor || nextPrayer.name,
      prayerRelation: parsed.prayerRelation || "sesudah",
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
    setFocusedTaskId(newTask.id);
    setQuickTaskInput("");
    showToast("Tugas ditambahkan!");
    if (settings.googleCalendarSync && user?.hasGoogleProvider) {
      void syncTaskToGoogleCalendar(newTask);
    }
  };

  const handleSaveNewTaskPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ntTitle.trim()) return;
    const now = new Date().toISOString();
    const targetDate = ntDate || todayISO;
    const startTime = resolvePrayerAnchoredTime(
      prayerTimes,
      ntPrayer,
      "sesudah",
      15
    );
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: ntTitle.trim(),
      scheduledDate: targetDate,
      startTime,
      durationMinutes: ntSessions * focusMinutes,
      prayerAnchor: ntPrayer,
      prayerRelation: "sesudah",
      prayerOffsetMinutes: 15,
      energyMode: "fokus",
      estimatedPomodoros: ntSessions,
      completedPomodoros: 0,
      status: "todo",
      reminderMinutes: 10,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    };
    setTasks((prev) => [...prev, newTask]);
    setFocusedTaskId(newTask.id);
    if (targetDate === todayISO) {
      setSelectedDate(todayISO);
      setViewScope("today");
    } else if (targetDate === tomorrowISO) {
      setSelectedDate(tomorrowISO);
      setViewScope("tomorrow");
    } else {
      setViewScope("upcoming");
    }
    setNtTitle("");
    setNtDate(todayISO);
    setNtSessions(1);
    setActivePage("home");
    showToast(
      `Tugas disimpan untuk ${getDaysFromTodayLabel(targetDate)} (ba'da ${PRAYER_LABELS[ntPrayer]}).`
    );
    if (ntSyncCal && user?.hasGoogleProvider) {
      void syncTaskToGoogleCalendar(newTask);
    }
  };

  const handleToggleDone = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    const markingDone = target?.status !== "done";

    const nextTasks = tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            status: markingDone ? ("done" as const) : ("todo" as const),
            updatedAt: new Date().toISOString(),
          }
        : t
    );
    setTasks(nextTasks);

    if (markingDone) {
      const remainingToday = nextTasks.filter(
        (t) =>
          t.scheduledDate === selectedDate &&
          t.status !== "deferred" &&
          t.status !== "done"
      ).length;

      if (remainingToday === 0) {
        const allDoneMessages = [
          "Yeay! Semua tugasmu sudah beres!",
          "Hebat! Nggak ada tugas yang tersisa.",
        ];
        showToast(
          allDoneMessages[Math.floor(Math.random() * allDoneMessages.length)]
        );
      } else {
        showToast("Satu per satu selesai. Kerja bagus!");
      }
    }
  };

  const handleDeleteTask = (id: string) => {
    const target = tasks.find((t) => t.id === id) || null;
    setLastDeletedTask(target);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast("Tugas dihapus.");
  };

  const handleUndoDelete = () => {
    if (!lastDeletedTask) return;
    setTasks((prev) => {
      if (prev.some((t) => t.id === lastDeletedTask.id)) return prev;
      return [...prev, lastDeletedTask];
    });
    setLastDeletedTask(null);
    setToast("Tugas dikembalikan.");
    setTimeout(() => setToast(null), 2200);
  };

  const handleCompleteSession = (
    taskId: string | null,
    mode: PomodoroMode,
    durationMinutes: number
  ) => {
    const target = tasks.find((t) => t.id === taskId);
    const log: PomodoroSessionLog = {
      id: `sess-${Date.now()}`,
      taskId,
      taskTitle: target?.title,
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
              }
            : t
        )
      );
      showToast("Satu sesi fokus selesai! Keren.");
    }
  };

  const handleAddParkingNote = (content: string, taskId?: string) => {
    setParkingLot((prev) => [
      {
        id: `park-${Date.now()}`,
        taskId,
        content,
        resolved: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleToggleParkingNote = (id: string) => {
    setParkingLot((prev) =>
      prev.map((n) => (n.id === id ? { ...n, resolved: !n.resolved } : n))
    );
  };

  // Journal save
  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jDay.trim() && !jGrateful.trim() && !jImprove.trim()) return;
    const now = new Date().toISOString();
    const parts = [
      jDay.trim(),
      jGrateful.trim() ? `Bersyukur: ${jGrateful.trim()}` : "",
      jImprove.trim() ? `Perbaikan: ${jImprove.trim()}` : "",
    ].filter(Boolean);
    const content = parts.join("\n\n");

    const localNote: PersonalNote = {
      id: `note-${Date.now()}`,
      userId: user?.id,
      title: `Jurnal ${new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      })}`,
      content,
      grateful: jGrateful.trim() || undefined,
      improve: jImprove.trim() || undefined,
      mood: "tenang",
      tag: "Jurnal",
      noteDate: selectedDate,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [localNote, ...prev]);
    setJDay("");
    setJGrateful("");
    setJImprove("");
    showToast("Jurnal hari ini tersimpan.");

    if (user && !user.isDemo && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from("user_notes").insert({
          user_id: user.id,
          title: localNote.title,
          content: localNote.content,
          mood: localNote.mood,
          tag: localNote.tag,
          note_date: localNote.noteDate,
        });
      } catch {
        // Kept locally
      }
    }
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mGood.trim() && !mImprove.trim() && !mNext.trim()) return;
    setReflections((prev) => [
      {
        id: `refl-${Date.now()}`,
        weekStart: selectedDate,
        wentWell: mGood.trim(),
        toImprove: mImprove.trim(),
        nextIntention: mNext.trim(),
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setMGood("");
    setMImprove("");
    setMNext("");
    showToast("Refleksi mingguan tersimpan.");
  };

  const handleMovePendingToTomorrow = () => {
    setTasks((prev) =>
      prev.map((t) =>
        t.scheduledDate === todayISO && t.status !== "done"
          ? { ...t, scheduledDate: tomorrowISO }
          : t
      )
    );
    showToast("Tugas dipindahkan ke tab Besok di Beranda.");
  };

  // Songs manager handlers
  const handleUploadCustomSong = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      showToast("Ukuran file maksimal 12 MB ya.");
      return;
    }
    const url = URL.createObjectURL(file);
    setCustomTracks((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: "Lagu unggahanmu",
        url,
        isCustom: true,
      },
    ]);
    showToast("Lagu ditambahkan ke daftar!");
  };

  const handleTogglePreviewSong = (url: string) => {
    if (previewUrl === url && previewPlaying) {
      previewAudioRef.current?.pause();
      setPreviewPlaying(false);
      return;
    }
    setPreviewUrl(url);
    setPreviewPlaying(true);
    setTimeout(() => {
      void previewAudioRef.current?.play().catch(() => setPreviewPlaying(false));
    }, 60);
  };

  // Muhasabah 7-day chart stats
  const weekStats = useMemo(() => {
    const doneTasks = tasks.filter((t) => t.status === "done").length;
    const focusCount = sessions.filter((s) => s.mode === "focus").length;
    const today = new Date();
    const days = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(d.getDate()).padStart(2, "0")}`;
      const label = d.toLocaleDateString("id-ID", { weekday: "short" });
      const count = sessions.filter(
        (s) => s.mode === "focus" && s.sessionDate === iso
      ).length;
      return { iso, label, count };
    });
    const maxCount = Math.max(4, ...days.map((d) => d.count));
    return { doneTasks, focusCount, pendingCount: pendingTasks.length, days, maxCount };
  }, [tasks, sessions, pendingTasks]);

  const formattedDateLong = useMemo(() => {
    return new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F6F9] gap-3">
        <Mascot size={92} className="animate-float" />
        <p className="text-sm font-extrabold text-[#14213D]">
          Menyiapkan Aturin...
        </p>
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

  const navItems: { id: AppPage; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Beranda", icon: <Home className="h-4 w-4" /> },
    { id: "focus", label: "Fokus", icon: <Clock className="h-4 w-4" /> },
    { id: "journal", label: "Jurnal", icon: <BookText className="h-4 w-4" /> },
    { id: "muhasabah", label: "Muhasabah", icon: <BarChart2 className="h-4 w-4" /> },
  ];

  const pageTitleMap: Record<AppPage, string> = {
    home: "Beranda",
    focus: "Fokus",
    "new-task": "Tugas baru",
    songs: "Lagu saya",
    journal: "Jurnal",
    muhasabah: "Muhasabah",
    guide: "Hai, aku Arin!",
  };

  return (
    <div className="min-h-screen flex bg-transparent text-[#14213D]">
      {previewUrl && <audio ref={previewAudioRef} src={previewUrl} loop />}

      {/* Toast + Undo hapus tugas */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-xl bg-[#14213D] text-[#FFFFFF] border border-[#FCA311]/40 px-4 py-2.5 text-xs font-bold shadow-lg flex items-center gap-2.5 whitespace-nowrap">
          <Sparkles className="h-3.5 w-3.5 text-[#FCA311]" />
          <span>{toast}</span>
          {lastDeletedTask && (
            <button
              type="button"
              onClick={handleUndoDelete}
              className="rounded-lg bg-[#FCA311] px-2.5 py-0.5 text-[11px] font-extrabold text-[#14213D] hover:bg-[#E08E05] transition cursor-pointer"
            >
              Urungkan
            </button>
          )}
        </div>
      )}

      {/* DESKTOP LEFT SIDEBAR (bisa di-hide & view) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#FFFFFF] border-r border-[#E5E7EB] justify-between sticky top-0 h-screen transition-all duration-200 overflow-hidden ${
          sidebarOpen ? "w-[228px] p-4" : "w-0 p-0 border-r-0"
        }`}
      >
        <div className="w-[196px]">
          {/* Brand Logo + Arin + tombol hide */}
          <div className="flex items-center justify-between gap-2 px-1 mb-5">
            <button
              type="button"
              onClick={() => setActivePage("home")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <div className="rounded-xl bg-[#FFF2D6] p-1">
                <Mascot size={34} />
              </div>
              <span className="text-xl font-black tracking-tight text-[#14213D]">
                Aturin<span className="text-[#FCA311]">.</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Sembunyikan sidebar (Ctrl+B)"
              aria-label="Sembunyikan sidebar"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#5A657A] hover:text-[#14213D] hover:border-[#14213D]/30 hover:bg-[#F4F6F9] transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`relative w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition cursor-pointer ${
                    active
                      ? "bg-[#FFF2D6] text-[#14213D] font-extrabold"
                      : "text-[#5A657A] font-semibold hover:bg-[#F4F6F9] hover:text-[#14213D]"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#FCA311]" />
                  )}
                  <span className={active ? "text-[#E08E05]" : ""}>
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              );
            })}

            <div className="my-2 border-t border-[#F0F2F5]" />

            <button
              type="button"
              onClick={() => {
                setNtPrayer(nextPrayer.name);
                setNtDate(todayISO);
                setActivePage("new-task");
              }}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-bold transition cursor-pointer ${
                activePage === "new-task"
                  ? "bg-[#14213D] text-[#FFFFFF]"
                  : "bg-[#14213D] text-[#FFFFFF] hover:bg-[#000000]"
              }`}
            >
              <Plus className="h-4 w-4 text-[#FCA311]" />
              Tambah tugas
            </button>

            <button
              type="button"
              onClick={() => setActivePage("guide")}
              className={`relative w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition cursor-pointer mt-1 ${
                activePage === "guide"
                  ? "bg-[#FFF2D6] text-[#14213D] font-extrabold"
                  : "text-[#5A657A] font-semibold hover:bg-[#F4F6F9] hover:text-[#14213D]"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Panduan
            </button>
          </nav>

          {/* Sambungan */}
          <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
            <p className="px-1 text-[11px] font-bold text-[#5A657A] mb-2">
              Sambungan
            </p>
            <button
              type="button"
              onClick={handleConnectGoogle}
              className="w-full rounded-xl border border-[#14213D] bg-[#FFFFFF] px-3 py-2 text-[11px] font-bold text-[#14213D] hover:bg-[#F4F6F9] transition cursor-pointer"
            >
              {user.hasGoogleProvider
                ? "Google Calendar aktif"
                : "Sambungkan Google Calendar"}
            </button>
          </div>
        </div>

        {/* Bottom Profile Chip, Settings & Sign Out */}
        <div className="w-[196px] space-y-1 pt-3 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-1 rounded-lg bg-[#F8F9FB]">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14213D] text-[11px] font-extrabold text-[#FCA311]">
              {(user.name || "A").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#14213D] truncate leading-tight">
                {user.name}
              </div>
              <div className="text-[10px] text-[#5A657A] truncate">
                {user.isDemo ? "Mode demo" : user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#5A657A] hover:text-[#14213D] hover:bg-[#F4F6F9] transition cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            Pengaturan &amp; Profil
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#5A657A] hover:text-[#14213D] hover:bg-[#F4F6F9] transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-10">
        <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-7 pt-5 sm:pt-7 flex-1">
          {/* Header */}
          <header className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3 min-w-0">
              {/* Desktop button untuk membuka sidebar kembali saat sedang disembunyikan */}
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Tampilkan sidebar (Ctrl+B)"
                  aria-label="Tampilkan sidebar"
                  className="hidden lg:inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#14213D] hover:border-[#14213D]/30 hover:bg-[#F8F9FB] transition cursor-pointer shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>
              )}
              {/* Mobile Arin icon */}
              <div className="lg:hidden rounded-xl bg-[#FFF2D6] p-1 shrink-0">
                <Mascot size={36} />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-black tracking-tight text-[#14213D] truncate">
                  {activePage === "muhasabah"
                    ? `Assalamu’alaikum, ${user.name}`
                    : pageTitleMap[activePage]}
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#5A657A]">
                  <span>
                    {formattedDateLong} · {settings.city}
                  </span>
                  <button
                    type="button"
                    disabled={gpsLoading}
                    onClick={handleRequestGpsLocation}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-bold text-[#14213D] hover:border-[#FCA311] transition cursor-pointer"
                  >
                    {gpsLoading ? (
                      <Loader2 className="h-2.5 w-2.5 animate-spin" />
                    ) : (
                      <LocateFixed className="h-2.5 w-2.5 text-[#FCA311]" />
                    )}
                    Lokasiku
                  </button>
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
                      const next =
                        order[
                          (order.indexOf(settings.themeOverride) + 1) %
                            order.length
                        ];
                      setSettings((s) => ({ ...s, themeOverride: next }));
                      const labels: Record<string, string> = {
                        subuh: "Subuh",
                        siang: "Siang",
                        maghrib: "Maghrib",
                        malam: "Malam",
                        auto: "Otomatis",
                      };
                      showToast(`Nuansa latar: ${labels[next]}`);
                    }}
                    title="Ganti nuansa latar (Subuh / Siang / Maghrib / Malam)"
                    className="inline-flex items-center gap-1 rounded-full bg-[#FFF2D6] border border-[#FCA311]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#14213D] hover:bg-[#FFE6B3] transition cursor-pointer capitalize"
                  >
                    {activeTimeTheme}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActivePage("guide")}
                className="lg:hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#14213D] cursor-pointer"
              >
                Panduan
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="lg:hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-2 text-[#14213D] cursor-pointer"
                aria-label="Pengaturan"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* ================= PAGE: BERANDA ================= */}
          {activePage === "home" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-5">
                {/* Dark Navy Prayer Banner — bersih tanpa tumpang tindih */}
                <div className="rounded-2xl bg-[#14213D] text-[#FFFFFF] p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
                    <div>
                      <p className="text-[11px] font-semibold text-[#E5E5E5]/75">
                        Salat berikutnya
                      </p>
                      <div className="flex items-baseline gap-2.5 mt-0.5">
                        <span className="text-3xl font-black text-[#FCA311]">
                          {PRAYER_LABELS[nextPrayer.name]}
                        </span>
                        <span className="text-3xl font-black tabular-nums">
                          {nextPrayer.time}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-[#E5E5E5]/85">
                      {formatCountdownLabel(nextPrayer.minutesRemaining)}
                    </p>
                  </div>

                  {/* 5 Jadwal Salat inline */}
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-3 border-t border-white/10">
                    {PRAYER_ORDER.map((p) => {
                      const isNext = p === nextPrayer.name;
                      return (
                        <div
                          key={p}
                          className={`rounded-xl py-2 px-1 text-center transition ${
                            isNext
                              ? "bg-[#FCA311] text-[#14213D]"
                              : "bg-white/5 text-[#FFFFFF]"
                          }`}
                        >
                          <div className="text-[10px] sm:text-[11px] font-bold">
                            {PRAYER_LABELS[p]}
                          </div>
                          <div className="text-[11px] sm:text-xs font-black tabular-nums mt-0.5">
                            {prayerTimes[p]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Ringkasan Progres Harian (Donut Chart Fun + Arin) */}
                <div className="relative overflow-hidden rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 sm:p-5 flex items-center gap-4 sm:gap-5">
                  {/* Aksen gelombang krem-emas halus di kanan */}
                  <div className="pointer-events-none absolute -right-10 -bottom-10 h-28 w-40 rounded-full bg-[#FFF2D6] opacity-90" />

                  <div className="relative h-[86px] w-[86px] shrink-0 flex items-center justify-center">
                    <svg width="86" height="86" viewBox="0 0 86 86" className="-rotate-90">
                      {/* Ring luar tipis putus-putus */}
                      <circle
                        cx="43"
                        cy="43"
                        r="40"
                        fill="none"
                        stroke="#E5E7EB"
                        strokeWidth="1.5"
                        strokeDasharray="3 5"
                      />
                      {/* Track utama */}
                      <circle
                        cx="43"
                        cy="43"
                        r="32"
                        fill="none"
                        stroke="#FFF2D6"
                        strokeWidth="10"
                      />
                      {/* Progress arc emas */}
                      <circle
                        cx="43"
                        cy="43"
                        r="32"
                        fill="none"
                        stroke="#FCA311"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 32}
                        strokeDashoffset={
                          2 * Math.PI * 32 * (1 - completionPct / 100)
                        }
                        className="transition-all duration-700"
                      />
                      {/* Aksen highlight kecil navy di bagian awal saat belum 100% */}
                      {completionPct > 0 && completionPct < 100 && (
                        <circle
                          cx="75"
                          cy="43"
                          r="3.5"
                          fill="#14213D"
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      {completionPct === 100 && todayTasks.length > 0 ? (
                        <Mascot size={40} mood="happy" />
                      ) : (
                        <>
                          <span className="text-base font-black text-[#14213D] leading-none tabular-nums">
                            {completionPct}%
                          </span>
                          <span className="text-[9px] font-bold text-[#E08E05] mt-0.5">
                            {completedTodayTasks.length}/{todayTasks.length}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 flex-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2D6] px-2.5 py-0.5 text-[10px] font-extrabold text-[#14213D] mb-1.5">
                      {todayTasks.length === 0
                        ? "Siap mulai"
                        : completionPct === 100
                        ? "Tuntas hari ini"
                        : completionPct >= 50
                        ? "Hampir beres!"
                        : "Lagi jalan"}
                    </div>
                    <h2 className="text-sm sm:text-[15px] font-extrabold text-[#14213D] leading-snug text-balance">
                      {arinCompanionMessage}
                    </h2>

                    {/* Indikator dot interaktif per tugas */}
                    {todayTasks.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {todayTasks.slice(0, 12).map((t) => (
                          <span
                            key={t.id}
                            title={t.title}
                            className={`h-2.5 rounded-full transition-all duration-300 ${
                              t.status === "done"
                                ? "w-5 bg-[#FCA311]"
                                : "w-2.5 bg-[#E5E7EB]"
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[11px] font-semibold text-[#5A657A]">
                          {activeTodayTasks.length} tersisa ·{" "}
                          {todayCompletedFocus} sesi
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Task list — aktif di atas, selesai otomatis turun ke bawah */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-[#14213D]">
                        {viewScope === "upcoming"
                          ? "Target & Deadline Mendatang"
                          : viewScope === "tomorrow"
                          ? "Jadwal Besok"
                          : `Tugas sebelum ${PRAYER_LABELS[nextPrayer.name]}`}
                      </h2>
                    </div>

                    {/* Switcher Hari ini | Besok | Mendatang */}
                    <div className="flex items-center gap-1 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setViewScope("today");
                          setSelectedDate(todayISO);
                        }}
                        className={`rounded-lg px-2.5 sm:px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                          viewScope === "today"
                            ? "bg-[#14213D] text-[#FFFFFF]"
                            : "text-[#5A657A] hover:text-[#14213D]"
                        }`}
                      >
                        Hari ini
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewScope("tomorrow");
                          setSelectedDate(tomorrowISO);
                        }}
                        className={`rounded-lg px-2.5 sm:px-3 py-1 text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 ${
                          viewScope === "tomorrow"
                            ? "bg-[#FCA311] text-[#14213D]"
                            : "text-[#5A657A] hover:text-[#14213D]"
                        }`}
                      >
                        Besok
                        {tomorrowTasksCount > 0 && (
                          <span
                            className={`rounded-full px-1.5 text-[10px] font-black ${
                              viewScope === "tomorrow"
                                ? "bg-[#14213D] text-[#FCA311]"
                                : "bg-[#FFF2D6] text-[#14213D]"
                            }`}
                          >
                            {tomorrowTasksCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewScope("upcoming")}
                        className={`rounded-lg px-2.5 sm:px-3 py-1 text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 ${
                          viewScope === "upcoming"
                            ? "bg-[#FCA311] text-[#14213D]"
                            : "text-[#5A657A] hover:text-[#14213D]"
                        }`}
                      >
                        Mendatang
                        {upcomingTasks.length > 0 && (
                          <span
                            className={`rounded-full px-1.5 text-[10px] font-black ${
                              viewScope === "upcoming"
                                ? "bg-[#14213D] text-[#FCA311]"
                                : "bg-[#FFF2D6] text-[#14213D]"
                            }`}
                          >
                            {upcomingTasks.length}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {viewScope === "upcoming" ? (
                    <div className="space-y-2.5">
                      {upcomingTasks.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#D8DDE6] bg-[#FFFFFF] p-6 text-center space-y-2.5">
                          <p className="text-xs font-medium text-[#5A657A]">
                            Belum ada tugas dengan deadline mendatang.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setNtDate(tomorrowISO);
                              setActivePage("new-task");
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#FCA311] px-4 py-2 text-xs font-extrabold text-[#14213D] hover:bg-[#E08E05] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah tugas dengan deadline
                          </button>
                        </div>
                      ) : (
                        upcomingTasks.map((task) => (
                          <div
                            key={task.id}
                            className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] px-4 py-3.5 flex items-center gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleDone(task.id)}
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[#98A2B3] hover:border-[#14213D] transition cursor-pointer"
                              aria-label="Tandai selesai"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                <span className="rounded-full bg-[#FFF2D6] px-2 py-0.5 text-[10px] font-extrabold text-[#14213D]">
                                  {formatShortDateLabel(task.scheduledDate)} ·{" "}
                                  {getDaysFromTodayLabel(task.scheduledDate)}
                                </span>
                              </div>
                              <div className="text-sm font-bold text-[#14213D] truncate">
                                {task.title}
                              </div>
                              <div className="text-[11px] font-medium text-[#5A657A] mt-0.5">
                                {task.startTime || "Fleksibel"} ·{" "}
                                {task.estimatedPomodoros} sesi fokus
                                {task.prayerAnchor
                                  ? ` · ${
                                      task.prayerRelation === "sebelum"
                                        ? "Sebelum"
                                        : "Ba'da"
                                    } ${PRAYER_LABELS[task.prayerAnchor]}`
                                  : ""}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={syncingTaskId === task.id}
                                onClick={() => void syncTaskToGoogleCalendar(task)}
                                title="Masukkan ke Google Calendar"
                                className={`hidden sm:inline-flex items-center justify-center rounded-lg border p-2 transition cursor-pointer ${
                                  task.googleEventId
                                    ? "bg-[#FFF2D6] border-[#FCA311] text-[#14213D]"
                                    : "border-[#E5E7EB] text-[#5A657A] hover:text-[#14213D]"
                                }`}
                              >
                                <Calendar className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task.id)}
                                title="Hapus"
                                className="rounded-lg p-2 text-[#98A2B3] hover:text-[#14213D] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <>
                  <div className="space-y-2.5">
                    {todayTasks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#D8DDE6] bg-[#FFFFFF] p-5 text-center text-xs font-medium text-[#5A657A]">
                        Belum ada tugas hari ini. Tambah satu yang paling ringan
                        dulu ya.
                      </div>
                    ) : activeTodayTasks.length === 0 ? (
                      <div className="rounded-xl border border-[#FCA311]/40 bg-[#FFF2D6]/60 p-4 text-center text-xs font-bold text-[#14213D]">
                        Semua tugas aktif sudah selesai!
                      </div>
                    ) : (
                      activeTodayTasks.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] px-4 py-3.5 flex items-center gap-3 transition"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleDone(task.id)}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[#98A2B3] hover:border-[#14213D] transition cursor-pointer"
                            aria-label="Tandai selesai"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-[#14213D] truncate">
                              {task.title}
                            </div>
                            <div className="text-[11px] font-medium text-[#5A657A] flex items-center gap-2 mt-0.5">
                              <span>
                                {task.startTime || "Fleksibel"} ·{" "}
                                {task.estimatedPomodoros} sesi fokus
                              </span>
                              {task.prayerAnchor && (
                                <span className="text-[#E08E05] font-semibold">
                                  ·{" "}
                                  {task.prayerRelation === "sebelum"
                                    ? "Sebelum"
                                    : "Ba'da"}{" "}
                                  {PRAYER_LABELS[task.prayerAnchor]}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={syncingTaskId === task.id}
                              onClick={() => void syncTaskToGoogleCalendar(task)}
                              title="Masukkan ke Google Calendar"
                              className={`hidden sm:inline-flex items-center justify-center rounded-lg border p-2 transition cursor-pointer ${
                                task.googleEventId
                                  ? "bg-[#FFF2D6] border-[#FCA311] text-[#14213D]"
                                  : "border-[#E5E7EB] text-[#5A657A] hover:text-[#14213D]"
                              }`}
                            >
                              <Calendar className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task.id)}
                              title="Hapus"
                              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-transparent p-2 text-[#98A2B3] hover:text-[#14213D] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedTaskId(task.id);
                                setActivePage("focus");
                              }}
                              className="rounded-xl bg-[#14213D] px-4 py-2 text-xs font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
                            >
                              Fokus
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick add inline */}
                  <form
                    onSubmit={handleQuickAddTask}
                    className="mt-3.5 flex gap-2"
                  >
                    <input
                      type="text"
                      value={quickTaskInput}
                      onChange={(e) => setQuickTaskInput(e.target.value)}
                      placeholder="Tulis tugas baru (mis: baca buku ba'da Isya 2 sesi)"
                      className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#14213D] outline-none focus:border-[#14213D]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#FCA311] px-4 py-2.5 text-xs font-extrabold text-[#14213D] hover:bg-[#E08E05] transition cursor-pointer whitespace-nowrap"
                    >
                      + Tambah tugas
                    </button>
                  </form>

                  {/* Bagian tugas yang sudah selesai (otomatis turun ke bawah, bisa di-collapse) */}
                  {completedTodayTasks.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-[#E5E7EB]">
                      <button
                        type="button"
                        onClick={() => setShowCompletedTasks((v) => !v)}
                        className="flex items-center justify-between w-full text-left mb-2.5 cursor-pointer group"
                      >
                        <span className="text-xs font-extrabold text-[#5A657A] group-hover:text-[#14213D]">
                          Selesai ({completedTodayTasks.length})
                        </span>
                        <span className="text-[11px] font-semibold text-[#5A657A]">
                          {showCompletedTasks ? "Sembunyikan" : "Tampilkan"}
                        </span>
                      </button>

                      {showCompletedTasks && (
                        <div className="space-y-2">
                          {completedTodayTasks.map((task) => (
                            <div
                              key={task.id}
                              className="rounded-xl bg-[#FFFFFF]/75 border border-[#E5E7EB] px-4 py-3 flex items-center gap-3 opacity-75 transition"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleDone(task.id)}
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#FCA311] border-2 border-[#FCA311] text-[#14213D] cursor-pointer"
                                aria-label="Kembalikan ke aktif"
                              >
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-semibold text-[#5A657A] line-through truncate">
                                  {task.title}
                                </div>
                                <div className="text-[11px] text-[#98A2B3]">
                                  {task.startTime || "Fleksibel"} ·{" "}
                                  {task.estimatedPomodoros} sesi fokus
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task.id)}
                                title="Hapus"
                                className="rounded-lg p-1.5 text-[#98A2B3] hover:text-[#14213D] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                    </>
                  )}
                </div>

                {/* Mobile quick shortcut cards (Lainnya) */}
                <div className="lg:hidden pt-1">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-sm font-extrabold text-[#14213D]">
                      Lainnya
                    </h3>
                    <span className="text-[11px] font-medium text-[#5A657A]">
                      Fitur tambahan
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setActivePage("journal")}
                      className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 text-left hover:border-[#FCA311] transition cursor-pointer"
                    >
                      <div className="text-sm font-extrabold text-[#14213D]">
                        Jurnal
                      </div>
                      <div className="text-[11px] text-[#5A657A] mt-0.5">
                        Refleksi diri
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage("muhasabah")}
                      className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 text-left hover:border-[#FCA311] transition cursor-pointer"
                    >
                      <div className="text-sm font-extrabold text-[#14213D]">
                        Muhasabah
                      </div>
                      <div className="text-[11px] text-[#5A657A] mt-0.5">
                        Mingguan
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column (Desktop): Live Timer + Titip ide + Teman fokus */}
              <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
                <FocusPanel
                  task={focusedTask}
                  focusMinutes={focusMinutes}
                  breakMinutes={breakMinutes}
                  onChangeFocusMinutes={setFocusMinutes}
                  onChangeBreakMinutes={setBreakMinutes}
                  completedSessionsToday={todayCompletedFocus}
                  onCompleteSession={handleCompleteSession}
                  parkingLot={parkingLot}
                  onAddParkingNote={handleAddParkingNote}
                  onToggleParkingNote={handleToggleParkingNote}
                  customTracks={customTracks}
                  onManageSongs={() => setActivePage("songs")}
                  compact
                />
              </div>
            </div>
          )}

          {/* ================= PAGE: FOKUS ================= */}
          {activePage === "focus" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <FocusPanel
                  task={focusedTask}
                  focusMinutes={focusMinutes}
                  breakMinutes={breakMinutes}
                  onChangeFocusMinutes={setFocusMinutes}
                  onChangeBreakMinutes={setBreakMinutes}
                  completedSessionsToday={todayCompletedFocus}
                  onCompleteSession={handleCompleteSession}
                  parkingLot={parkingLot}
                  onAddParkingNote={handleAddParkingNote}
                  onToggleParkingNote={handleToggleParkingNote}
                  customTracks={customTracks}
                  onManageSongs={() => setActivePage("songs")}
                />
              </div>
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5">
                  <h3 className="text-sm font-extrabold text-[#14213D] mb-3">
                    Antrean tugas
                  </h3>
                  <div className="space-y-2">
                    {todayTasks.map((t) => {
                      const active = focusedTask?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFocusedTaskId(t.id)}
                          className={`w-full text-left rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                            active
                              ? "bg-[#FCA311] text-[#14213D]"
                              : "bg-[#F4F6F9] text-[#14213D] hover:bg-[#E9ECEF]"
                          }`}
                        >
                          {t.title}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 rounded-xl bg-[#FFF2D6] px-3.5 py-2.5 text-[11px] font-semibold text-[#14213D]">
                    {PRAYER_LABELS[nextPrayer.name]} {nextPrayer.time}:{" "}
                    {formatCountdownLabel(nextPrayer.minutesRemaining)} — siap
                    jeda sejenak saat adzan.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= PAGE: TUGAS BARU (3 langkah) ================= */}
          {activePage === "new-task" && (
            <form
              onSubmit={handleSaveNewTaskPage}
              className="max-w-[600px] rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 sm:p-7 space-y-5"
            >
              <div>
                <p className="text-xs font-medium text-[#5A657A] mb-3">
                  Santai, cuma tiga langkah
                </p>
                <label className="block text-sm font-extrabold text-[#14213D] mb-2">
                  1. Mau ngapain?
                </label>
                <input
                  type="text"
                  required
                  value={ntTitle}
                  onChange={(e) => setNtTitle(e.target.value)}
                  placeholder="Misal: baca buku"
                  className="w-full rounded-xl border border-[#D8DDE6] bg-[#FFFFFF] px-4 py-3 text-sm font-medium outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-sm font-extrabold text-[#14213D] mb-2">
                  2. Target tanggal (deadline)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNtDate(todayISO)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                      ntDate === todayISO
                        ? "bg-[#FCA311] border-[#14213D] text-[#14213D]"
                        : "bg-[#FFFFFF] border-[#D8DDE6] text-[#14213D] hover:border-[#FCA311]"
                    }`}
                  >
                    Hari ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setNtDate(tomorrowISO)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                      ntDate === tomorrowISO
                        ? "bg-[#FCA311] border-[#14213D] text-[#14213D]"
                        : "bg-[#FFFFFF] border-[#D8DDE6] text-[#14213D] hover:border-[#FCA311]"
                    }`}
                  >
                    Besok
                  </button>
                  <input
                    type="date"
                    min={todayISO}
                    value={ntDate}
                    onChange={(e) => setNtDate(e.target.value || todayISO)}
                    aria-label="Pilih tanggal deadline"
                    className="col-span-2 sm:col-span-1 rounded-xl border border-[#D8DDE6] bg-[#FFFFFF] px-3 py-2 text-xs font-bold text-[#14213D] outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-extrabold text-[#14213D] mb-2">
                  3. Kapan? (setelah salat)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PRAYER_ORDER.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNtPrayer(p)}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                        ntPrayer === p
                          ? "bg-[#FCA311] border-[#14213D] text-[#14213D]"
                          : "bg-[#FFFFFF] border-[#D8DDE6] text-[#14213D] hover:border-[#FCA311]"
                      }`}
                    >
                      {PRAYER_LABELS[p]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-extrabold text-[#14213D] mb-2">
                  4. Berapa sesi fokus?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setNtSessions(num)}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                        ntSessions === num
                          ? "bg-[#FCA311] border-[#14213D] text-[#14213D]"
                          : "bg-[#FFFFFF] border-[#D8DDE6] text-[#14213D] hover:border-[#FCA311]"
                      }`}
                    >
                      {num} sesi
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ntSyncCal}
                  onChange={(e) => setNtSyncCal(e.target.checked)}
                  className="h-4 w-4 accent-[#14213D]"
                />
                <span className="text-xs font-bold text-[#14213D]">
                  Masukkan ke Google Calendar
                </span>
              </label>

              <div className="rounded-xl bg-[#FFF2D6] px-4 py-3 text-xs font-medium text-[#14213D]">
                Dikerjakan{" "}
                <strong>
                  {formatShortDateLabel(ntDate)} ({getDaysFromTodayLabel(ntDate)})
                </strong>{" "}
                setelah {PRAYER_LABELS[ntPrayer]} (
                {resolvePrayerAnchoredTime(prayerTimes, ntPrayer, "sesudah", 15)}
                ), sekitar {ntSessions * focusMinutes} menit fokus (belum
                termasuk istirahat).
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#14213D] py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
                >
                  Simpan tugas
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage("home")}
                  className="w-full rounded-xl bg-[#F4F6F9] py-3 text-sm font-bold text-[#14213D] hover:bg-[#E9ECEF] transition cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {/* ================= PAGE: LAGU SAYA ================= */}
          {activePage === "songs" && (
            <div className="max-w-[680px] space-y-4">
              <button
                type="button"
                onClick={() => setActivePage("focus")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCA311] px-4 py-2 text-xs font-extrabold text-[#14213D] hover:bg-[#E08E05] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Fokus
              </button>

              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#14213D] mb-2">
                    Unggah lagu (MP3 atau M4A, maks. 12 MB)
                  </h2>
                  <input
                    ref={songUploadRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleUploadCustomSong}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => songUploadRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#14213D]/40 bg-[#F8F9FB] py-4 text-xs font-bold text-[#14213D] hover:bg-[#FFF2D6] transition cursor-pointer"
                  >
                    <Upload className="h-4 w-4 text-[#FCA311]" />
                    Pilih file audio dari perangkatmu
                  </button>
                </div>

                <div className="rounded-xl bg-[#FFF2D6] px-4 py-2 text-xs font-semibold text-[#14213D]">
                  {DEFAULT_MUSIC_TRACKS.length + customTracks.length} lagu
                  tersedia ({customTracks.length} unggahan pribadi)
                </div>

                <div className="space-y-2">
                  {[...DEFAULT_MUSIC_TRACKS, ...customTracks].map((track) => {
                    const active = previewUrl === track.url && previewPlaying;
                    return (
                      <div
                        key={track.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#14213D] truncate">
                            {track.title}
                          </div>
                          <div className="text-[11px] text-[#5A657A] truncate">
                            {track.artist}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTogglePreviewSong(track.url)}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#14213D] text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
                          aria-label={active ? "Jeda" : "Putar"}
                        >
                          {active ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= PAGE: JURNAL ================= */}
          {activePage === "journal" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleSaveJournal}
                className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 space-y-4"
              >
                <p className="text-xs font-medium text-[#5A657A]">
                  Di sini kamu boleh cerita apa aja
                </p>
                <div>
                  <label className="block text-sm font-extrabold text-[#14213D] mb-1.5">
                    Gimana harimu hari ini?
                  </label>
                  <textarea
                    rows={4}
                    value={jDay}
                    onChange={(e) => setJDay(e.target.value)}
                    placeholder="Cerita aja, hari ini ada apa?"
                    className="w-full rounded-xl border border-[#D8DDE6] p-3.5 text-sm text-[#14213D] outline-none focus:border-[#14213D] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-[#14213D] mb-1.5">
                    Apa yang bikin kamu bersyukur hari ini?
                  </label>
                  <textarea
                    rows={2}
                    value={jGrateful}
                    onChange={(e) => setJGrateful(e.target.value)}
                    placeholder="Hal kecil juga boleh, lho..."
                    className="w-full rounded-xl border border-[#D8DDE6] p-3.5 text-sm text-[#14213D] outline-none focus:border-[#14213D] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-[#14213D] mb-1.5">
                    Apa yang ingin kamu lakukan lebih baik besok?
                  </label>
                  <textarea
                    rows={2}
                    value={jImprove}
                    onChange={(e) => setJImprove(e.target.value)}
                    placeholder="Nggak harus hal besar, tulis aja..."
                    className="w-full rounded-xl border border-[#D8DDE6] p-3.5 text-sm text-[#14213D] outline-none focus:border-[#14213D] resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#14213D] py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
                >
                  Simpan jurnal
                </button>
              </form>

              <div className="lg:col-span-5 space-y-3">
                <h2 className="text-sm font-extrabold text-[#14213D]">
                  Jurnal tersimpan ({notes.length})
                </h2>
                {notes.length === 0 ? (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 text-xs text-[#5A657A]">
                    Belum ada catatan tersimpan.
                  </div>
                ) : (
                  notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-extrabold text-[#14213D]">
                          {n.title || "Catatan"}
                        </span>
                        <span className="text-[10px] font-medium text-[#5A657A]">
                          {n.noteDate}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5568] whitespace-pre-line leading-relaxed">
                        {n.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ================= PAGE: MUHASABAH ================= */}
          {activePage === "muhasabah" && (
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-medium text-[#5A657A] -mt-3">
                Setiap usaha kecilmu berarti. Terima kasih sudah terus mencoba!
              </p>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 sm:p-5">
                  <div className="text-2xl sm:text-3xl font-black text-[#14213D] tabular-nums">
                    {weekStats.doneTasks}
                  </div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#5A657A] mt-0.5">
                    tugas selesai
                  </div>
                </div>
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 sm:p-5">
                  <div className="text-2xl sm:text-3xl font-black text-[#14213D] tabular-nums">
                    {weekStats.focusCount}
                  </div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#5A657A] mt-0.5">
                    sesi fokus
                  </div>
                </div>
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 sm:p-5">
                  <div className="text-2xl sm:text-3xl font-black text-[#14213D] tabular-nums">
                    {weekStats.pendingCount}
                  </div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#5A657A] mt-0.5">
                    tertunda
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Bar Chart + Pending */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5">
                    <h3 className="text-sm font-extrabold text-[#14213D] mb-4">
                      Sesi fokus per hari
                    </h3>
                    <div className="grid grid-cols-7 gap-2 items-end h-36">
                      {weekStats.days.map((d) => {
                        const pct = Math.max(
                          10,
                          Math.round((d.count / weekStats.maxCount) * 100)
                        );
                        return (
                          <div
                            key={d.iso}
                            className="flex flex-col items-center justify-end h-full gap-1.5"
                          >
                            <span className="text-[11px] font-bold text-[#14213D]">
                              {d.count}
                            </span>
                            <div
                              className="w-full max-w-[30px] rounded-lg bg-[#14213D] transition-all duration-500"
                              style={{ height: `${d.count > 0 ? pct : 8}%` }}
                            />
                            <span className="text-[10px] font-semibold text-[#5A657A]">
                              {d.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5">
                    <h3 className="text-sm font-extrabold text-[#14213D]">
                      Belum selesai hari ini
                    </h3>
                    <p className="text-xs text-[#5A657A] mt-1 mb-3">
                      {weekStats.pendingCount > 0
                        ? `Ada ${weekStats.pendingCount} tugas tertunda hari ini.`
                        : "Tidak ada tugas tertunda hari ini."}
                    </p>
                    <div className="space-y-2">
                      {weekStats.pendingCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMovePendingToTomorrow}
                          className="w-full rounded-xl bg-[#F4F6F9] py-2.5 text-xs font-extrabold text-[#14213D] hover:bg-[#E9ECEF] transition cursor-pointer"
                        >
                          Pindahkan ke besok
                        </button>
                      )}
                      {tomorrowTasksCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDate(tomorrowISO);
                            setViewScope("tomorrow");
                            setActivePage("home");
                          }}
                          className="w-full rounded-xl bg-[#FFF2D6] py-2.5 text-xs font-extrabold text-[#14213D] hover:bg-[#FFE6B3] transition cursor-pointer"
                        >
                          Lihat {tomorrowTasksCount} tugas besok →
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Reflection form */}
                <form
                  onSubmit={handleSaveReflection}
                  className="lg:col-span-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-extrabold text-[#14213D] mb-1.5">
                      Apa yang berjalan baik?
                    </label>
                    <textarea
                      rows={2}
                      value={mGood}
                      onChange={(e) => setMGood(e.target.value)}
                      placeholder="Misal: lebih tepat waktu"
                      className="w-full rounded-xl border border-[#D8DDE6] p-3 text-sm outline-none focus:border-[#14213D] resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#14213D] mb-1.5">
                      Apa yang mau diperbaiki?
                    </label>
                    <textarea
                      rows={2}
                      value={mImprove}
                      onChange={(e) => setMImprove(e.target.value)}
                      placeholder="Misal: kurangi menunda"
                      className="w-full rounded-xl border border-[#D8DDE6] p-3 text-sm outline-none focus:border-[#14213D] resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#14213D] mb-1.5">
                      Niat untuk minggu depan
                    </label>
                    <textarea
                      rows={2}
                      value={mNext}
                      onChange={(e) => setMNext(e.target.value)}
                      placeholder="Satu hal saja"
                      className="w-full rounded-xl border border-[#D8DDE6] p-3 text-sm outline-none focus:border-[#14213D] resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#FCA311] py-3 text-sm font-extrabold text-[#14213D] hover:bg-[#E08E05] transition cursor-pointer"
                  >
                    Simpan refleksi
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ================= PAGE: PANDUAN ================= */}
          {activePage === "guide" && (
            <div className="space-y-5">
              {/* Hero Banner proporsional & hangat */}
              <div className="relative overflow-hidden rounded-2xl bg-[#FCA311] px-6 py-7 sm:px-9 sm:py-8 flex flex-col sm:flex-row items-center gap-6">
                <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/15" />
                <div className="shrink-0 animate-float">
                  <Mascot size={126} earTone="white" mood="happy" />
                </div>
                <div className="relative z-10 text-center sm:text-left flex-1">
                  <span className="inline-block rounded-full bg-[#14213D] px-3 py-0.5 text-[10px] font-extrabold text-[#FCA311] mb-2">
                    Panduan singkat
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#14213D]">
                    Hai, aku Arin!
                  </h2>
                  <p className="mt-1.5 text-sm font-medium text-[#14213D]/85 max-w-[480px] leading-relaxed">
                    Aku bantu atur harimu mengikuti waktu salat — jadi tugas
                    tetap jalan pelan-pelan, dan waktu ibadah tetap jadi yang
                    utama.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActivePage("home")}
                      className="rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
                    >
                      Mulai di Beranda
                    </button>
                  </div>
                </div>
              </div>

              {/* 3 Kartu Alur Utama (bisa langsung diklik) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setNtPrayer(nextPrayer.name);
                    setActivePage("new-task");
                  }}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 text-left hover:border-[#FCA311] transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-[#FCA311] bg-[#FFF2D6] px-2.5 py-1 rounded-lg">
                      01
                    </span>
                    <span className="text-[11px] font-bold text-[#5A657A] group-hover:text-[#14213D]">
                      Buka →
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#14213D]">
                    Jadwal ikut salat
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A657A]">
                    Pilih tugas mau dikerjakan setelah Subuh, Dzuhur, Ashar,
                    Maghrib, atau Isya. Jam mulai otomatis menyesuaikan
                    lokasimu.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePage("focus")}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 text-left hover:border-[#FCA311] transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-[#FCA311] bg-[#FFF2D6] px-2.5 py-1 rounded-lg">
                      02
                    </span>
                    <span className="text-[11px] font-bold text-[#5A657A] group-hover:text-[#14213D]">
                      Buka →
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#14213D]">
                    Fokus &amp; teman audio
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A657A]">
                    Atur durasi fokus &amp; istirahat sesukamu, titip ide yang
                    lewat, dan putar murottal, suara alam, atau lagu favorit.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePage("journal")}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 text-left hover:border-[#FCA311] transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-[#FCA311] bg-[#FFF2D6] px-2.5 py-1 rounded-lg">
                      03
                    </span>
                    <span className="text-[11px] font-bold text-[#5A657A] group-hover:text-[#14213D]">
                      Buka →
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#14213D]">
                    Jurnal &amp; muhasabah
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A657A]">
                    Tulis cerita singkat setiap hari dan lihat progres
                    mingguanmu tanpa rasa bersalah kalau ada yang tertunda.
                  </p>
                </button>
              </div>

              {/* Strip Bawah: Tips Cepat & Koneksi */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5">
                  <h3 className="text-sm font-extrabold text-[#14213D] mb-3">
                    Tips cepat pakai Aturin
                  </h3>
                  <ul className="space-y-2.5 text-xs text-[#4A5568]">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#FCA311] shrink-0" />
                      <span>
                        Di <strong>Beranda</strong>, ketik langsung seperti{" "}
                        <span className="font-semibold text-[#14213D]">
                          &ldquo;Baca buku ba&apos;da Isya 2 sesi&rdquo;
                        </span>{" "}
                        biar jadwal otomatis terisi.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#FCA311] shrink-0" />
                      <span>
                        Klik tombol <strong>Lokasiku</strong> di atas agar waktu
                        salat akurat mengikuti GPS kamu.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#FCA311] shrink-0" />
                      <span>
                        Tekan{" "}
                        <kbd className="rounded bg-[#F4F6F9] border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-bold text-[#14213D]">
                          Ctrl + B
                        </kbd>{" "}
                        untuk sembunyikan atau tampilkan sidebar.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-[#14213D] text-[#FFFFFF] p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#FCA311] mb-2">
                      Google Calendar &amp; Privasi
                    </h3>
                    <p className="text-xs leading-relaxed text-[#E5E5E5]/85">
                      Setiap akun yang masuk terhubung ke{" "}
                      <strong>Google Calendar milik masing-masing</strong>. Data
                      tugas dan jurnalmu tersimpan privat dan tidak terlihat
                      oleh pengguna lain.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPrayerAlert({
                        name: nextPrayer.name,
                        time: prayerTimes[nextPrayer.name],
                      });
                      playGentlePrayerChime();
                    }}
                    className="mt-4 self-start rounded-xl bg-white/12 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-white/20 transition cursor-pointer"
                  >
                    Tes pop-up pengingat salat
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="mt-2 self-start rounded-xl bg-[#FCA311] px-4 py-2 text-xs font-extrabold text-[#14213D] hover:bg-[#E08E05] transition cursor-pointer"
                  >
                    Buka Pengaturan &amp; Profil
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Signature */}
        <footer className="mt-10 pt-4 text-center text-xs font-medium text-[#5A657A] space-y-1.5">
          <div>
            <span className="font-bold text-[#14213D]">Aulia&rsquo;s sign</span>{" "}
            · semoga bermanfaat buat harimu.
          </div>
          <div className="flex items-center justify-center gap-3 text-[11px]">
            <a href="/privacy" className="hover:text-[#14213D] underline">
              Kebijakan Privasi
            </a>
            <span>·</span>
            <a href="/terms" className="hover:text-[#14213D] underline">
              Ketentuan Layanan
            </a>
          </div>
        </footer>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] border-t border-[#E5E7EB] px-2 py-2 grid grid-cols-4 gap-1.5">
        {navItems.map((item) => {
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition cursor-pointer ${
                active
                  ? "bg-[#FCA311] text-[#14213D]"
                  : "text-[#5A657A] hover:text-[#14213D]"
              }`}
            >
              {item.icon}
              <span className={active ? "underline underline-offset-2" : ""}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Pop-up Pengingat Waktu Salat */}
      {prayerAlert && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#000000]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-[380px] rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-2xl p-6 text-center">
            <div className="flex justify-center mb-2">
              <div className="rounded-full bg-[#FFF2D6] p-3">
                <Mascot size={78} mood="prayer" />
              </div>
            </div>
            <span className="inline-block rounded-full bg-[#FCA311] px-3 py-0.5 text-[10px] font-extrabold text-[#14213D]">
              Waktu salat tiba
            </span>
            <h2 className="mt-2 text-2xl font-black text-[#14213D]">
              {PRAYER_LABELS[prayerAlert.name]} · {prayerAlert.time}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#5A657A] leading-relaxed">
              Yuk jeda sebentar dari tugasmu. Salat dulu dengan tenang, nanti
              kita lanjut lagi ya.
            </p>
            <button
              type="button"
              onClick={() => setPrayerAlert(null)}
              className="mt-5 w-full rounded-xl bg-[#14213D] py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
            >
              Siap, jeda dulu
            </button>
          </div>
        </div>
      )}

      {/* Settings & Profile Report Tracker Modal */}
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
          setFocusMinutes(next.pomodoroFocusMin);
          setBreakMinutes(next.pomodoroShortBreakMin);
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
