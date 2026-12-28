import type {
  ParkingLotNote,
  PersonalNote,
  PomodoroSessionLog,
  TaskItem,
} from "@/types";
import { getTodayISO } from "./prayer-times";

export function createSeedTasks(dateISO = getTodayISO()): TaskItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "task-seed-1",
      title: "Tilawah & Murajaah pagi",
      notes: "Baca 2 halaman sebelum mulai aktivitas kuliah.",
      firstStep: "Buka mushaf & baca 1 ayat pertama",
      scheduledDate: dateISO,
      startTime: "04:45",
      durationMinutes: 25,
      prayerAnchor: "subuh",
      prayerRelation: "sesudah",
      prayerOffsetMinutes: 20,
      energyMode: "santai",
      estimatedPomodoros: 1,
      completedPomodoros: 1,
      status: "done",
      reminderMinutes: 10,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "task-seed-2",
      title: "Ringkas materi Struktur Data (Tree & Graph)",
      notes: "Fokus ke traversal BFS/DFS dan contoh soal UTS.",
      firstStep: "Buka slide kuliah halaman 12 & tulis 3 poin utama",
      scheduledDate: dateISO,
      startTime: "13:00",
      durationMinutes: 50,
      prayerAnchor: "dzuhur",
      prayerRelation: "sesudah",
      prayerOffsetMinutes: 60,
      energyMode: "fokus",
      estimatedPomodoros: 2,
      completedPomodoros: 1,
      status: "in_progress",
      reminderMinutes: 15,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "task-seed-3",
      title: "Rapikan catatan proyek Aturin",
      notes: "Cek alur Google Calendar Events dan jadwal waktu salat.",
      firstStep: "Tulis 1 checklist fitur MVP yang belum selesai",
      scheduledDate: dateISO,
      startTime: "15:40",
      durationMinutes: 25,
      prayerAnchor: "ashar",
      prayerRelation: "sesudah",
      prayerOffsetMinutes: 25,
      energyMode: "santai",
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      status: "todo",
      reminderMinutes: 10,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "task-seed-4",
      title: "Kerjakan laporan praktikum basis data",
      notes: "Bagian ERD dan normalisasi 3NF. Satu blok fokus per tugas.",
      firstStep: "Buka dokumen laporan dan buat judul sub-bab 3.1",
      scheduledDate: dateISO,
      startTime: "19:35",
      durationMinutes: 75,
      prayerAnchor: "isya",
      prayerRelation: "sesudah",
      prayerOffsetMinutes: 15,
      energyMode: "fokus",
      estimatedPomodoros: 3,
      completedPomodoros: 0,
      status: "todo",
      reminderMinutes: 15,
      googleEventId: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSeedSessions(
  dateISO = getTodayISO()
): PomodoroSessionLog[] {
  const now = new Date();
  const earlier1 = new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString();
  const earlier2 = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();

  // Tambahkan beberapa sesi hari sebelumnya untuk grafik muhasabah mingguan
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;

  return [
    {
      id: "sess-1",
      taskId: "task-seed-1",
      taskTitle: "Tilawah & Murajaah pagi",
      mode: "focus",
      durationMinutes: 25,
      completedAt: earlier1,
      sessionDate: dateISO,
    },
    {
      id: "sess-2",
      taskId: "task-seed-2",
      taskTitle: "Ringkas materi Struktur Data (Tree & Graph)",
      mode: "focus",
      durationMinutes: 25,
      completedAt: earlier2,
      sessionDate: dateISO,
    },
    {
      id: "sess-prev-1",
      taskTitle: "Latihan soal Algoritma",
      mode: "focus",
      durationMinutes: 25,
      completedAt: yesterday.toISOString(),
      sessionDate: fmt(yesterday),
    },
    {
      id: "sess-prev-2",
      taskTitle: "Latihan soal Algoritma",
      mode: "focus",
      durationMinutes: 25,
      completedAt: yesterday.toISOString(),
      sessionDate: fmt(yesterday),
    },
    {
      id: "sess-prev-3",
      taskTitle: "Baca jurnal referensi",
      mode: "focus",
      durationMinutes: 25,
      completedAt: twoDaysAgo.toISOString(),
      sessionDate: fmt(twoDaysAgo),
    },
  ];
}

export function createSeedParkingLot(): ParkingLotNote[] {
  return [
    {
      id: "park-1",
      content: "Tanya jadwal asistensi praktikum ke asisten lab",
      resolved: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function createSeedNotes(dateISO = getTodayISO()): PersonalNote[] {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;

  return [
    {
      id: "note-seed-1",
      title: "Mulai pelan-pelan hari ini",
      content:
        "Hari ini fokus beresin 1 tugas penting dulu setelah Dzuhur. Nggak perlu ngebut, yang penting jalan.",
      mood: "tenang",
      tag: "Pribadi",
      noteDate: dateISO,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "note-seed-2",
      title: "Progres belajar",
      content:
        "Alhamdulillah akhirnya paham konsep BFS & DFS setelah ngulang 2 sesi fokus.",
      mood: "bersyukur",
      tag: "Belajar",
      noteDate: fmt(yesterday),
      createdAt: yesterday.toISOString(),
      updatedAt: yesterday.toISOString(),
    },
  ];
}
