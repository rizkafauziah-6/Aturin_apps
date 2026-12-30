"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  POPULAR_SURAHS,
  QARI_OPTIONS,
  fetchAllSurahs,
  fetchSurahAudioUrl,
  type SurahPreset,
} from "@/lib/quran-audio";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Loader2,
} from "lucide-react";

export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  url: string;
  isCustom?: boolean;
}

export const DEFAULT_MUSIC_TRACKS: MusicTrackItem[] = [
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

interface FocusAudioCardProps {
  /** Jika naik nilainya, audio otomatis berhenti */
  forceStopSignal?: number;
  customTracks: MusicTrackItem[];
  onManageSongs: () => void;
  compact?: boolean;
}

/**
 * Kartu "Teman fokus" bersih: Murottal (114 surah Quran.com) & Lagu saya.
 */
export function FocusAudioCard({
  forceStopSignal = 0,
  customTracks,
  onManageSongs,
}: FocusAudioCardProps) {
  const [tab, setTab] = useState<"murottal" | "songs">("murottal");
  const [surahList, setSurahList] = useState<SurahPreset[]>(POPULAR_SURAHS);
  const [selectedSurah, setSelectedSurah] = useState<number>(67); // Al-Mulk
  const [selectedQari] = useState<string>(QARI_OPTIONS[0].id);
  const [quranUrl, setQuranUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allSongs = [...DEFAULT_MUSIC_TRACKS, ...customTracks];
  const [selectedSongUrl, setSelectedSongUrl] = useState<string>(
    DEFAULT_MUSIC_TRACKS[0].url
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatOne, setRepeatOne] = useState(true);

  const quranRef = useRef<HTMLAudioElement | null>(null);
  const songRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAllSurahs().then((list) => {
      if (active) setSurahList(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const stopAll = () => {
    quranRef.current?.pause();
    songRef.current?.pause();
    setIsPlaying(false);
  };

  useEffect(() => {
    if (forceStopSignal > 0) stopAll();
  }, [forceStopSignal]);

  const currentSurah =
    surahList.find((s) => s.number === selectedSurah) || surahList[0];
  const currentSong =
    allSongs.find((s) => s.url === selectedSongUrl) || allSongs[0];

  const loadAndPlaySurah = async (surahNum: number) => {
    stopAll();
    setError(null);
    setSelectedSurah(surahNum);
    setLoading(true);
    try {
      const url = await fetchSurahAudioUrl(surahNum, selectedQari);
      setQuranUrl(url);
      setIsPlaying(true);
      setTimeout(() => {
        void quranRef.current?.play().catch(() => setIsPlaying(false));
      }, 60);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat audio dari Quran.com."
      );
      setIsPlaying(false);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePlay = async () => {
    const qPlaying = Boolean(quranRef.current && !quranRef.current.paused);
    const sPlaying = Boolean(songRef.current && !songRef.current.paused);
    if (isPlaying || qPlaying || sPlaying) {
      stopAll();
      return;
    }
    if (tab === "murottal") {
      if (quranUrl && quranRef.current) {
        try {
          await quranRef.current.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
        return;
      }
      await loadAndPlaySurah(selectedSurah);
      return;
    }
    if (songRef.current) {
      try {
        await songRef.current.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleStepSurah = (dir: -1 | 1) => {
    const idx = surahList.findIndex((s) => s.number === selectedSurah);
    const nextIdx = (idx + dir + surahList.length) % surahList.length;
    const nextSurah = surahList[nextIdx].number;
    if (isPlaying && tab === "murottal") {
      void loadAndPlaySurah(nextSurah);
    } else {
      setSelectedSurah(nextSurah);
      setQuranUrl(null);
    }
  };

  const handleStepSong = (dir: -1 | 1) => {
    const idx = allSongs.findIndex((s) => s.url === selectedSongUrl);
    const nextIdx = (idx + dir + allSongs.length) % allSongs.length;
    const nextUrl = allSongs[nextIdx].url;
    setSelectedSongUrl(nextUrl);
    if (isPlaying && tab === "songs") {
      stopAll();
      setTimeout(() => {
        void songRef.current?.play().catch(() => setIsPlaying(false));
        setIsPlaying(true);
      }, 60);
    }
  };

  const handlePrev = () => {
    if (tab === "murottal") handleStepSurah(-1);
    else handleStepSong(-1);
  };

  const handleNext = () => {
    if (tab === "murottal") handleStepSurah(1);
    else handleStepSong(1);
  };

  const handleEnded = () => {
    if (!repeatOne) handleNext();
  };

  return (
    <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-4 sm:p-5">
      {quranUrl && (
        <audio
          ref={quranRef}
          src={quranUrl}
          loop={repeatOne}
          onPlay={() => setIsPlaying(true)}
          onPause={() => {
            if (!songRef.current || songRef.current.paused) {
              setIsPlaying(false);
            }
          }}
          onEnded={handleEnded}
        />
      )}
      <audio
        ref={songRef}
        src={selectedSongUrl}
        loop={repeatOne}
        onPlay={() => setIsPlaying(true)}
        onPause={() => {
          if (!quranRef.current || quranRef.current.paused) {
            setIsPlaying(false);
          }
        }}
        onEnded={handleEnded}
      />

      <h3 className="text-sm font-extrabold text-[#14213D] mb-3">
        Teman fokus
      </h3>

      {/* Tab Murottal | Lagu saya */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F6F9] p-1 mb-3.5">
        <button
          type="button"
          onClick={() => setTab("murottal")}
          className={`rounded-lg py-1.5 text-xs font-extrabold transition cursor-pointer ${
            tab === "murottal"
              ? "bg-[#FCA311] text-[#14213D]"
              : "text-[#5A657A] hover:text-[#14213D]"
          }`}
        >
          Murottal
        </button>
        <button
          type="button"
          onClick={() => setTab("songs")}
          className={`rounded-lg py-1.5 text-xs font-extrabold transition cursor-pointer ${
            tab === "songs"
              ? "bg-[#FCA311] text-[#14213D]"
              : "text-[#5A657A] hover:text-[#14213D]"
          }`}
        >
          Lagu saya
        </button>
      </div>

      {/* Pilihan Surah / Lagu */}
      <div className="min-w-0 mb-3">
        {tab === "murottal" ? (
          <>
            <select
              value={selectedSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                if (isPlaying && tab === "murottal") {
                  void loadAndPlaySurah(num);
                } else {
                  setSelectedSurah(num);
                  setQuranUrl(null);
                }
              }}
              className="w-full bg-transparent text-sm font-extrabold text-[#14213D] outline-none cursor-pointer truncate"
              aria-label="Pilih surah"
            >
              {surahList.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. Surah {s.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] font-medium text-[#5A657A] truncate mt-0.5">
              {error
                ? error
                : `Audio dari Quran.com · ${currentSurah.ayahs} ayat`}
            </p>
          </>
        ) : (
          <>
            <select
              value={selectedSongUrl}
              onChange={(e) => {
                const url = e.target.value;
                setSelectedSongUrl(url);
                if (isPlaying && tab === "songs") {
                  stopAll();
                  setTimeout(() => {
                    void songRef.current?.play().catch(() => setIsPlaying(false));
                    setIsPlaying(true);
                  }, 60);
                }
              }}
              className="w-full bg-transparent text-sm font-extrabold text-[#14213D] outline-none cursor-pointer truncate"
              aria-label="Pilih lagu"
            >
              {allSongs.map((s) => (
                <option key={s.id} value={s.url}>
                  {s.title}
                </option>
              ))}
            </select>
            <p className="text-[11px] font-medium text-[#5A657A] truncate mt-0.5">
              {currentSong?.artist || "Lagu pilihan"}
            </p>
          </>
        )}
      </div>

      {/* Kontrol Media Ringkas: Repeat · Prev · Play/Pause · Next */}
      <div className="flex items-center justify-between rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] px-3 py-2">
        <button
          type="button"
          onClick={() => setRepeatOne((v) => !v)}
          title={
            repeatOne
              ? "Mode ulangi 1 track aktif"
              : "Mode lanjut otomatis aktif"
          }
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
            repeatOne
              ? "bg-[#FFF2D6] text-[#E08E05]"
              : "text-[#5A657A] hover:text-[#14213D] hover:bg-[#E9ECEF]"
          }`}
          aria-label="Ulangi"
        >
          <Repeat className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            title="Sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14213D] hover:bg-[#E9ECEF] transition cursor-pointer"
            aria-label="Sebelumnya"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleTogglePlay()}
            title={isPlaying ? "Jeda" : "Putar"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#14213D] text-[#FFFFFF] hover:bg-[#000000] active:scale-95 transition cursor-pointer disabled:opacity-60"
            aria-label={isPlaying ? "Jeda" : "Putar"}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            title="Selanjutnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14213D] hover:bg-[#E9ECEF] transition cursor-pointer"
            aria-label="Selanjutnya"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <span className="text-[10px] font-bold text-[#5A657A] w-8 text-right">
          {repeatOne ? "1×" : "All"}
        </span>
      </div>

      <button
        type="button"
        onClick={onManageSongs}
        className="mt-3 w-full rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] py-2 text-xs font-bold text-[#14213D] hover:bg-[#F4F6F9] transition cursor-pointer"
      >
        Kelola lagu saya
      </button>
    </div>
  );
}
