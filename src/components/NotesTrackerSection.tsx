"use client";

import React, { useMemo, useState } from "react";
import {
  NOTE_MOOD_META,
  type NoteMood,
  type PersonalNote,
} from "@/types";
import { getTodayISO } from "@/lib/prayer-times";
import { Plus, Trash2, Check, ArrowLeft } from "lucide-react";

interface NotesTrackerSectionProps {
  notes: PersonalNote[];
  onAddNote: (note: {
    title?: string;
    content: string;
    mood: NoteMood;
    tag?: string;
    noteDate: string;
  }) => void;
  onUpdateNote: (
    id: string,
    patch: { title?: string; content: string; mood: NoteMood; tag?: string }
  ) => void;
  onDeleteNote: (id: string) => void;
  onBackToSchedule: () => void;
}

const MOOD_DOT_COLORS: Record<NoteMood, string> = {
  tenang: "#2F855A",
  semangat: "#FCA311",
  bersyukur: "#14213D",
  lelah: "#718096",
};

const TAG_OPTIONS = ["Pribadi", "Belajar", "Kerja", "Ibadah", "Ide"];

/**
 * Halaman Catatan khusus — desain tenang, editorial, dan minimalis
 * (bukan tumpukan kartu di bawah timeline).
 */
export function NotesTrackerSection({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onBackToSchedule,
}: NotesTrackerSectionProps) {
  const [filterMood, setFilterMood] = useState<"all" | NoteMood>("all");
  const [selectedId, setSelectedId] = useState<string | "new">(
    notes[0]?.id ?? "new"
  );

  // Draft state for new or active note
  const activeNote =
    selectedId === "new"
      ? null
      : notes.find((n) => n.id === selectedId) || null;

  const [title, setTitle] = useState(activeNote?.title ?? "");
  const [content, setContent] = useState(activeNote?.content ?? "");
  const [mood, setMood] = useState<NoteMood>(activeNote?.mood ?? "tenang");
  const [tag, setTag] = useState(activeNote?.tag ?? "Pribadi");
  const [savedNotice, setSavedNotice] = useState(false);

  const openNoteInEditor = (note: PersonalNote) => {
    setSelectedId(note.id);
    setTitle(note.title ?? "");
    setContent(note.content);
    setMood(note.mood);
    setTag(note.tag ?? "Pribadi");
    setSavedNotice(false);
  };

  const startNewNote = () => {
    setSelectedId("new");
    setTitle("");
    setContent("");
    setMood("tenang");
    setTag("Pribadi");
    setSavedNotice(false);
  };

  const sortedNotes = useMemo(() => {
    const filtered =
      filterMood === "all"
        ? notes
        : notes.filter((n) => n.mood === filterMood);
    return [...filtered].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
  }, [notes, filterMood]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    if (activeNote) {
      onUpdateNote(activeNote.id, {
        title: title.trim() || undefined,
        content: content.trim(),
        mood,
        tag,
      });
    } else {
      onAddNote({
        title: title.trim() || undefined,
        content: content.trim(),
        mood,
        tag,
        noteDate: getTodayISO(),
      });
      setTitle("");
      setContent("");
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleDeleteActive = () => {
    if (!activeNote) return;
    onDeleteNote(activeNote.id);
    startNewNote();
  };

  const formatShortDate = (isoDate: string) => {
    try {
      const [y, m, d] = isoDate.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      });
    } catch {
      return isoDate;
    }
  };

  return (
    <section className="mt-6">
      {/* Minimal page header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E5E5]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToSchedule}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#526079] hover:text-[#14213D] hover:bg-[#E5E5E5]/60 transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Jadwal
          </button>
          <span className="h-4 w-px bg-[#E5E5E5]" />
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#000000]">
            Catatan
          </h2>
          <span className="text-xs font-medium text-[#526079]">
            {notes.length} tersimpan
          </span>
        </div>

        <button
          type="button"
          onClick={startNewNote}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#14213D] px-3.5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#000000] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Catatan baru
        </button>
      </div>

      {/* Filter tab garis bawah yang tenang */}
      <div className="flex items-center gap-5 overflow-x-auto pt-3 pb-1 border-b border-[#E5E5E5] text-xs font-semibold">
        <button
          type="button"
          onClick={() => setFilterMood("all")}
          className={`pb-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
            filterMood === "all"
              ? "border-[#14213D] text-[#000000] font-bold"
              : "border-transparent text-[#526079] hover:text-[#14213D]"
          }`}
        >
          Semua
        </button>
        {(Object.keys(NOTE_MOOD_META) as NoteMood[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setFilterMood(m)}
            className={`inline-flex items-center gap-1.5 pb-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              filterMood === m
                ? "border-[#FCA311] text-[#000000] font-bold"
                : "border-transparent text-[#526079] hover:text-[#14213D]"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: MOOD_DOT_COLORS[m] }}
            />
            {NOTE_MOOD_META[m].label}
          </button>
        ))}
      </div>

      {/* Two-column editorial workspace */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Kolom kiri: daftar catatan dengan pembatas garis tipis */}
        <aside className="md:col-span-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] overflow-hidden">
          {sortedNotes.length === 0 ? (
            <div className="p-5 text-xs text-[#526079]">
              Belum ada catatan di filter ini.
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E5E5] max-h-[520px] overflow-y-auto">
              {sortedNotes.map((note) => {
                const isSelected = selectedId === note.id;
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => openNoteInEditor(note)}
                      className={`w-full text-left px-4 py-3.5 transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F8F9FB] border-l-[3px] border-l-[#FCA311]"
                          : "hover:bg-[#F8F9FB]/70 border-l-[3px] border-l-transparent"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-[#000000] truncate">
                          {note.title || "Tanpa judul"}
                        </span>
                        <span className="text-[10px] font-medium text-[#526079] shrink-0">
                          {formatShortDate(note.noteDate)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#526079] line-clamp-2 leading-relaxed">
                        {note.content}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-[10px] font-medium text-[#526079]">
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: MOOD_DOT_COLORS[note.mood] }}
                          />
                          {NOTE_MOOD_META[note.mood].label}
                        </span>
                        {note.tag && (
                          <>
                            <span>·</span>
                            <span>{note.tag}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Kolom kanan: editor catatan bersih tanpa nested card berlebihan */}
        <form
          onSubmit={handleSave}
          className="md:col-span-8 rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] p-5 sm:p-7 flex flex-col min-h-[380px]"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul catatan"
            className="w-full bg-transparent text-xl font-extrabold text-[#000000] placeholder:text-[#9AA5B1] outline-none pb-2 border-b border-transparent focus:border-[#E5E5E5]"
          />

          <textarea
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tulis apa saja di sini..."
            className="mt-3 flex-1 w-full resize-none bg-transparent text-sm leading-7 text-[#14213D] placeholder:text-[#9AA5B1] outline-none min-h-[210px]"
          />

          {/* Footer editor yang tenang & rapi */}
          <div className="mt-4 pt-4 border-t border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as NoteMood)}
                className="rounded-lg bg-[#F5F6F8] border border-[#E5E5E5] px-2.5 py-1.5 text-xs font-semibold text-[#14213D] outline-none"
                aria-label="Suasana hati"
              >
                {(Object.keys(NOTE_MOOD_META) as NoteMood[]).map((m) => (
                  <option key={m} value={m}>
                    {NOTE_MOOD_META[m].label}
                  </option>
                ))}
              </select>

              <select
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="rounded-lg bg-[#F5F6F8] border border-[#E5E5E5] px-2.5 py-1.5 text-xs font-semibold text-[#14213D] outline-none"
                aria-label="Kategori"
              >
                {TAG_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              {activeNote && (
                <button
                  type="button"
                  onClick={handleDeleteActive}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#526079] hover:text-[#000000] hover:bg-[#F5F6F8] transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCA311] px-4 py-2 text-xs font-extrabold text-[#000000] hover:bg-[#E08E05] transition cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Tersimpan
                </>
              ) : activeNote ? (
                "Perbarui"
              ) : (
                "Simpan catatan"
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
