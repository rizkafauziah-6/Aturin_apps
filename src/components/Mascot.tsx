"use client";

import React, { useId } from "react";

export type MascotMood = "idle" | "focus" | "happy" | "prayer" | "peek";

interface MascotProps {
  mood?: MascotMood;
  className?: string;
  size?: number;
  variant?: "head" | "face-only";
}

/**
 * Maskot SVG orisinal Aturin — robot pendamping minimalis serba putih
 * dengan gradasi 3D lembut, mata bulat terhubung garis tipis, dan aksen emas.
 */
export function Mascot({
  mood = "idle",
  className = "",
  size = 180,
  variant = "head",
}: MascotProps) {
  const uid = useId().replace(/:/g, "");
  const isFocus = mood === "focus";
  const isHappy = mood === "happy";
  const isPrayer = mood === "prayer";
  const isIdle = mood === "idle";

  const headGradId = `at-head-${uid}`;
  const bodyGradId = `at-body-${uid}`;
  const armGradId = `at-arm-${uid}`;
  const shadowId = `at-shadow-${uid}`;
  const glowId = `at-glow-${uid}`;

  const height =
    variant === "head" ? Math.round(size * 0.78) : Math.round(size * 0.68);
  const viewBox =
    variant === "head" ? "0 0 260 202" : "52 18 156 106";

  return (
    <svg
      width={size}
      height={height}
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Maskot Aturin"
    >
      <defs>
        {/* Gradasi 3D lembut untuk kepala putih */}
        <radialGradient
          id={headGradId}
          cx="38%"
          cy="28%"
          r="72%"
          fx="34%"
          fy="22%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F0F2F5" />
          <stop offset="100%" stopColor="#C8CED8" />
        </radialGradient>

        {/* Gradasi 3D lembut untuk bahu / tubuh */}
        <radialGradient
          id={bodyGradId}
          cx="45%"
          cy="25%"
          r="80%"
          fx="40%"
          fy="18%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#EAECEF" />
          <stop offset="100%" stopColor="#BCC3CF" />
        </radialGradient>

        {/* Gradasi lengan melambai */}
        <linearGradient
          id={armGradId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#E5E5E5" />
          <stop offset="100%" stopColor="#B8C0CC" />
        </linearGradient>

        {/* Bayangan lembut di leher */}
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="6"
            floodColor="#000000"
            floodOpacity="0.22"
          />
        </filter>

        {/* Pendar emas lembut */}
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FCA311" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FCA311" stopOpacity="0" />
        </radialGradient>
      </defs>

      {variant === "head" && (
        <g>
          {/* Bahu / tubuh bulat lembut */}
          <path
            d="M36 202C36 142 78 108 136 108C194 108 236 142 236 202H36Z"
            fill={`url(#${bodyGradId})`}
          />
          <ellipse
            cx="132"
            cy="118"
            rx="48"
            ry="12"
            fill="#14213D"
            opacity="0.16"
          />
          {/* Lencana bulat dada */}
          <circle
            cx="192"
            cy="152"
            r="11"
            stroke="#C7CDD6"
            strokeWidth="2"
            fill="#F5F5F5"
          />
          <circle
            cx="192"
            cy="152"
            r="5"
            fill={isFocus ? "#FCA311" : isPrayer ? "#14213D" : "#E5E5E5"}
          />
        </g>
      )}

      {/* Kepala oval / pill lembut */}
      <g
        transform={isIdle || isHappy ? "rotate(-6 130 71)" : undefined}
        filter={`url(#${shadowId})`}
      >
        <rect
          x="64"
          y="26"
          width="132"
          height="90"
          rx="45"
          fill={`url(#${headGradId})`}
        />
        {/* Kilau cahaya atas kepala */}
        <ellipse
          cx="106"
          cy="44"
          rx="28"
          ry="10"
          fill="#FFFFFF"
          opacity="0.88"
          transform="rotate(-8 106 44)"
        />

        {/* Pipi emas lembut saat happy / prayer */}
        {(isHappy || isPrayer) && (
          <>
            <ellipse
              cx="88"
              cy="84"
              rx="10"
              ry="5.5"
              fill="#FCA311"
              opacity={isPrayer ? "0.28" : "0.42"}
            />
            <ellipse
              cx="172"
              cy="84"
              rx="10"
              ry="5.5"
              fill="#FCA311"
              opacity={isPrayer ? "0.28" : "0.42"}
            />
          </>
        )}

        {/* Mata ikonik: dua titik bulat terhubung garis tipis */}
        <g className={isPrayer ? "" : "mascot-blink"}>
          {isPrayer ? (
            <>
              <path
                d="M90 72C96 80 108 80 114 72"
                stroke="#000000"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <line
                x1="114"
                y1="72"
                x2="146"
                y2="72"
                stroke="#000000"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M146 72C152 80 164 80 170 72"
                stroke="#000000"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </>
          ) : isHappy ? (
            <>
              <path
                d="M91 74C96 63 108 63 113 74"
                stroke="#000000"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <line
                x1="111"
                y1="71"
                x2="149"
                y2="71"
                stroke="#000000"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M147 74C152 63 164 63 169 74"
                stroke="#000000"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <line
                x1="100"
                y1="71"
                x2="160"
                y2="71"
                stroke="#000000"
                strokeWidth={isFocus ? "4" : "3.2"}
                strokeLinecap="round"
              />
              <circle
                cx="100"
                cy="71"
                r={isFocus ? "10.5" : "10"}
                fill="#000000"
              />
              <circle
                cx="160"
                cy="71"
                r={isFocus ? "10.5" : "10"}
                fill="#000000"
              />
              <circle cx="96.5" cy="67.5" r="2.2" fill="#FFFFFF" opacity="0.65" />
              <circle cx="156.5" cy="67.5" r="2.2" fill="#FFFFFF" opacity="0.65" />
              {isFocus && (
                <>
                  <path
                    d="M89 55L110 60"
                    stroke="#14213D"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                  <path
                    d="M171 55L150 60"
                    stroke="#14213D"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                </>
              )}
            </>
          )}
        </g>

        {/* Pendar emas lembut saat focus */}
        {isFocus && (
          <circle cx="186" cy="40" r="10" fill={`url(#${glowId})`} />
        )}
      </g>

      {/* Tangan bulat lembut sedang melambai */}
      {variant === "head" && (
        <g filter={`url(#${shadowId})`}>
          <path
            d="M42 202C32 174 38 136 58 124C74 114 96 124 102 146C108 168 100 190 92 202H42Z"
            fill={`url(#${armGradId})`}
          />
          <rect
            x="40"
            y="102"
            width="13"
            height="32"
            rx="6.5"
            transform="rotate(-24 40 102)"
            fill={`url(#${armGradId})`}
          />
          <rect
            x="56"
            y="95"
            width="13"
            height="34"
            rx="6.5"
            transform="rotate(-12 56 95)"
            fill={`url(#${armGradId})`}
          />
          <rect
            x="72"
            y="94"
            width="13"
            height="34"
            rx="6.5"
            transform="rotate(-2 72 94)"
            fill={`url(#${armGradId})`}
          />
          <rect
            x="84"
            y="112"
            width="15"
            height="28"
            rx="7.5"
            transform="rotate(20 84 112)"
            fill={`url(#${armGradId})`}
          />
          <ellipse
            cx="75"
            cy="132"
            rx="16"
            ry="12"
            fill="#E5E5E5"
            opacity="0.55"
          />
        </g>
      )}
    </svg>
  );
}
