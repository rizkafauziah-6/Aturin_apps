import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Aturin",
  description:
    "Kebijakan privasi dan penggunaan data Google untuk aplikasi Aturin.",
};

export default function PrivacyPolicyPage() {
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
          Kebijakan Privasi (Privacy Policy)
        </h1>
        <p className="mt-1 text-xs font-medium text-[#5A657A]">
          Terakhir diperbarui: 30 Desember 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#374151]">
          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              1. Tentang Aturin
            </h2>
            <p>
              <strong>Aturin</strong> adalah aplikasi pengelola tugas harian
              dan fokus yang selaras dengan waktu salat serta mendukung
              sinkronisasi opsional ke Google Calendar milik pengguna.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              2. Data yang Kami Akses
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Informasi profil dasar</strong> (nama, email, dan foto
                profil jika ada) dari Google Sign-In / Supabase Auth untuk
                mengidentifikasi akun dan menampilkan sapaan.
              </li>
              <li>
                <strong>Izin Google Calendar</strong> (
                <code>https://www.googleapis.com/auth/calendar.events</code>)
                yang hanya digunakan saat kamu menekan tombol sinkronisasi untuk
                membuat atau memperbarui event blok fokus pada kalender milikmu
                sendiri.
              </li>
              <li>
                <strong>Lokasi GPS (opsional)</strong> hanya saat kamu menekan
                tombol <em>Lokasiku</em> guna menghitung jadwal salat yang
                akurat sesuai posisimu.
              </li>
              <li>
                <strong>Data tugas, sesi fokus, jurnal, dan refleksi</strong>{" "}
                yang kamu tulis sendiri di dalam aplikasi.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              3. Penggunaan Data Google (Limited Use)
            </h2>
            <p>
              Penggunaan dan pemindahan informasi yang diterima dari Google API
              oleh Aturin sepenuhnya mematuhi{" "}
              <strong>Google API Services User Data Policy</strong>, termasuk
              persyaratan <em>Limited Use</em>. Kami{" "}
              <strong>tidak pernah</strong> menjual, menyewakan, atau
              membagikan data Google Calendar maupun informasi pribadimu kepada
              pihak ketiga atau pengiklan.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              4. Penyimpanan &amp; Keamanan
            </h2>
            <p>
              Data akun yang tersinkron ke cloud disimpan menggunakan{" "}
              <strong>Supabase (PostgreSQL)</strong> dengan aturan{" "}
              <em>Row Level Security (RLS)</em> sehingga setiap pengguna hanya
              dapat mengakses datanya sendiri. Dalam Mode Demo, data disimpan
              secara lokal di browser perangkatmu.
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-[#14213D] mb-1.5">
              5. Mencabut Akses &amp; Menghapus Data
            </h2>
            <p>
              Kamu dapat mencabut izin Google Calendar kapan saja melalui halaman{" "}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#14213D] underline"
              >
                myaccount.google.com/permissions
              </a>
              . Untuk permintaan penghapusan data akun, silakan hubungi pengembang
              melalui email:{" "}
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
