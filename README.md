# Aturin

Aplikasi pengingat **to-do list** selaras **waktu salat**, dilengkapi **Pomodoro sadar waktu salat**, pola geometris Islami yang mekar per sesi, dan integrasi **Google Calendar Events**.

Dibangun dengan **Next.js (App Router)**, **Tailwind CSS**, **Supabase**, dan siap dideploy ke **Vercel**.

## Fitur Utama

- **Garis Waktu Harian Berbasis Waktu Salat** (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) dengan jadwal otomatis dari **Aladhan API** (metode Kemenag RI, default Bandung — bisa diubah di Pengaturan).
- **Jadwal Bahasa Bebas & Anchor Salat**: Ketik `"Belajar struktur data ba'da Isya 2 sesi fokus"` dan aplikasi otomatis menghitung jam mulai, durasi, serta mode energi.
- **Pomodoro Sadar Waktu Salat**: Timer menempel pada tugas (`25/5`, istirahat panjang setelah 4 sesi, `50/10`, atau `custom`), pengingat lembut sebelum waktu salat tiba, serta **Parkiran Pikiran**.
- **Pola Geometris Islami**: Setiap sesi Pomodoro yang selesai menumbuhkan satu kelopak bintang 8 sudut (Rub el Hizb).
- **Warna Latar Mengikuti Waktu**: Tema otomatis berubah untuk `Subuh`, `Siang`, `Maghrib`, dan `Malam`.
- **Tanpa Rasa Bersalah**: Tugas yang terlewat tidak ditandai merah; tersedia aksi cepat *Jadwal ulang*, *Pecah*, dan *Lepas*.
- **Sinkronisasi Google Calendar Events**: Menyimpan tugas berjam sebagai **1 blok fokus per tugas** (bukan Google Tasks) lengkap dengan reminder.
- **Muhasabah Mingguan**: Grafik 7 hari dan perbandingan estimasi vs sesi fokus aktual.
- **Mode Demo Instan**: Langsung bisa dicoba tanpa setup env; data tersimpan lokal di browser (`localStorage`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Konfigurasi Supabase & Google Calendar

1. Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Jalankan SQL schema di [supabase/schema.sql](supabase/schema.sql) melalui **Supabase Dashboard → SQL Editor**.
3. Di **Google Cloud Console**, aktifkan **Google Calendar API** dan buat OAuth 2.0 Client ID.
4. Di **Supabase Dashboard → Authentication → Providers → Google**, masukkan Client ID & Secret Google serta aktifkan scope `https://www.googleapis.com/auth/calendar.events`.
5. Tambahkan redirect URL: `https://<domain-kamu>/auth/callback` (dan `http://localhost:3000/auth/callback` untuk lokal).

## Deploy ke Vercel

1. Push repositori ini ke GitHub.
2. Import di Vercel, masukkan environment variables dari `.env.example`, lalu klik **Deploy**.
