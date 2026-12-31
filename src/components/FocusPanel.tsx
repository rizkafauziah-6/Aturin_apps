"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ParkingLotNote, PomodoroMode, TaskItem } from "@/types";
import { FocusAudioCard, type MusicTrackItem } from "./FocusAudioCard";
import { Mascot } from "./Mascot";

/**
 * Alarm lembut berbasis Web Audio API (4 putaran lonceng ~6,5 detik)
 * agar user pasti notice saat waktu fokus / istirahat selesai, tanpa file MP3 tambahan.
 */
function playTimerAlarm() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const rounds = [0, 1.55, 3.1, 4.65];
    const chime = [
      { freq: 659.25, offset: 0.0 }, // E5
      { freq: 783.99, offset: 0.18 }, // G5
      { freq: 1046.5, offset: 0.36 }, // C6
      { freq: 783.99, offset: 0.56 }, // G5
    ];

    rounds.forEach((base) => {
      chime.forEach(({ freq, offset }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const start = ctx.currentTime + base + offset;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.28, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.62);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.65);
      });
    });

    return () => {
      try {
        void ctx.close();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

interface FocusPanelProps {
  task: TaskItem | null;
  focusMinutes: number;
  breakMinutes: number;
  onChangeFocusMinutes: (val: number) => void;
  onChangeBreakMinutes: (val: number) => void;
  completedSessionsToday: number;
  onCompleteSession: (
    taskId: string | null,
    mode: PomodoroMode,
    durationMinutes: number
  ) => void;
  parkingLot: ParkingLotNote[];
  onAddParkingNote: (content: string, taskId?: string) => void;
  onToggleParkingNote: (id: string) => void;
  customTracks: MusicTrackItem[];
  onManageSongs: () => void;
  compact?: boolean;
  forceStopAudioSignal?: number;
}

/**
 * Panel Timer Pomodoro bersih sesuai desain baru:
 * - Lingkaran progres emas (#FCA311)
 * - Adjust durasi bebas oleh user (tanpa tombol preset per menit)
 * - Titip ide & Teman fokus (dengan tombol Play bulat di kanan)
 */
export function FocusPanel({
  task,
  focusMinutes,
  breakMinutes,
  onChangeFocusMinutes,
  onChangeBreakMinutes,
  completedSessionsToday,
  onCompleteSession,
  parkingLot,
  onAddParkingNote,
  onToggleParkingNote,
  customTracks,
  onManageSongs,
  compact = false,
  forceStopAudioSignal = 0,
}: FocusPanelProps) {
  const [mode, setMode] = useState<PomodoroMode>("focus");
  const [isRunning, setIsRunning] = useState(false);
  const [streak, setStreak] = useState(0);
  const [ideaInput, setIdeaInput] = useState("");
  const [showIdeas, setShowIdeas] = useState(!compact);

  const getDurationSec = (m: PomodoroMode) => {
    if (m === "focus") return Math.max(1, focusMinutes) * 60;
    if (m === "short_break") return Math.max(1, breakMinutes) * 60;
    return 15 * 60;
  };

  const [secondsLeft, setSecondsLeft] = useState(getDurationSec("focus"));
  const [alarmModal, setAlarmModal] = useState<{
    kind: "focus" | "break";
    title: string;
    message: string;
    buttonLabel: string;
  } | null>(null);
  const stopAlarmRef = useRef<(() => void) | null>(null);

  const stopAlarmSound = useCallback(() => {
    stopAlarmRef.current?.();
    stopAlarmRef.current = null;
  }, []);

  const triggerAlarm = useCallback(() => {
    stopAlarmSound();
    stopAlarmRef.current = playTimerAlarm();
  }, [stopAlarmSound]);

  useEffect(() => {
    return () => stopAlarmSound();
  }, [stopAlarmSound]);

  const notifyTimerDone = useCallback(
    (finishedMode: PomodoroMode) => {
      const isFocus = finishedMode === "focus";
      const modalData = isFocus
        ? {
            kind: "focus" as const,
            title: "Waktu fokus selesai!",
            message:
              "Kerja bagus! Yuk istirahat sebentar, tarik napas, dan minum air putih dulu.",
            buttonLabel: "Oke, istirahat dulu",
          }
        : {
            kind: "break" as const,
            title: "Istirahat selesai!",
            message: "Yuk kembali pelan-pelan ke tugasmu. Aku temani.",
            buttonLabel: "Siap lanjut",
          };
      setAlarmModal(modalData);
      triggerAlarm();

      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification(`Aturin · ${modalData.title}`, {
            body: modalData.message,
            requireInteraction: true,
          });
        } catch {}
      }
    },
    [triggerAlarm]
  );

  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(getDurationSec(mode));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMinutes, breakMinutes, mode]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          const minsDone =
            mode === "focus"
              ? focusMinutes
              : mode === "short_break"
                ? breakMinutes
                : 15;
          onCompleteSession(task?.id ?? null, mode, minsDone);
          notifyTimerDone(mode);
          if (mode === "focus") {
            const nextStreak = streak + 1;
            setStreak(nextStreak);
            const nextMode: PomodoroMode =
              nextStreak % 4 === 0 ? "long_break" : "short_break";
            setMode(nextMode);
            return getDurationSec(nextMode);
          } else {
            setMode("focus");
            return getDurationSec("focus");
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, mode, streak, focusMinutes, breakMinutes, task, notifyTimerDone]);

  const totalSec = getDurationSec(mode);
  const progress = Math.min(1, Math.max(0, 1 - secondsLeft / totalSec));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  // Circular SVG ring math
  const radius = compact ? 64 : 74;
  const stroke = 11;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - (isRunning ? progress : 0));

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(getDurationSec(mode));
  };

  const handleTakeBreak = () => {
    setIsRunning(false);
    if (mode === "focus") {
      setMode("short_break");
      setSecondsLeft(getDurationSec("short_break"));
    } else {
      setMode("focus");
      setSecondsLeft(getDurationSec("focus"));
    }
  };

  const handleAddIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaInput.trim()) return;
    onAddParkingNote(ideaInput.trim(), task?.id);
    setIdeaInput("");
  };

  return (
    <div className="space-y-4">
      {/* Timer Card */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-5 text-center">
        <h3 className="text-sm font-extrabold text-[#14213D] truncate">
          {task ? task.title : "Fokus bebas"}
        </h3>
        <p className="text-xs text-[#5A657A] mt-0.5">
          {mode === "focus"
            ? isRunning
              ? "Satu langkah kecil dulu, aku temani."
              : "Pelan-pelan, aku temani ya"
            : mode === "short_break"
              ? "Tarik napas dulu, minum air putih ya."
              : "Istirahat panjang — terima kasih sudah berusaha"}
        </p>

        {/* Lingkaran Timer Emas */}
        <div className="relative mx-auto my-5 flex items-center justify-center w-fit">
          <svg
            width={(radius + stroke) * 2}
            height={(radius + stroke) * 2}
            className="-rotate-90"
          >
            <circle
              cx={radius + stroke}
              cy={radius + stroke}
              r={radius}
              stroke="#FCA311"
              strokeWidth={stroke}
              fill="none"
              opacity="0.28"
            />
            <circle
              cx={radius + stroke}
              cy={radius + stroke}
              r={radius}
              stroke="#FCA311"
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
            <span
              className={`${compact ? "text-3xl" : "text-4xl"
                } font-black tracking-tight text-[#14213D] tabular-nums`}
            >
              {mm}:{ss}
            </span>
            <span className="mt-1 text-[11px] font-semibold text-[#5A657A] leading-tight">
              {isRunning
                ? mode === "focus"
                  ? "Sedang fokus..."
                  : "Sedang istirahat..."
                : "Siap kalau kamu siap"}
            </span>
          </div>
        </div>

        {/* Input durasi bebas oleh user (TANPA tombol preset) */}
        <div className="grid grid-cols-2 gap-3 text-left">
          <div>
            <label className="block text-[11px] font-bold text-[#14213D] mb-1">
              Fokus (menit)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={focusMinutes}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onChangeFocusMinutes(
                  Number.isNaN(v) ? 1 : Math.min(180, Math.max(1, v))
                );
              }}
              className="w-full rounded-xl border border-[#14213D] bg-[#FFFFFF] px-3 py-2 text-center text-sm font-extrabold text-[#14213D] outline-none focus:ring-2 focus:ring-[#FCA311]/40 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#14213D] mb-1">
              Istirahat (menit)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onChangeBreakMinutes(
                  Number.isNaN(v) ? 1 : Math.min(60, Math.max(1, v))
                );
              }}
              className="w-full rounded-xl border border-[#14213D] bg-[#FFFFFF] px-3 py-2 text-center text-sm font-extrabold text-[#14213D] outline-none focus:ring-2 focus:ring-[#FCA311]/40 tabular-nums"
            />
          </div>
        </div>

        <p className="mt-3 text-[11px] font-medium text-[#5A657A]">
          {completedSessionsToday} sesi selesai · setelah 4 sesi, istirahat
          panjang 15 menit ·{" "}
          <button
            type="button"
            onClick={() => notifyTimerDone(mode)}
            className="font-bold text-[#14213D] underline hover:text-[#E08E05] cursor-pointer"
          >
            Tes alarm
          </button>
        </p>

        {/* Kontrol tombol bersih */}
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setAlarmModal(null);
                stopAlarmSound();
                if (
                  !isRunning &&
                  typeof window !== "undefined" &&
                  "Notification" in window &&
                  Notification.permission === "default"
                ) {
                  void Notification.requestPermission().catch(() => {});
                }
                setIsRunning((r) => !r);
              }}
              className="rounded-xl bg-[#14213D] py-2.5 text-xs font-extrabold text-[#FFFFFF] hover:bg-[#000000] active:scale-[0.98] transition cursor-pointer"
            >
              {isRunning
                ? "Jeda"
                : mode === "focus"
                  ? "Mulai fokus"
                  : "Mulai istirahat"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-[#14213D] bg-[#FFFFFF] py-2.5 text-xs font-bold text-[#14213D] hover:bg-[#F4F6F9] transition cursor-pointer"
            >
              Ulangi
            </button>
          </div>
          <button
            type="button"
            onClick={handleTakeBreak}
            className="w-full rounded-xl bg-[#FFF2D6] border border-[#FCA311]/40 py-2.5 text-xs font-bold text-[#14213D] hover:bg-[#FFE6B3] transition cursor-pointer"
          >
            {mode === "focus" ? "Istirahat sekarang" : "Kembali fokus"}
          </button>
        </div>
      </div>

      {/* Titip Ide */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h4 className="text-xs font-extrabold text-[#14213D]">
            Kepikiran sesuatu? Catat dulu disini!
          </h4>
          {compact && (
            <button
              type="button"
              onClick={() => setShowIdeas((s) => !s)}
              className="text-[11px] font-bold text-[#FCA311] cursor-pointer"
            >
              {showIdeas ? "Tutup" : "Lihat"}
            </button>
          )}
        </div>
        <form onSubmit={handleAddIdea} className="flex gap-2">
          <input
            type="text"
            value={ideaInput}
            onChange={(e) => setIdeaInput(e.target.value)}
            placeholder="Tulis singkat"
            className="flex-1 rounded-xl border border-[#D8DDE6] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#14213D] outline-none focus:border-[#14213D]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#FCA311] px-3.5 py-2 text-xs font-extrabold text-[#14213D] hover:bg-[#E08E05] transition cursor-pointer"
          >
            Titip
          </button>
        </form>
        {showIdeas && (
          <div className="mt-2.5 space-y-1.5 max-h-28 overflow-y-auto">
            {parkingLot.length === 0 ? (
              <p className="rounded-lg bg-[#F4F6F9] px-3 py-2 text-[11px] text-[#5A657A]">
                Contoh: ide desain portofolio
              </p>
            ) : (
              parkingLot.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onToggleParkingNote(note.id)}
                  className={`w-full text-left rounded-lg px-3 py-1.5 text-[11px] font-medium transition cursor-pointer ${note.resolved
                      ? "bg-[#FFF2D6] line-through text-[#5A657A]"
                      : "bg-[#F4F6F9] text-[#14213D] hover:bg-[#FFF2D6]/60"
                    }`}
                >
                  {note.content}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Teman fokus (clean play button on the right) */}
      <FocusAudioCard
        customTracks={customTracks}
        onManageSongs={onManageSongs}
        compact={compact}
        forceStopSignal={forceStopAudioSignal}
      />

      {/* Pop-up Pengingat Timer Selesai (gaya seragam dengan pop-up waktu salat) */}
      {alarmModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#000000]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-[380px] rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-2xl p-6 text-center">
            <div className="flex justify-center mb-2">
              <div className="rounded-full bg-[#FFF2D6] p-3">
                <Mascot
                  size={78}
                  mood={alarmModal.kind === "focus" ? "happy" : "idle"}
                />
              </div>
            </div>
            <span className="inline-block rounded-full bg-[#FCA311] px-3 py-0.5 text-[10px] font-extrabold text-[#14213D]">
              {alarmModal.kind === "focus" ? "Sesi selesai" : "Istirahat selesai"}
            </span>
            <h2 className="mt-2 text-2xl font-black text-[#14213D]">
              {alarmModal.title}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#5A657A] leading-relaxed">
              {alarmModal.message}
            </p>
            <button
              type="button"
              onClick={() => {
                stopAlarmSound();
                setAlarmModal(null);
              }}
              className="mt-5 w-full rounded-xl bg-[#14213D] py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
            >
              {alarmModal.buttonLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
