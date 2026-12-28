"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PRAYER_LABELS,
  type ParkingLotNote,
  type PomodoroMode,
  type PomodoroPreset,
  type PrayerTimes,
  type TaskItem,
} from "@/types";
import {
  formatCountdownLabel,
  getCurrentMinutes,
  getNextPrayer,
} from "@/lib/prayer-times";
import {
  AMBIENT_TRACKS,
  ambientAudio,
  type AmbientTrackId,
} from "@/lib/ambient-audio";
import {
  POPULAR_SURAHS,
  QARI_OPTIONS,
  fetchSurahAudioUrl,
} from "@/lib/quran-audio";

const DEFAULT_MUSIC_TRACKS = [
  {
    id: "sabda-cinta",
    title: "Sabda Cinta",
    artist: "Budi Doremi",
    url: "/audio/sabda-cinta.mp3",
  },
  {
    id: "memori-baik",
    title: "Memori Baik",
    artist: "Sheila On 7",
    url: "/audio/memori-baik.mp3",
  },
  {
    id: "to-make-you-want-me",
    title: "To Make You Want Me",
    artist: "Skyline",
    url: "/audio/to-make-you-want-me.mp3",
  },
];
import { Mascot } from "./Mascot";
import { IslamicGeometryBloom } from "./IslamicGeometryBloom";
import {
  Play,
  Pause,
  RotateCcw,
  X,
  CheckCircle2,
  Lightbulb,
  Plus,
  BellRing,
  Music,
  Volume2,
  VolumeX,
  Upload,
  BookOpen,
  Loader2,
} from "lucide-react";

interface PomodoroModalProps {
  open: boolean;
  onClose: () => void;
  task: TaskItem | null;
  prayerTimes: PrayerTimes;
  todayCompletedSessions: number;
  parkingLot: ParkingLotNote[];
  onAddParkingNote: (content: string, taskId?: string) => void;
  onToggleParkingNote: (id: string) => void;
  onCompleteSession: (
    taskId: string | null,
    mode: PomodoroMode,
    durationMinutes: number
  ) => void;
}

export function PomodoroModal({
  open,
  onClose,
  task,
  prayerTimes,
  todayCompletedSessions,
  parkingLot,
  onAddParkingNote,
  onToggleParkingNote,
  onCompleteSession,
}: PomodoroModalProps) {
  const [preset, setPreset] = useState<PomodoroPreset>("25/5");
  const [customFocus, setCustomFocus] = useState(35);
  const [customBreak, setCustomBreak] = useState(7);
  const [mode, setMode] = useState<PomodoroMode>("focus");
  const [focusStreak, setFocusStreak] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [noteInput, setNoteInput] = useState("");

  // Music & Murottal player state
  const [audioTab, setAudioTab] = useState<"ambient" | "quran" | "mp3">(
    "ambient"
  );
  const [selectedTrack, setSelectedTrack] = useState<AmbientTrackId>("none");
  const [selectedSurah, setSelectedSurah] = useState<number>(67); // Al-Mulk
  const [selectedQari, setSelectedQari] = useState<string>("05"); // Misyari Al-Afasi
  const [quranAudioUrl, setQuranAudioUrl] = useState<string | null>(null);
  const [quranLoading, setQuranLoading] = useState(false);
  const [quranError, setQuranError] = useState<string | null>(null);

  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.55);
  const [activeMusicUrl, setActiveMusicUrl] = useState<string>(
    DEFAULT_MUSIC_TRACKS[0].url
  );
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const quranAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    ambientAudio.setVolume(musicVolume);
    if (audioRef.current) audioRef.current.volume = musicVolume;
    if (quranAudioRef.current) quranAudioRef.current.volume = musicVolume;
  }, [musicVolume]);

  useEffect(() => {
    if (!open) {
      ambientAudio.stop();
      audioRef.current?.pause();
      quranAudioRef.current?.pause();
      setIsMusicPlaying(false);
    }
  }, [open]);

  const stopAllMusic = () => {
    ambientAudio.stop();
    audioRef.current?.pause();
    quranAudioRef.current?.pause();
    setIsMusicPlaying(false);
  };

  const handleSelectTrack = (id: AmbientTrackId) => {
    if (
      audioTab === "ambient" &&
      selectedTrack === id &&
      isMusicPlaying
    ) {
      stopAllMusic();
      return;
    }
    audioRef.current?.pause();
    quranAudioRef.current?.pause();
    setAudioTab("ambient");
    setSelectedTrack(id);
    ambientAudio.setVolume(musicVolume);
    ambientAudio.play(id);
    setIsMusicPlaying(true);
  };

  const handlePlayQuran = async (
    surahNum = selectedSurah,
    qariId = selectedQari
  ) => {
    setQuranError(null);
    setQuranLoading(true);
    stopAllMusic();
    setAudioTab("quran");
    setSelectedSurah(surahNum);
    setSelectedQari(qariId);
    try {
      const url = await fetchSurahAudioUrl(surahNum, qariId);
      setQuranAudioUrl(url);
      setIsMusicPlaying(true);
      // Putar setelah src terpasang
      setTimeout(() => {
        if (quranAudioRef.current) {
          quranAudioRef.current.volume = musicVolume;
          void quranAudioRef.current.play().catch(() => {
            setIsMusicPlaying(false);
          });
        }
      }, 60);
    } catch (err) {
      setQuranError(
        err instanceof Error
          ? err.message
          : "Tidak dapat memuat audio murottal."
      );
      setIsMusicPlaying(false);
    } finally {
      setQuranLoading(false);
    }
  };

  const handleSelectMusicTrack = (url: string) => {
    if (audioTab === "mp3" && activeMusicUrl === url && isMusicPlaying) {
      stopAllMusic();
      return;
    }
    stopAllMusic();
    setAudioTab("mp3");
    setActiveMusicUrl(url);
    setIsMusicPlaying(true);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.volume = musicVolume;
        void audioRef.current.play().catch(() => {
          setIsMusicPlaying(false);
        });
      }
    }, 60);
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopAllMusic();
    setSelectedTrack("none");
    setAudioTab("mp3");
    if (customAudioUrl) {
      URL.revokeObjectURL(customAudioUrl);
    }
    const url = URL.createObjectURL(file);
    setCustomAudioUrl(url);
    setCustomAudioName(file.name);
    setActiveMusicUrl(url);
    setIsMusicPlaying(true);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.volume = musicVolume;
        void audioRef.current.play().catch(() => {
          setIsMusicPlaying(false);
        });
      }
    }, 60);
  };

  const handleToggleMusic = () => {
    if (isMusicPlaying) {
      stopAllMusic();
      return;
    }
    if (audioTab === "quran") {
      if (quranAudioUrl && quranAudioRef.current) {
        quranAudioRef.current.volume = musicVolume;
        void quranAudioRef.current.play();
        setIsMusicPlaying(true);
      } else {
        void handlePlayQuran(selectedSurah, selectedQari);
      }
      return;
    }
    if (audioTab === "mp3" && audioRef.current) {
      audioRef.current.volume = musicVolume;
      void audioRef.current.play();
      setIsMusicPlaying(true);
      return;
    }
    const target = selectedTrack === "none" ? "rain" : selectedTrack;
    setAudioTab("ambient");
    setSelectedTrack(target);
    ambientAudio.play(target);
    setIsMusicPlaying(true);
  };

  const focusMin =
    preset === "25/5" ? 25 : preset === "50/10" ? 50 : customFocus;
  const shortBreakMin =
    preset === "25/5" ? 5 : preset === "50/10" ? 10 : customBreak;
  const longBreakMin = 15;

  const getDurationSeconds = (m: PomodoroMode) => {
    if (m === "focus") return focusMin * 60;
    if (m === "short_break") return shortBreakMin * 60;
    return longBreakMin * 60;
  };

  const [secondsLeft, setSecondsLeft] = useState(getDurationSeconds("focus"));

  useEffect(() => {
    setIsRunning(false);
    setSecondsLeft(getDurationSeconds(mode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, customFocus, customBreak, mode]);

  useEffect(() => {
    if (!open || !isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          const durationDone =
            mode === "focus"
              ? focusMin
              : mode === "short_break"
              ? shortBreakMin
              : longBreakMin;
          onCompleteSession(task?.id ?? null, mode, durationDone);

          if (mode === "focus") {
            const nextStreak = focusStreak + 1;
            setFocusStreak(nextStreak);
            const nextMode: PomodoroMode =
              nextStreak % 4 === 0 ? "long_break" : "short_break";
            setMode(nextMode);
            return getDurationSeconds(nextMode);
          } else {
            setMode("focus");
            return getDurationSeconds("focus");
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isRunning, mode, focusStreak, focusMin, shortBreakMin, task]);

  const nextPrayer = useMemo(
    () => getNextPrayer(getCurrentMinutes(), prayerTimes),
    [prayerTimes]
  );

  const isPrayerSoon = nextPrayer.minutesRemaining <= 20;

  if (!open) return null;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const totalSec = getDurationSeconds(mode);
  const progress = Math.min(1, Math.max(0, 1 - secondsLeft / totalSec));

  const handleFinishEarly = () => {
    setIsRunning(false);
    const durationDone =
      mode === "focus"
        ? focusMin
        : mode === "short_break"
        ? shortBreakMin
        : longBreakMin;
    onCompleteSession(task?.id ?? null, mode, durationDone);
    if (mode === "focus") {
      const nextStreak = focusStreak + 1;
      setFocusStreak(nextStreak);
      setMode(nextStreak % 4 === 0 ? "long_break" : "short_break");
    } else {
      setMode("focus");
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddParkingNote(noteInput.trim(), task?.id);
    setNoteInput("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-3 sm:p-6">
      <div className="relative w-full max-w-[780px] max-h-[94vh] overflow-y-auto rounded-2xl bg-[#14213D] text-[#FFFFFF] border border-[#FCA311]/25 shadow-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCA311] px-3 py-1 text-[11px] font-extrabold text-[#000000]">
              {mode === "focus"
                ? "Sesi Fokus"
                : mode === "short_break"
                ? "Istirahat Pendek"
                : "Istirahat Panjang (4 Sesi)"}
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-[#FFFFFF]">
              {task ? task.title : "Fokus Bebas"}
            </h2>
            {task?.firstStep && (
              <p className="mt-1 text-xs font-medium text-[#E5E5E5]/75">
                Langkah pertama: {task.firstStep}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              onClose();
            }}
            className="rounded-full bg-white/10 p-2 hover:bg-white/20 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sadar waktu salat banner */}
        <div
          className={`mt-4 flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
            isPrayerSoon
              ? "bg-[#FCA311] text-[#000000]"
              : "bg-white/10 text-[#E5E5E5]"
          }`}
        >
          <span className="flex items-center gap-2">
            <BellRing
              className={`h-4 w-4 ${isPrayerSoon ? "text-[#000000]" : "text-[#FCA311]"}`}
            />
            {isPrayerSoon
              ? `Sebentar lagi waktu ${PRAYER_LABELS[nextPrayer.name]} (${nextPrayer.time}) — siap-siap jeda sejenak ya.`
              : `Salat berikutnya: ${PRAYER_LABELS[nextPrayer.name]} pukul ${nextPrayer.time} (${formatCountdownLabel(nextPrayer.minutesRemaining)})`}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 flex flex-col items-center">
            <Mascot
              variant="face-only"
              size={145}
              mood={isPrayerSoon ? "prayer" : isRunning ? "focus" : "idle"}
              className="mb-2"
            />

            <div className="flex items-center gap-1.5 rounded-full bg-white/10 p-1 mb-4">
              {(["25/5", "50/10", "custom"] as PomodoroPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition cursor-pointer ${
                    preset === p
                      ? "bg-[#FCA311] text-[#000000]"
                      : "text-[#E5E5E5]/75 hover:text-[#FFFFFF]"
                  }`}
                >
                  {p === "custom" ? "Custom" : p}
                </button>
              ))}
            </div>

            {preset === "custom" && (
              <div className="flex items-center gap-3 mb-4 text-xs font-bold">
                <label className="flex items-center gap-1.5">
                  Fokus
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={customFocus}
                    onChange={(e) =>
                      setCustomFocus(Math.max(5, Number(e.target.value) || 25))
                    }
                    className="w-14 rounded-xl bg-white/15 px-2 py-1 text-center outline-none"
                  />
                  m
                </label>
                <label className="flex items-center gap-1.5">
                  Istirahat
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={customBreak}
                    onChange={(e) =>
                      setCustomBreak(Math.max(1, Number(e.target.value) || 5))
                    }
                    className="w-14 rounded-xl bg-white/15 px-2 py-1 text-center outline-none"
                  />
                  m
                </label>
              </div>
            )}

            <div className="relative flex flex-col items-center justify-center rounded-2xl bg-[#000000] border border-white/10 text-[#FFFFFF] px-10 py-6 w-full shadow-lg">
              <div className="text-6xl sm:text-7xl font-black tracking-tight tabular-nums">
                {mm}:{ss}
              </div>
              <div className="mt-4 h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FCA311] transition-all duration-500"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] font-bold text-[#E5E5E5]/70">
                <span>Sesi ke-{(focusStreak % 4) + 1} dari 4 sebelum istirahat panjang</span>
                {task && (
                  <>
                    <span>·</span>
                    <span className="text-[#FCA311]">
                      Tugas: {task.completedPomodoros}/{task.estimatedPomodoros}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(getDurationSeconds(mode));
                }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-[#FFFFFF] hover:bg-white/20 transition cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="flex items-center gap-2 rounded-2xl bg-[#FCA311] px-8 py-3.5 text-sm font-extrabold text-[#000000] shadow-md hover:bg-[#E08E05] active:scale-[0.98] transition cursor-pointer"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-5 w-5" /> Jeda
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" /> Mulai
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleFinishEarly}
                className="flex items-center gap-1.5 rounded-2xl bg-[#FFFFFF] px-4 py-3.5 text-xs font-extrabold text-[#14213D] hover:bg-[#E5E5E5] transition cursor-pointer"
                title="Tandai sesi selesai sekarang"
              >
                <CheckCircle2 className="h-4 w-4 text-[#FCA311]" />
                Selesai
              </button>
            </div>
          </div>

          <div className="md:col-span-5 space-y-4">
            {/* Pemutar Audio Fokus: Suara Fokus | Murottal | Musik */}
            <div className="rounded-3xl bg-[#FFFFFF] text-[#14213D] p-4 shadow-sm">
              <audio ref={audioRef} src={activeMusicUrl} loop />
              {quranAudioUrl && (
                <audio
                  ref={quranAudioRef}
                  src={quranAudioUrl}
                  loop
                />
              )}

              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#000000]">
                  {audioTab === "quran" ? (
                    <BookOpen className="h-4 w-4 text-[#FCA311]" />
                  ) : (
                    <Music className="h-4 w-4 text-[#FCA311]" />
                  )}
                  Audio Fokus
                </h3>
                <button
                  type="button"
                  disabled={quranLoading}
                  onClick={handleToggleMusic}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold transition cursor-pointer disabled:opacity-70 ${
                    isMusicPlaying
                      ? "bg-[#FCA311] text-[#000000]"
                      : "bg-[#14213D] text-[#FFFFFF]"
                  }`}
                >
                  {quranLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : isMusicPlaying ? (
                    <>
                      <Pause className="h-3 w-3" /> Jeda
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> Putar
                    </>
                  )}
                </button>
              </div>

              {/* Tab Switcher */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F2F2F2] p-1 mb-3">
                {(
                  [
                    { id: "ambient", label: "Suara Fokus" },
                    { id: "quran", label: "Murottal" },
                    { id: "mp3", label: "Musik" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAudioTab(tab.id)}
                    className={`rounded-xl py-1.5 text-[10px] font-extrabold transition cursor-pointer ${
                      audioTab === tab.id
                        ? "bg-[#14213D] text-[#FCA311]"
                        : "text-[#4A5568] hover:text-[#000000]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {audioTab === "ambient" && (
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {AMBIENT_TRACKS.map((t) => {
                    const active =
                      audioTab === "ambient" &&
                      selectedTrack === t.id &&
                      isMusicPlaying;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTrack(t.id)}
                        className={`rounded-xl px-2.5 py-2 text-left transition cursor-pointer border ${
                          active
                            ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                            : "bg-[#F5F5F5] text-[#14213D] border-transparent hover:bg-[#FFF2D6]"
                        }`}
                      >
                        <div className="text-[11px] font-extrabold leading-tight">
                          {t.label}
                        </div>
                        <div
                          className={`text-[10px] truncate ${
                            active ? "text-[#E5E5E5]/75" : "text-[#4A5568]"
                          }`}
                        >
                          {t.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {audioTab === "quran" && (
                <div className="space-y-2 mb-3">
                  <select
                    value={selectedQari}
                    onChange={(e) => {
                      const nextQari = e.target.value;
                      setSelectedQari(nextQari);
                      if (isMusicPlaying) {
                        void handlePlayQuran(selectedSurah, nextQari);
                      }
                    }}
                    className="w-full rounded-xl bg-[#F5F5F5] px-2.5 py-2 text-[11px] font-bold text-[#14213D] outline-none"
                  >
                    {QARI_OPTIONS.map((q) => (
                      <option key={q.id} value={q.id}>
                        Qari: {q.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-0.5">
                    {POPULAR_SURAHS.map((s) => {
                      const active =
                        selectedSurah === s.number &&
                        quranAudioUrl !== null &&
                        isMusicPlaying;
                      return (
                        <button
                          key={s.number}
                          type="button"
                          onClick={() => void handlePlayQuran(s.number, selectedQari)}
                          className={`rounded-xl px-2.5 py-1.5 text-left transition cursor-pointer border ${
                            active
                              ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                              : "bg-[#F5F5F5] text-[#14213D] border-transparent hover:bg-[#FFF2D6]"
                          }`}
                        >
                          <div className="text-[11px] font-extrabold leading-tight truncate">
                            {s.name}
                          </div>
                          <div
                            className={`text-[9px] truncate ${
                              active ? "text-[#E5E5E5]/75" : "text-[#4A5568]"
                            }`}
                          >
                            {s.meaning} · {s.ayahs} ayat
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {quranError && (
                    <p className="text-[10px] font-semibold text-[#E08E05]">
                      {quranError}
                    </p>
                  )}
                  <p className="text-[9px] font-medium text-[#4A5568]">
                    Sumber audio: EQuran.id API v2 (loop otomatis).
                  </p>
                </div>
              )}

              {audioTab === "mp3" && (
                <div className="mb-3 space-y-2">
                  <div className="space-y-1.5">
                    {DEFAULT_MUSIC_TRACKS.map((track) => {
                      const active =
                        activeMusicUrl === track.url && isMusicPlaying;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handleSelectMusicTrack(track.url)}
                          className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer border ${
                            active
                              ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                              : "bg-[#F5F5F5] text-[#14213D] border-transparent hover:bg-[#FFF2D6]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-extrabold leading-tight truncate">
                              {track.title}
                            </div>
                            <div
                              className={`text-[10px] truncate ${
                                active ? "text-[#E5E5E5]/75" : "text-[#4A5568]"
                              }`}
                            >
                              {track.artist}
                            </div>
                          </div>
                          {active ? (
                            <Pause className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Play className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          )}
                        </button>
                      );
                    })}
                    {customAudioUrl && customAudioName && (
                      <button
                        type="button"
                        onClick={() => handleSelectMusicTrack(customAudioUrl)}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer border ${
                          activeMusicUrl === customAudioUrl && isMusicPlaying
                            ? "bg-[#14213D] text-[#FCA311] border-[#14213D]"
                            : "bg-[#F5F5F5] text-[#14213D] border-transparent hover:bg-[#FFF2D6]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold leading-tight truncate">
                            {customAudioName}
                          </div>
                          <div className="text-[10px] opacity-70">
                            Audio pilihan kamu
                          </div>
                        </div>
                        {activeMusicUrl === customAudioUrl && isMusicPlaying ? (
                          <Pause className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Play className="h-3.5 w-3.5 shrink-0 opacity-70" />
                        )}
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleCustomAudioUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#14213D]/25 bg-[#F5F5F5] px-3 py-2 text-[11px] font-extrabold text-[#14213D] hover:bg-[#FFF2D6] transition cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#FCA311]" />
                    {customAudioName ? "Ganti File Audio" : "Upload MP3 Sendiri"}
                  </button>
                </div>
              )}

              {/* Volume Control */}
              <div className="flex items-center gap-2 pt-1 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setMusicVolume((v) => (v > 0 ? 0 : 0.55))}
                  className="text-[#14213D] opacity-75 hover:opacity-100 cursor-pointer"
                  title="Bisukan / Nyalakan"
                >
                  {musicVolume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  className="flex-1 accent-[#FCA311] cursor-pointer"
                />
                <span className="text-[10px] font-bold text-[#4A5568] w-7 text-right tabular-nums">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] text-[#14213D] p-4 flex items-center gap-4 shadow-sm">
              <IslamicGeometryBloom
                completedSessions={todayCompletedSessions}
                goalSessions={8}
                size={92}
              />
              <div>
                <h3 className="text-sm font-extrabold text-[#000000]">
                  Ritme Fokus Hari Ini
                </h3>
                <p className="mt-0.5 text-xs text-[#4A5568]">
                  {todayCompletedSessions} sesi selesai. Setiap sesi mengisi
                  satu segmen dial fokusmu.
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-[#FFFFFF] text-[#14213D] p-4 shadow-sm">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#000000] mb-1">
                <Lightbulb className="h-4 w-4 text-[#FCA311]" />
                Catat Dulu
              </h3>
              <p className="text-[11px] text-[#4A5568] mb-2.5">
                Lagi kepikiran hal lain? Tulis sebentar di sini biar fokusmu
                nggak buyar.
              </p>
              <form onSubmit={handleAddNote} className="flex gap-1.5 mb-3">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Tulis cepat..."
                  className="flex-1 rounded-xl bg-[#E5E5E5]/60 px-3 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#FCA311]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#14213D] p-2 text-[#FCA311] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {parkingLot.length === 0 ? (
                  <p className="text-[11px] text-[#4A5568]/70 italic">
                    Belum ada catatan pikiran.
                  </p>
                ) : (
                  parkingLot.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => onToggleParkingNote(note.id)}
                      className={`w-full text-left rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        note.resolved
                          ? "bg-[#FFF2D6] line-through text-[#4A5568]"
                          : "bg-[#F5F5F5] text-[#14213D] hover:bg-[#FFF2D6]/60"
                      }`}
                    >
                      {note.content}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
