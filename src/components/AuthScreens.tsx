"use client";

import React, { useState } from "react";
import { Mascot } from "./Mascot";
import { isSupabaseConfigured, createClient } from "@/lib/supabase/client";
import { User, Mail, Lock, Loader2 } from "lucide-react";

interface AuthScreensProps {
  onDemoLogin: (name?: string, email?: string) => void;
  onAuthenticated: () => void;
}

/**
 * Halaman awal terpadu (1 card split simetris):
 * - Kiri: Putih + pola 3 lingkaran (Gold, Black, Navy) + lengkung Navy + Arin besar mengintip
 * - Kanan: Full Gold (#FCA311) + Arin besar mengedip + form lengkap dengan icon di dalam input
 */
export function AuthScreens({
  onDemoLogin,
  onAuthenticated,
}: AuthScreensProps) {
  const [mobileStep, setMobileStep] = useState<"welcome" | "form">("welcome");
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const handleGoogleLogin = async () => {
    setError(null);
    setMessage(null);
    if (!supabaseReady) {
      onDemoLogin(
        name.trim() || "Teman Fokus",
        email.trim() || "demo@aturin.app"
      );
      return;
    }

    try {
      setLoading(true);
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          scopes: "https://www.googleapis.com/auth/calendar.events",
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal terhubung ke Google."
      );
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      onDemoLogin(
        name.trim() || "Teman Fokus",
        email.trim() || "demo@aturin.app"
      );
      return;
    }

    try {
      setLoading(true);
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name || email.split("@")[0] },
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onAuthenticated();
        } else {
          setMessage(
            "Akun berhasil dibuat! Cek email kamu untuk konfirmasi, lalu masuk."
          );
          setMode("login");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        onAuthenticated();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kendala saat masuk."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[#F4F6F9]">
      {/* Satu card split simetris & bersih */}
      <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-2 items-stretch overflow-hidden rounded-[28px] border border-[#E5E7EB] shadow-xl bg-[#FFFFFF]">
        {/* SISI KIRI: Welcome + Arin besar mengintip di bawah */}
        <div
          className={`relative flex-col justify-between overflow-hidden bg-[#FFFFFF] min-h-[560px] md:min-h-[650px] ${
            mobileStep === "welcome" ? "flex" : "hidden md:flex"
          }`}
        >
          {/* Pola 3 lingkaran organik persis referensi lama */}
          <div className="relative h-36 w-full shrink-0">
            <div className="pointer-events-none absolute -top-14 -left-12 h-44 w-44 rounded-full bg-[#FCA311]" />
            <div className="pointer-events-none absolute top-7 left-[52%] h-14 w-14 rounded-full bg-[#000000]" />
            <div className="pointer-events-none absolute -top-2 -right-12 h-32 w-32 rounded-full bg-[#14213D]" />
          </div>

          {/* Copywriting & tombol utama */}
          <div className="relative z-10 px-8 sm:px-10 -mt-2">
            <h1 className="text-[40px] leading-[1.08] font-black tracking-tight text-[#000000]">
              Ready to
              <br />
              focus<span className="text-[#FCA311]">?</span>
            </h1>
            <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-[#4A5568] max-w-[300px]">
              Biarkan{" "}
              <span className="font-extrabold text-[#14213D]">Arin</span> bantu
              atur kegiatanmu agar shalatmu tepat waktu.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#5A657A] max-w-[300px]">
              Aturin adalah aplikasi to-do list harian dengan timer fokus,
              jurnal, jadwal salat, dan sinkronisasi Google Calendar.
            </p>

            <div className="mt-7 flex flex-col gap-3 max-w-[280px]">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setMobileStep("form");
                  setError(null);
                  setMessage(null);
                }}
                className="w-full rounded-2xl bg-[#14213D] px-6 py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-sm hover:bg-[#000000] active:scale-[0.99] transition cursor-pointer"
              >
                Daftar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMobileStep("form");
                  setError(null);
                  setMessage(null);
                }}
                className="w-full rounded-2xl border-2 border-[#FCA311] bg-[#FFFFFF] px-6 py-3 text-sm font-extrabold text-[#14213D] hover:bg-[#FFF2D6] active:scale-[0.99] transition cursor-pointer"
              >
                Masuk
              </button>
            </div>
          </div>

          {/* Arin besar mengintip di atas lengkung Navy */}
          <div className="relative mt-4 h-52 w-full flex items-end justify-center overflow-hidden">
            <div className="pointer-events-none absolute -bottom-24 w-[130%] h-44 rounded-t-[100%] bg-[#14213D] z-0" />
            <Mascot
              variant="peek-smile"
              size={295}
              className="relative z-10 -mb-2 animate-float"
            />
          </div>
        </div>

        {/* SISI KANAN: Latar Penuh Gold (#FCA311) + Arin Besar Mengedip + Form dengan Icon */}
        <div
          className={`relative flex-col justify-between overflow-hidden bg-[#FCA311] min-h-[580px] md:min-h-[650px] px-7 sm:px-10 py-7 ${
            mobileStep === "form" ? "flex" : "hidden md:flex"
          }`}
        >
          {/* Tombol kembali khusus tampilan HP */}
          <button
            type="button"
            onClick={() => setMobileStep("welcome")}
            className="md:hidden self-start mb-1 rounded-full bg-[#000000]/10 px-3 py-1 text-xs font-extrabold text-[#14213D] cursor-pointer"
          >
            ← Kembali
          </button>

          {/* Arin besar mengedip di atas (jarak rapi, tidak menabrak tab) */}
          <div className="flex flex-col items-center justify-center shrink-0 mb-2">
            <Mascot variant="peek-wink" size={220} />
          </div>

          {/* Form dengan ikon di dalam input */}
          <div className="relative z-10 flex-1 flex flex-col justify-center">
            {/* Tab Daftar | Masuk */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#000000]/12 p-1 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setMessage(null);
                }}
                className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${mode === "signup"
                    ? "bg-[#14213D] text-[#FFFFFF]"
                    : "text-[#14213D]/80 hover:text-[#000000]"
                  }`}
              >
                Daftar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setMessage(null);
                }}
                className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${mode === "login"
                    ? "bg-[#14213D] text-[#FFFFFF]"
                    : "text-[#14213D]/80 hover:text-[#000000]"
                  }`}
              >
                Masuk
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "signup" && (
                <div className="relative">
                  <User className="h-4 w-4 text-[#14213D]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Nama panggilan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl bg-[#FFFFFF]/90 pl-10 pr-3.5 py-3 text-sm font-semibold text-[#14213D] placeholder:text-[#5A657A] outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#14213D]/30"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="h-4 w-4 text-[#14213D]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required={supabaseReady}
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-[#FFFFFF]/90 pl-10 pr-3.5 py-3 text-sm font-semibold text-[#14213D] placeholder:text-[#5A657A] outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#14213D]/30"
                />
              </div>

              <div className="relative">
                <Lock className="h-4 w-4 text-[#14213D]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required={supabaseReady}
                  placeholder="Kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-[#FFFFFF]/90 pl-10 pr-3.5 py-3 text-sm font-semibold text-[#14213D] placeholder:text-[#5A657A] outline-none focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#14213D]/30"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-[#000000] px-3 py-2 text-xs font-semibold text-[#FCA311]">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-xl bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#14213D]">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#000000] px-5 py-3 text-sm font-extrabold text-[#FFFFFF] shadow-sm hover:bg-[#14213D] active:scale-[0.99] transition cursor-pointer disabled:opacity-70"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "signup" ? "Buat akun" : "Masuk"}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onDemoLogin(
                      name.trim() || "Teman Fokus",
                      email.trim() || undefined
                    )
                  }
                  className="rounded-2xl bg-[#14213D] px-4 py-2.5 text-xs font-extrabold text-[#FFFFFF] hover:bg-[#000000] active:scale-[0.99] transition cursor-pointer"
                >
                  Coba mode demo
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="rounded-2xl bg-[#FFFFFF] px-4 py-2.5 text-xs font-extrabold text-[#14213D] hover:bg-[#F4F6F9] active:scale-[0.99] transition cursor-pointer disabled:opacity-70"
                >
                  Google
                </button>
              </div>
              <p className="pt-2 text-center text-[10px] font-semibold text-[#14213D]/80">
                Dengan lanjut, kamu menyetujui{" "}
                <a href="/privacy" className="underline hover:text-[#000000]">
                  Kebijakan Privasi
                </a>{" "}
                &amp;{" "}
                <a href="/terms" className="underline hover:text-[#000000]">
                  Ketentuan
                </a>
                .
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
