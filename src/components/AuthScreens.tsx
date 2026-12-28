"use client";

import React, { useState } from "react";
import { Mascot } from "./Mascot";
import { isSupabaseConfigured, createClient } from "@/lib/supabase/client";
import { Sparkles, ArrowLeft, Loader2 } from "lucide-react";

interface AuthScreensProps {
  onDemoLogin: (name?: string, email?: string) => void;
  onAuthenticated: () => void;
}

export function AuthScreens({
  onDemoLogin,
  onAuthenticated,
}: AuthScreensProps) {
  const [view, setView] = useState<"welcome" | "signup" | "login">("welcome");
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

  const handleEmailSubmit = async (e: React.FormEvent) => {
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

      if (view === "signup") {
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
          setView("login");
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
        err instanceof Error ? err.message : "Terjadi kendala saat autentikasi."
      );
    } finally {
      setLoading(false);
    }
  };

  if (view === "welcome") {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[#F5F6F8]">
        <div className="w-full max-w-[820px] grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-center">
          {/* Kartu Kiri: Welcome Card (persis layout referensi kiri) */}
          <div className="relative overflow-hidden rounded-[36px] bg-[#FFFFFF] shadow-2xl flex flex-col justify-between min-h-[600px]">
            {/* 3 Bentuk lingkaran organik di bagian atas */}
            <div className="relative h-36 w-full shrink-0">
              <div className="absolute -top-14 -left-12 h-44 w-44 rounded-full bg-[#FCA311]" />
              <div className="absolute top-6 left-[54%] h-14 w-14 rounded-full bg-[#000000]" />
              <div className="absolute -top-2 -right-12 h-32 w-32 rounded-full bg-[#14213D]" />
            </div>

            {/* Konten utama */}
            <div className="px-8 sm:px-9 z-10 -mt-2">
              <h1 className="text-[36px] leading-[1.08] font-black tracking-tight text-[#000000]">
                Let&apos;s pop
                <br />
                some tasks<span className="text-[#FCA311]">!</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#4A5568] max-w-[260px]">
                Ucapkan selamat tinggal pada menunda. Selamat datang di{" "}
                <span className="font-extrabold text-[#14213D]">Aturin</span>.
              </p>

              <div className="mt-6 flex flex-col gap-3 max-w-[260px]">
                <button
                  type="button"
                  onClick={() => setView("signup")}
                  className="w-full rounded-2xl bg-[#14213D] px-6 py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-md hover:bg-[#000000] active:scale-[0.98] transition cursor-pointer"
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => setView("login")}
                  className="w-full rounded-2xl border-2 border-[#FCA311] bg-[#FFFFFF] px-6 py-3 text-sm font-extrabold text-[#14213D] hover:bg-[#FFF2D6] active:scale-[0.98] transition cursor-pointer"
                >
                  Log In
                </button>
              </div>
            </div>

            {/* Kepala maskot SVG putih mengintip dari bawah */}
            <div className="relative mt-4 h-44 w-full flex items-end justify-center overflow-hidden">
              {/* Lengkung dasar navy/hitam tipis di belakang kepala */}
              <div className="absolute -bottom-24 w-[125%] h-44 rounded-t-[100%] bg-[#14213D]" />
              <Mascot
                variant="face-only"
                size={270}
                mood="idle"
                className="relative z-10 -mb-6 animate-float"
              />
            </div>
          </div>

          {/* Kartu Kanan: Ready for focus? (persis layout referensi kanan dengan palet Gold) */}
          <div className="relative overflow-hidden rounded-[36px] bg-[#FCA311] shadow-2xl flex flex-col items-center justify-between px-8 py-9 min-h-[600px] md:-translate-y-4">
            {/* Kepala maskot SVG putih di bagian atas */}
            <div className="flex flex-col items-center w-full">
              <div className="relative mb-2">
                <div className="h-5 w-10 rounded-full bg-white/95 rotate-[-14deg]" />
                <div className="h-4 w-6 rounded-full bg-white/95 absolute -top-1 left-5 rotate-[20deg]" />
              </div>
              <Mascot variant="face-only" size={200} mood="idle" />
              <h2 className="mt-4 text-[30px] font-black tracking-tight text-[#000000] text-center">
                Siap untuk fokus?
              </h2>
            </div>

            {/* Form langsung aktif di kartu kanan */}
            <form
              onSubmit={handleEmailSubmit}
              className="w-full space-y-3 mt-5"
            >
              <input
                type="text"
                placeholder="Nama kamu"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
              />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
              />
              <input
                type="password"
                placeholder="Kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
              />

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onDemoLogin(
                      name.trim() || "Teman Fokus",
                      email.trim() || undefined
                    )
                  }
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#14213D] px-4 py-2.5 text-xs font-extrabold text-[#FFFFFF] shadow-sm hover:bg-[#000000] active:scale-[0.98] transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FCA311]" />
                  Mode Demo
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#FFFFFF] px-4 py-2.5 text-xs font-extrabold text-[#14213D] shadow-sm hover:bg-[#E5E5E5] active:scale-[0.98] transition cursor-pointer disabled:opacity-70"
                >
                  <span className="font-black text-sm leading-none">G</span>
                  Google
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#000000] px-6 py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-md hover:bg-[#14213D] active:scale-[0.98] transition cursor-pointer disabled:opacity-70"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Ayo Aturin!
              </button>

              <p className="text-center text-[11px] font-semibold text-[#000000]/70 pt-1">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => setView("login")}
                  className="font-extrabold text-[#000000] underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F5F6F8]">
      <div className="w-full max-w-[410px] rounded-[36px] bg-[#FCA311] shadow-2xl px-8 py-9 relative overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMessage(null);
            setView("welcome");
          }}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#000000]/75 hover:text-[#000000] mb-2 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>

        <div className="flex flex-col items-center">
          <div className="relative mb-1">
            <div className="h-5 w-9 rounded-full bg-white/95 rotate-[-14deg]" />
            <div className="h-4 w-6 rounded-full bg-white/95 absolute -top-1 left-4 rotate-[20deg]" />
          </div>
          <Mascot variant="face-only" size={190} mood="idle" />
          <h1 className="mt-3 text-[28px] font-black tracking-tight text-[#000000]">
            {view === "signup" ? "Siap untuk fokus?" : "Selamat datang lagi!"}
          </h1>
        </div>

        <form onSubmit={handleEmailSubmit} className="mt-6 space-y-3">
          {view === "signup" && (
            <input
              type="text"
              placeholder="Nama kamu"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
            />
          )}
          <input
            type="email"
            required={supabaseReady}
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
          />
          <input
            type="password"
            required={supabaseReady}
            placeholder="Kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl bg-[#E08E05]/45 px-4 py-3.5 text-sm font-semibold text-[#000000] placeholder:text-[#000000]/45 outline-none focus:ring-2 focus:ring-[#14213D]/35"
          />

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

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() =>
                onDemoLogin(
                  name.trim() || "Teman Fokus",
                  email.trim() || undefined
                )
              }
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#14213D] px-4 py-2.5 text-xs font-extrabold text-[#FFFFFF] shadow-sm hover:bg-[#000000] transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FCA311]" />
              Mode Demo
            </button>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#FFFFFF] px-4 py-2.5 text-xs font-extrabold text-[#14213D] shadow-sm hover:bg-[#E5E5E5] transition cursor-pointer disabled:opacity-70"
            >
              <span className="font-black text-sm leading-none">G</span>
              Google
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#000000] px-6 py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-md hover:bg-[#14213D] active:scale-[0.98] transition cursor-pointer disabled:opacity-70"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {view === "signup" ? "Ayo Aturin!" : "Masuk Sekarang"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs font-semibold text-[#000000]/75">
          {view === "signup" ? (
            <>
              Sudah punya akun?{" "}
              <button
                type="button"
                onClick={() => setView("login")}
                className="font-extrabold text-[#000000] underline cursor-pointer"
              >
                Masuk
              </button>
            </>
          ) : (
            <>
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => setView("signup")}
                className="font-extrabold text-[#000000] underline cursor-pointer"
              >
                Daftar
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
