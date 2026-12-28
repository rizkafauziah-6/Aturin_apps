"use client";

import React, { useId } from "react";

interface IslamicGeometryBloomProps {
  completedSessions: number;
  goalSessions?: number;
  size?: number;
  className?: string;
}

/**
 * Dial progres fokus bergaya kronograf minimalis — setiap sesi selesai
 * mengisi satu segmen waktu dengan aksen garis diagonal emas yang rapi.
 */
export function IslamicGeometryBloom({
  completedSessions,
  goalSessions = 8,
  size = 128,
  className = "",
}: IslamicGeometryBloomProps) {
  const uid = useId().replace(/:/g, "");
  const total = Math.max(4, goalSessions);
  const filled = Math.min(total, Math.max(0, completedSessions));
  const cx = 80;
  const cy = 80;
  const outerR = 66;
  const innerR = 50;
  const gapDeg = 5;
  const stepDeg = 360 / total;

  const describeArcSegment = (startDeg: number, endDeg: number) => {
    const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
    const x1 = cx + outerR * Math.cos(toRad(startDeg));
    const y1 = cy + outerR * Math.sin(toRad(startDeg));
    const x2 = cx + outerR * Math.cos(toRad(endDeg));
    const y2 = cy + outerR * Math.sin(toRad(endDeg));
    const x3 = cx + innerR * Math.cos(toRad(endDeg));
    const y3 = cy + innerR * Math.sin(toRad(endDeg));
    const x4 = cx + innerR * Math.cos(toRad(startDeg));
    const y4 = cy + innerR * Math.sin(toRad(startDeg));
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;

    return [
      `M ${x1} ${y1}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4}`,
      "Z",
    ].join(" ");
  };

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={`Progres fokus: ${completedSessions} dari ${total} sesi selesai`}
      >
        <defs>
          <pattern
            id={`diag-gold-${uid}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="#FCA311" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="#E08E05"
              strokeWidth="2"
            />
          </pattern>
        </defs>

        {/* Track ticks luar halus */}
        <circle
          cx={cx}
          cy={cy}
          r={73}
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="2 5"
        />

        {/* Segmen progres sesi */}
        {Array.from({ length: total }).map((_, idx) => {
          const start = idx * stepDeg + gapDeg / 2;
          const end = (idx + 1) * stepDeg - gapDeg / 2;
          const active = idx < filled;
          return (
            <path
              key={idx}
              d={describeArcSegment(start, end)}
              fill={
                active
                  ? idx % 2 === 0
                    ? "#FCA311"
                    : `url(#diag-gold-${uid})`
                  : "currentColor"
              }
              fillOpacity={active ? 1 : 0.14}
              className="transition-all duration-500"
            />
          );
        })}

        {/* Garis diagonal halus di dalam lingkaran tengah */}
        <circle
          cx={cx}
          cy={cy}
          r="38"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1="56"
          y1="104"
          x2="104"
          y2="56"
          stroke="#FCA311"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />

        {/* Angka sesi */}
        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          fill="currentColor"
          fontSize="30"
          fontWeight="900"
          fontFamily="var(--font-display)"
        >
          {completedSessions}
        </text>
        <text
          x={cx}
          y={cy + 20}
          textAnchor="middle"
          fill="#FCA311"
          fontSize="9"
          fontWeight="800"
          letterSpacing="1.6"
          fontFamily="var(--font-display)"
        >
          DARI {total} SESI
        </text>
      </svg>
    </div>
  );
}
