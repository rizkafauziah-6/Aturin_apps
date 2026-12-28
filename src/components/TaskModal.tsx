"use client";

import React, { useEffect, useState } from "react";
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  type EnergyMode,
  type PrayerName,
  type PrayerRelation,
  type PrayerTimes,
  type TaskItem,
} from "@/types";
import { resolvePrayerAnchoredTime } from "@/lib/prayer-times";
import { parseNaturalTaskInput } from "@/lib/task-parser";
import { X, Sparkles, CalendarCheck, Zap, Coffee, Clock } from "lucide-react";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (
    task: Omit<TaskItem, "id" | "createdAt" | "updatedAt">,
    editingId?: string
  ) => void;
  initialTask?: TaskItem | null;
  defaultPrayerAnchor?: PrayerName;
  prayerTimes: PrayerTimes;
  focusMinutes: number;
  selectedDate: string;
}

export function TaskModal({
  open,
  onClose,
  onSave,
  initialTask,
  defaultPrayerAnchor,
  prayerTimes,
  focusMinutes,
  selectedDate,
}: TaskModalProps) {
  const [quickText, setQuickText] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [firstStep, setFirstStep] = useState("");
  const [scheduledDate, setScheduledDate] = useState(selectedDate);
  const [scheduleMode, setScheduleMode] = useState<"prayer" | "clock">("prayer");
  const [prayerAnchor, setPrayerAnchor] = useState<PrayerName>("isya");
  const [prayerRelation, setPrayerRelation] = useState<PrayerRelation>("sesudah");
  const [prayerOffset, setPrayerOffset] = useState(15);
  const [startTime, setStartTime] = useState("19:30");
  const [estimatedPomodoros, setEstimatedPomodoros] = useState(1);
  const [energyMode, setEnergyMode] = useState<EnergyMode>("fokus");
  const [reminderMinutes, setReminderMinutes] = useState(10);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setNotes(initialTask.notes || "");
      setFirstStep(initialTask.firstStep || "");
      setScheduledDate(initialTask.scheduledDate);
      setEstimatedPomodoros(initialTask.estimatedPomodoros);
      setEnergyMode(initialTask.energyMode);
      setReminderMinutes(initialTask.reminderMinutes);
      if (initialTask.prayerAnchor) {
        setScheduleMode("prayer");
        setPrayerAnchor(initialTask.prayerAnchor);
        setPrayerRelation(initialTask.prayerRelation || "sesudah");
        setPrayerOffset(initialTask.prayerOffsetMinutes ?? 15);
      } else {
        setScheduleMode("clock");
      }
      setStartTime(initialTask.startTime || "09:00");
    } else {
      setQuickText("");
      setTitle("");
      setNotes("");
      setFirstStep("");
      setScheduledDate(selectedDate);
      const anchor = defaultPrayerAnchor || "isya";
      setScheduleMode("prayer");
      setPrayerAnchor(anchor);
      setPrayerRelation("sesudah");
      setPrayerOffset(15);
      setStartTime(
        resolvePrayerAnchoredTime(prayerTimes, anchor, "sesudah", 15)
      );
      setEstimatedPomodoros(1);
      setEnergyMode("fokus");
      setReminderMinutes(10);
    }
  }, [open, initialTask, defaultPrayerAnchor, prayerTimes, selectedDate]);

  useEffect(() => {
    if (scheduleMode === "prayer") {
      setStartTime(
        resolvePrayerAnchoredTime(
          prayerTimes,
          prayerAnchor,
          prayerRelation,
          prayerOffset
        )
      );
    }
  }, [scheduleMode, prayerAnchor, prayerRelation, prayerOffset, prayerTimes]);

  if (!open) return null;

  const handleApplyQuickParse = () => {
    if (!quickText.trim()) return;
    const parsed = parseNaturalTaskInput(quickText, prayerTimes, focusMinutes);
    setTitle(parsed.title);
    setEstimatedPomodoros(parsed.estimatedPomodoros);
    setEnergyMode(parsed.energyMode);
    if (parsed.prayerAnchor) {
      setScheduleMode("prayer");
      setPrayerAnchor(parsed.prayerAnchor);
      setPrayerRelation(parsed.prayerRelation || "sesudah");
      setPrayerOffset(parsed.prayerOffsetMinutes);
    } else if (parsed.startTime) {
      setScheduleMode("clock");
      setStartTime(parsed.startTime);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const resolvedTime =
      scheduleMode === "prayer"
        ? resolvePrayerAnchoredTime(
            prayerTimes,
            prayerAnchor,
            prayerRelation,
            prayerOffset
          )
        : startTime;

    onSave(
      {
        title: title.trim(),
        notes: notes.trim() || undefined,
        firstStep: firstStep.trim() || undefined,
        scheduledDate,
        startTime: resolvedTime,
        durationMinutes: Math.max(15, estimatedPomodoros * focusMinutes),
        prayerAnchor: scheduleMode === "prayer" ? prayerAnchor : undefined,
        prayerRelation: scheduleMode === "prayer" ? prayerRelation : undefined,
        prayerOffsetMinutes: prayerOffset,
        energyMode,
        estimatedPomodoros,
        completedPomodoros: initialTask?.completedPomodoros ?? 0,
        status: initialTask?.status ?? "todo",
        reminderMinutes,
        googleEventId: initialTask?.googleEventId ?? null,
        googleEventSyncedAt: initialTask?.googleEventSyncedAt ?? null,
      },
      initialTask?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/65 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-[540px] max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#FFFFFF] text-[#14213D] shadow-2xl border border-[#E5E5E5] p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#000000]">
              {initialTask ? "Edit Tugas" : "Tambah Tugas Baru"}
            </h2>
            <p className="text-xs font-medium text-[#4A5568]">
              Tersimpan sebagai 1 blok fokus di timeline &amp; Google Calendar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 bg-[#E5E5E5] hover:bg-[#FCA311]/30 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!initialTask && (
          <div className="mb-5 rounded-2xl bg-[#FFF2D6] p-3 border border-[#FCA311]">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#14213D] mb-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E08E05]" />
              Cepat: ketik bahasa bebas
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyQuickParse();
                  }
                }}
                placeholder="mis: Baca paper AI ba'da Isya 2 sesi fokus"
                className="flex-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#FCA311]"
              />
              <button
                type="button"
                onClick={handleApplyQuickParse}
                className="rounded-xl bg-[#14213D] px-3.5 py-2 text-xs font-bold text-[#FCA311] hover:bg-[#000000] transition cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Judul Tugas</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Apa yang ingin kamu kerjakan?"
              className="w-full rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] px-4 py-3 text-sm font-semibold outline-none focus:border-[#FCA311]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              Langkah pertama 5 menit{" "}
              <span className="font-medium text-[#4A5568]">(opsional)</span>
            </label>
            <input
              type="text"
              value={firstStep}
              onChange={(e) => setFirstStep(e.target.value)}
              placeholder="Contoh: Buka file laporan dan tulis judul sub-bab"
              className="w-full rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] px-4 py-2.5 text-sm font-medium outline-none focus:border-[#FCA311]"
            />
          </div>

          <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#E08E05]" />
                Waktu Pengerjaan
              </span>
              <div className="flex rounded-full bg-[#E5E5E5] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setScheduleMode("prayer")}
                  className={`rounded-full px-3 py-1 transition cursor-pointer ${
                    scheduleMode === "prayer"
                      ? "bg-[#14213D] text-[#FCA311]"
                      : "text-[#4A5568]"
                  }`}
                >
                  Waktu Salat
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleMode("clock")}
                  className={`rounded-full px-3 py-1 transition cursor-pointer ${
                    scheduleMode === "clock"
                      ? "bg-[#14213D] text-[#FCA311]"
                      : "text-[#4A5568]"
                  }`}
                >
                  Jam Tetap
                </button>
              </div>
            </div>

            {scheduleMode === "prayer" ? (
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={prayerRelation}
                  onChange={(e) =>
                    setPrayerRelation(e.target.value as PrayerRelation)
                  }
                  className="rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  <option value="sesudah">Ba&apos;da</option>
                  <option value="sebelum">Sebelum</option>
                </select>
                <select
                  value={prayerAnchor}
                  onChange={(e) =>
                    setPrayerAnchor(e.target.value as PrayerName)
                  }
                  className="rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  {PRAYER_ORDER.map((p) => (
                    <option key={p} value={p}>
                      {PRAYER_LABELS[p]} ({prayerTimes[p]})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-2.5 py-2">
                  <input
                    type="number"
                    min={0}
                    max={180}
                    step={5}
                    value={prayerOffset}
                    onChange={(e) =>
                      setPrayerOffset(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full bg-transparent text-xs font-bold outline-none text-center"
                  />
                  <span className="text-[11px] font-semibold text-[#4A5568]">
                    mnt
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs rounded-xl bg-[#14213D] px-3 py-2 text-[#FFFFFF]">
              <span className="font-semibold text-white/75">
                Jam terjadwal di kalender:
              </span>
              <span className="font-extrabold text-[#FCA311]">
                {scheduledDate} · {startTime} ({estimatedPomodoros * focusMinutes} mnt)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3">
              <label className="block text-[11px] font-bold text-[#4A5568] mb-2">
                Estimasi Sesi Pomodoro
              </label>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setEstimatedPomodoros((v) => Math.max(1, v - 1))
                  }
                  className="h-8 w-8 rounded-full bg-[#E5E5E5] font-black hover:bg-[#FCA311] cursor-pointer"
                >
                  −
                </button>
                <span className="text-sm font-extrabold">
                  {estimatedPomodoros} sesi
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEstimatedPomodoros((v) => Math.min(12, v + 1))
                  }
                  className="h-8 w-8 rounded-full bg-[#E5E5E5] font-black hover:bg-[#FCA311] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3">
              <label className="block text-[11px] font-bold text-[#4A5568] mb-2">
                Mode Energi
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEnergyMode("fokus")}
                  className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold transition cursor-pointer ${
                    energyMode === "fokus"
                      ? "bg-[#14213D] text-[#FCA311]"
                      : "bg-[#E5E5E5] text-[#4A5568]"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Fokus
                </button>
                <button
                  type="button"
                  onClick={() => setEnergyMode("santai")}
                  className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold transition cursor-pointer ${
                    energyMode === "santai"
                      ? "bg-[#FCA311] text-[#000000]"
                      : "bg-[#E5E5E5] text-[#4A5568]"
                  }`}
                >
                  <Coffee className="h-3.5 w-3.5" />
                  Santai
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                Reminder Google Calendar
              </label>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                className="w-full rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] px-3 py-2.5 text-xs font-bold outline-none"
              >
                <option value={5}>5 menit sebelum</option>
                <option value={10}>10 menit sebelum</option>
                <option value={15}>15 menit sebelum</option>
                <option value={30}>30 menit sebelum</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Catatan</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ringkas & opsional"
                className="w-full rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] px-3 py-2.5 text-xs font-semibold outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-[#E5E5E5] px-5 py-3 text-sm font-bold text-[#4A5568] hover:bg-[#E5E5E5]/50 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-[#14213D] px-5 py-3 text-sm font-extrabold text-[#FCA311] shadow-md hover:bg-[#000000] active:scale-[0.98] transition cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              {initialTask ? "Simpan Perubahan" : "Simpan ke Timeline"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
