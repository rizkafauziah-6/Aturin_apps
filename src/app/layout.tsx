import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aturin — To-Do Selaras Waktu Salat & Google Calendar",
  description:
    "Aplikasi pengingat to-do list yang terhubung ke Google Calendar Events, dilengkapi Pomodoro sadar waktu salat, garis waktu harian, dan pola geometris Islami.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-display min-h-screen antialiased">{children}</body>
    </html>
  );
}
