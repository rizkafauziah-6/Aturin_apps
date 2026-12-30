"use client";

import React from "react";

export type MascotMood = "idle" | "focus" | "happy" | "prayer" | "peek";

interface MascotProps {
  mood?: MascotMood;
  className?: string;
  size?: number;
  variant?: "head" | "face-only" | "peek-smile" | "peek-wink";
  /** Gunakan "white" saat diletakkan di atas latar emas (#FCA311) */
  earTone?: "gold" | "white";
}

/**
 * Maskot resmi Aturin: Arin (jam weker ceria)
 * Mendukung pose normal dan pose mengintip (peek-smile & peek-wink) dengan tangan mungil.
 */
export function Mascot({
  mood = "idle",
  className = "",
  size = 120,
  variant = "head",
  earTone = "gold",
}: MascotProps) {
  if (variant === "peek-smile" || variant === "peek-wink") {
    const isWink = variant === "peek-wink";
    return (
      <svg
        width={size}
        height={Math.round(size * 0.72)}
        viewBox="0 0 220 158"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Arin mengintip"
      >
        {/* Garis ceria kecil di samping */}
        <path
          d={isWink ? "M34 52L18 42M30 70L14 68" : "M24 64L10 54M30 82L15 80"}
          stroke="#14213D"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d={
            isWink
              ? "M186 52L202 42M190 70L206 68"
              : "M196 64L210 54M190 82L205 80"
          }
          stroke="#FCA311"
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Telinga/lonceng kiri & kanan (garis navy tipis lembut) */}
        <circle
          cx="66"
          cy="48"
          r="20"
          fill="#FFFFFF"
          stroke="#14213D"
          strokeWidth="3.5"
        />
        <circle
          cx="154"
          cy="48"
          r="20"
          fill="#FFFFFF"
          stroke="#14213D"
          strokeWidth="3.5"
        />

        {/* Kepala bulat besar Arin */}
        <circle
          cx="110"
          cy="104"
          r="62"
          fill="#FFFFFF"
          stroke="#14213D"
          strokeWidth="7.5"
        />

        {/* Jarum jam emas di dahi */}
        <path
          d="M110 58V74H122"
          stroke="#FCA311"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Pipi merona */}
        <circle cx="72" cy="116" r="9.5" fill="#FF9C8A" />
        <circle cx="148" cy="116" r="9.5" fill="#FF9C8A" />

        {/* Mata & mulut */}
        {isWink ? (
          <g>
            {/* Mata kiri melengkung senang */}
            <path
              d="M74 103C80 90 92 90 98 103"
              stroke="#14213D"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Mata kanan mengedip > */}
            <path
              d="M142 92L126 100L142 108"
              stroke="#14213D"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Mulut tertawa terbuka */}
            <path
              d="M96 113C99 130 121 130 124 113H96Z"
              fill="#14213D"
            />
            <path
              d="M101 124C106 121 114 121 119 124C116 128 104 128 101 124Z"
              fill="#FF7D6B"
            />
          </g>
        ) : (
          <g>
            {/* Dua mata senyum ^^ */}
            <path
              d="M74 106C80 93 92 93 98 106"
              stroke="#14213D"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M122 106C128 93 140 93 146 106"
              stroke="#14213D"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Senyum hangat */}
            <path
              d="M95 117C102 128 118 128 125 117"
              stroke="#14213D"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Tangan mungil bertumpu di tepi bawah */}
        <ellipse
          cx="52"
          cy="142"
          rx="18"
          ry="13"
          transform="rotate(-14 52 142)"
          fill="#14213D"
        />
        <ellipse
          cx="168"
          cy="142"
          rx="18"
          ry="13"
          transform="rotate(14 168 142)"
          fill="#14213D"
        />
      </svg>
    );
  }

  const isFocus = mood === "focus";
  const isPrayer = mood === "prayer";
  const bellFill = earTone === "white" ? "#FFFFFF" : "#FCA311";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Arin - Maskot Aturin"
    >
      <circle cx="29" cy="27" r="14" fill={bellFill} />
      <circle cx="91" cy="27" r="14" fill={bellFill} />
      <path
        d="M34 94L25 107"
        stroke="#14213D"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M86 94L95 107"
        stroke="#14213D"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle
        cx="60"
        cy="62"
        r="39"
        fill="#FFFFFF"
        stroke="#14213D"
        strokeWidth="6.5"
      />
      <path
        d="M60 32V42H69"
        stroke="#FCA311"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="38" cy="70" r="5" fill="#FF927B" />
      <circle cx="82" cy="70" r="5" fill="#FF927B" />
      {isFocus ? (
        <g>
          <path
            d="M41 59L51 62"
            stroke="#14213D"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M79 59L69 62"
            stroke="#14213D"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <circle cx="46" cy="65" r="2.6" fill="#14213D" />
          <circle cx="74" cy="65" r="2.6" fill="#14213D" />
          <path
            d="M52 76C56 79 64 79 68 76"
            stroke="#14213D"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>
      ) : isPrayer ? (
        <g>
          <path
            d="M39 63C43 68 50 68 54 63"
            stroke="#14213D"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M66 63C70 68 77 68 81 63"
            stroke="#14213D"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M53 75C57 79 63 79 67 75"
            stroke="#14213D"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          <path
            d="M39 64C42 56 50 56 54 64"
            stroke="#14213D"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M66 64C70 56 78 56 81 64"
            stroke="#14213D"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M49 74C54 82 66 82 71 74"
            stroke="#14213D"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
