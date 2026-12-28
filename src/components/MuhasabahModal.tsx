"use client";

import React, { useMemo } from "react";
import type { PomodoroSessionLog, TaskItem } from "@/types";
import { IslamicGeometryBloom } from "./IslamicGeometryBloom";
import { X, TrendingUp, CheckCircle2, Clock } from "lucide-react";

interface MuhasabahModalProps {
  open: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  sessions: PomodoroSessionLog[];
}

export function MuhasabahModal({
  open,
  onClose,
  tasks,
  sessions,
}: MuhasabahModalProps) {
  const stats = useMemo(() => {
    const focusSessions = sessions.filter((s) => s.mode === "focus");
    const totalMinutes = focusSessions.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    const doneTasks = tasks.filter((t) => t.status === "done").length;
    const totalEstimated = tasks.reduce(
      (sum, t) => sum + t.estimatedPomodoros,
      0
    );
    const totalActualOnTasks = tasks.reduce(
      (sum, t) => sum + t.completedPomodoros,
      0
    );

    const today = new Date();
    const days = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(d.getDate()).padStart(2, "0")}`;
      const label = d.toLocaleDateString("id-ID", { weekday: "short" });
      const count = focusSessions.filter((s) => s.sessionDate === iso).length;
      return { iso, label, count };
    });

    const maxCount = Math.max(4, ...days.map((d) => d.count));
    return {
      totalFocusSessions: focusSessions.length,
      totalMinutes,
      doneTasks,
      totalTasks: tasks.length,
      totalEstimated,
      totalActualOnTasks,
      days,
      maxCount,
    };
  }, [tasks, sessions]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FFFFFF] text-[#14213D] shadow-2xl border border-[#E5E5E5] p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#000000]">
              Muhasabah Mingguan
            </h2>
            <p className="text-xs font-medium text-[#4A5568]">
              Refleksi ringan perkiraan vs sesi fokus yang benar-benar tercapai.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 bg-[#E5E5E5] hover:bg-[#FCA311]/30 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-xl bg-[#14213D] text-[#FFFFFF] p-5 flex items-center gap-5 mb-5 relative overflow-hidden">
          <IslamicGeometryBloom
            completedSessions={stats.totalFocusSessions}
            goalSessions={8}
            size={96}
          />
          <div>
            <p className="text-xs font-semibold text-[#FCA311]">
              Ritme Fokus 7 Hari
            </p>
            <h3 className="text-2xl font-black mt-0.5">
              {stats.totalFocusSessions} sesi fokus
            </h3>
            <p className="text-xs text-[#E5E5E5]/75 mt-1">
              Setara {stats.totalMinutes} menit waktu fokus yang penuh kesadaran.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3">
            <CheckCircle2 className="h-4 w-4 text-[#FCA311] mb-1" />
            <div className="text-lg font-black text-[#000000]">
              {stats.doneTasks}/{stats.totalTasks}
            </div>
            <div className="text-[11px] font-semibold text-[#4A5568]">
              Tugas selesai
            </div>
          </div>
          <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3">
            <Clock className="h-4 w-4 text-[#14213D] mb-1" />
            <div className="text-lg font-black text-[#000000]">
              {stats.totalEstimated}
            </div>
            <div className="text-[11px] font-semibold text-[#4A5568]">
              Estimasi sesi
            </div>
          </div>
          <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3">
            <TrendingUp className="h-4 w-4 text-[#FCA311] mb-1" />
            <div className="text-lg font-black text-[#000000]">
              {stats.totalActualOnTasks}
            </div>
            <div className="text-[11px] font-semibold text-[#4A5568]">
              Sesi aktual
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-[#F7F7F7] border border-[#E5E5E5] p-4">
          <h4 className="text-xs font-extrabold text-[#000000] mb-4">
            Ritme Fokus 7 Hari Terakhir
          </h4>
          <div className="grid grid-cols-7 gap-2 items-end h-32">
            {stats.days.map((d) => {
              const pct = Math.max(
                10,
                Math.round((d.count / stats.maxCount) * 100)
              );
              return (
                <div
                  key={d.iso}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[10px] font-extrabold text-[#14213D]">
                    {d.count}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end rounded-xl bg-[#E5E5E5] overflow-hidden p-0.5">
                    <div
                      className="w-full rounded-lg transition-all duration-500"
                      style={{
                        height: `${d.count > 0 ? pct : 6}%`,
                        backgroundColor: d.count > 0 ? "#FCA311" : "#C5C8CE",
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#4A5568]">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] font-medium text-[#4A5568]">
          Tidak perlu sempurna setiap hari — yang penting terus kembali dengan
          tenang di waktu salat berikutnya.
        </p>
      </div>
    </div>
  );
}
