import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ketentuan Layanan — Aturin",
  description: "Ketentuan layanan penggunaan aplikasi Aturin.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F4F6F9] text-[#14213D] px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-[740px] rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 sm:p-10 shadow-xs">
        <Link
          href="/"
          className="inline-block text-xs font-bold text-[#E08E05] hover:underline mb-4"
        >
          ← Kembali ke Aturin
        </Link>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#14213D]">
          Ketentuan Layanan (Terms of Service)
        </h1>
        <p className="mt-1 text-xs font-medium text-[#5A657A]">
          Terakhir diperbarui: 30 Desember 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#374151]">
          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              1. Penerimaan Ketentuan
            </h2>
            <p>
              Dengan menggunakan aplikasi web <strong>Aturin</strong>, kamu
              menyetujui ketentuan layanan ini. Aturin disediakan gratis sebagai
              alat bantu produktivitas pribadi dan komunitas.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              2. Penggunaan yang Bertanggung Jawab
            </h2>
            <p>
              Kamu bertanggung jawab menjaga kerahasiaan akun serta seluruh
              konten tugas, catatan, dan file audio yang kamu unggah sendiri ke
              perangkatmu.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              3. Integrasi Pihak Ketiga
            </h2>
            <p>
              Aturin terhubung dengan layanan pihak ketiga seperti Supabase,
              Google Calendar API, Aladhan API (jadwal salat), dan Quran.com API
              (murottal). Ketersediaan layanan tersebut mengikuti kebijakan
              masing-masing penyedia.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              4. Perubahan Layanan &amp; Kontak
            </h2>
            <p>
              Fitur dan ketentuan ini dapat diperbarui sewaktu-waktu demi
              meningkatkan kenyamanan pengguna. Pertanyaan dapat dikirim ke{" "}
              <a
                href="mailto:fauziahrizka06@gmail.com"
                className="font-bold text-[#14213D] underline"
              >
                fauziahrizka06@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="mt-8 pt-4 border-t border-[#E5E7EB] text-xs text-[#5A657A]">
          Aturin · Aulia&rsquo;s sign
        </footer>
      </div>
    </main>
  );
}
