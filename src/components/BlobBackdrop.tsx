"use client";

import React from "react";

/**
 * Latar grafis organik berlapis dengan garis kontur tipis (terinspirasi gaya editorial Matrix Life),
 * tetap menggunakan palet Black & Gold Elegance yang berubah sesuai waktu salat.
 */
export function BlobBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Gelombang organik berlapis di sudut kiri atas */}
      <svg
        viewBox="0 0 720 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -top-6 -left-16 w-[440px] sm:w-[640px] h-auto transition-colors duration-700"
      >
        <path
          d="M0 0H590C565 98 498 164 398 194C285 228 248 308 162 372C92 424 38 440 0 446V0Z"
          style={{ fill: "var(--blob-a)" }}
          fillOpacity="0.22"
        />
        <path
          d="M0 0H420C398 76 340 128 242 152C155 174 118 248 56 300C32 320 14 334 0 342V0Z"
          style={{ fill: "var(--blob-c)" }}
          fillOpacity="0.12"
        />
        <path
          d="M-12 292C58 232 108 186 196 168C284 150 326 102 386 38C410 12 438 -4 470 -10"
          style={{ stroke: "var(--blob-c)" }}
          strokeOpacity="0.34"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M28 450C88 386 128 310 218 272C312 232 396 244 476 172C532 122 572 58 594 -8"
          style={{ stroke: "var(--blob-a)" }}
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Gelombang samping tengah kanan agar area timeline juga hidup */}
      <svg
        viewBox="0 0 420 620"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-[20%] -right-12 w-[260px] sm:w-[390px] h-auto transition-colors duration-700"
      >
        <path
          d="M420 0C336 46 286 112 276 202C264 310 186 352 146 436C116 498 122 568 156 620H420V0Z"
          style={{ fill: "var(--blob-a)" }}
          fillOpacity="0.16"
        />
        <path
          d="M420 112C354 148 316 204 304 276C290 362 222 414 196 488C178 538 188 584 218 620H420V112Z"
          style={{ fill: "var(--blob-c)" }}
          fillOpacity="0.08"
        />
        <path
          d="M428 48C338 96 276 170 264 268C252 366 178 408 134 494C108 546 112 592 128 628"
          style={{ stroke: "var(--blob-c)" }}
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Gelombang organik berlapis di sudut kiri bawah */}
      <svg
        viewBox="0 0 640 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-8 -left-14 w-[360px] sm:w-[520px] h-auto transition-colors duration-700"
      >
        <path
          d="M0 420H500C454 338 394 286 306 258C204 226 172 152 102 92C60 56 26 36 0 28V420Z"
          style={{ fill: "var(--blob-b)" }}
          fillOpacity="0.28"
        />
        <path
          d="M0 420H340C302 356 250 316 176 294C104 272 64 218 22 158C12 144 4 134 0 126V420Z"
          style={{ fill: "var(--blob-a)" }}
          fillOpacity="0.18"
        />
        <path
          d="M-8 148C48 206 102 256 184 280C266 304 316 350 356 426"
          style={{ stroke: "var(--blob-c)" }}
          strokeOpacity="0.3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
