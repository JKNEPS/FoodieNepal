import React from "react";
import { PassportStamp, CustomerCollectedStamp } from "../types";

interface PassportStampSvgProps {
  stamp: PassportStamp;
  collected?: CustomerCollectedStamp;
  count?: number;
  size?: "sm" | "md" | "lg";
  tiltDeg?: number;
}

export default function PassportStampSvg({
  stamp,
  collected,
  count = 0,
  size = "md",
  tiltDeg,
}: PassportStampSvgProps) {
  const isCollected = Boolean(collected);
  const ink = isCollected ? stamp.inkColor || "#8B1A1A" : "#9CA3AF";
  const defaultTilt =
    tiltDeg !== undefined
      ? tiltDeg
      : stamp.stampStyle === "rectangular"
      ? -6
      : stamp.stampStyle === "diamond"
      ? 5
      : -4;

  const sizeClass =
    size === "lg" ? "w-44 h-44" : size === "sm" ? "w-24 h-24" : "w-32 h-32";

  const dateText = collected?.collectedAt
    ? new Date(collected.collectedAt).toISOString().slice(0, 10)
    : "PENDING";

  const shortTitle = stamp.stampTitle.toUpperCase().slice(0, 22);
  const categoryEmblem =
    stamp.categoryKey === "D"
      ? "🥟"
      : stamp.categoryKey === "B"
      ? "🏮"
      : stamp.categoryKey === "C"
      ? "🍲"
      : stamp.categoryKey === "A"
      ? "🏔️"
      : stamp.categoryKey === "E"
      ? "🔥"
      : stamp.categoryKey === "F"
      ? "🍯"
      : "✨";

  if (stamp.stampStyle === "rectangular") {
    return (
      <div
        className={`relative select-none flex items-center justify-center ${sizeClass} transition-transform duration-300`}
        style={{ transform: `rotate(${defaultTilt}deg)` }}
      >
        <svg viewBox="0 0 180 120" className="w-full h-full drop-shadow-xs">
          <rect
            x="6"
            y="8"
            width="168"
            height="104"
            rx="10"
            fill={isCollected ? `${ink}10` : "transparent"}
            stroke={ink}
            strokeWidth={isCollected ? "3" : "2"}
            strokeDasharray={isCollected ? "none" : "5 4"}
          />
          <rect
            x="13"
            y="15"
            width="154"
            height="90"
            rx="6"
            fill="none"
            stroke={ink}
            strokeWidth="1.2"
            strokeDasharray={isCollected ? "none" : "3 3"}
          />
          <text
            x="90"
            y="31"
            textAnchor="middle"
            fill={ink}
            fontSize="7.5"
            fontWeight="800"
            fontFamily="monospace"
            letterSpacing="1.6"
          >
            FOODIE NEPAL PASSPORT
          </text>
          <text
            x="90"
            y="53"
            textAnchor="middle"
            fill={ink}
            fontSize="11.5"
            fontWeight="900"
            fontFamily="serif"
          >
            {shortTitle}
          </text>
          <text
            x="90"
            y="71"
            textAnchor="middle"
            fill={ink}
            fontSize="9"
            fontWeight="700"
            fontFamily="monospace"
          >
            {dateText}
          </text>
          <text
            x="90"
            y="91"
            textAnchor="middle"
            fill={ink}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            {isCollected ? `ADMITTED • ${categoryEmblem}` : "UNCOLLECTED"}
          </text>
        </svg>
        {isCollected && count > 1 && (
          <span className="absolute -top-1.5 -right-1.5 bg-[#D4AF37] text-[#3B0A0A] border-2 border-[#FFF8F0] text-[10px] font-black font-mono px-2 py-0.5 rounded-full shadow-md tabular-nums">
            ×{count}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative select-none flex items-center justify-center ${sizeClass} transition-transform duration-300`}
      style={{ transform: `rotate(${defaultTilt}deg)` }}
    >
      <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-xs">
        <defs>
          <path
            id={`topArc-${stamp.id}-${size}`}
            d="M 24,80 A 56,56 0 1,1 136,80"
          />
          <path
            id={`botArc-${stamp.id}-${size}`}
            d="M 136,82 A 56,56 0 1,1 24,82"
          />
        </defs>
        <circle
          cx="80"
          cy="80"
          r="72"
          fill={isCollected ? `${ink}0E` : "transparent"}
          stroke={ink}
          strokeWidth={isCollected ? "3" : "2"}
          strokeDasharray={isCollected ? "none" : "5 4"}
        />
        <circle
          cx="80"
          cy="80"
          r="50"
          fill="none"
          stroke={ink}
          strokeWidth="1.2"
          strokeDasharray={isCollected ? "none" : "3 3"}
        />
        <text
          fill={ink}
          fontSize="7.4"
          fontWeight="800"
          fontFamily="monospace"
          letterSpacing="1.8"
        >
          <textPath
            href={`#topArc-${stamp.id}-${size}`}
            startOffset="50%"
            textAnchor="middle"
          >
            FOODIE NEPAL IMMIGRATION
          </textPath>
        </text>
        <text
          fill={ink}
          fontSize="7.4"
          fontWeight="800"
          fontFamily="monospace"
          letterSpacing="1.8"
        >
          <textPath
            href={`#botArc-${stamp.id}-${size}`}
            startOffset="50%"
            textAnchor="middle"
          >
            {isCollected ? "★ CULINARY ADMITTED ★" : "○ DISCOVER TO STAMP ○"}
          </textPath>
        </text>

        {/* Center dish stamp typography */}
        <text x="80" y="61" textAnchor="middle" fontSize="18">
          {categoryEmblem}
        </text>
        <text
          x="80"
          y="81"
          textAnchor="middle"
          fill={ink}
          fontSize="10"
          fontWeight="900"
          fontFamily="serif"
        >
          {shortTitle.length > 16 ? shortTitle.slice(0, 16) : shortTitle}
        </text>
        {shortTitle.length > 16 && (
          <text
            x="80"
            y="92"
            textAnchor="middle"
            fill={ink}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="serif"
          >
            {shortTitle.slice(16)}
          </text>
        )}
        <text
          x="80"
          y="108"
          textAnchor="middle"
          fill={ink}
          fontSize="8.2"
          fontWeight="700"
          fontFamily="monospace"
        >
          {dateText}
        </text>
      </svg>

      {isCollected && count > 1 && (
        <span className="absolute top-0 right-0 bg-[#D4AF37] text-[#3B0A0A] border-2 border-[#FFF8F0] text-[10px] font-black font-mono px-2 py-0.5 rounded-full shadow-md tabular-nums">
          ×{count}
        </span>
      )}
    </div>
  );
}
