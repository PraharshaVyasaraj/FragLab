import React from 'react';
import { BrandkitDefinition, hexToRgba } from '../../lib/studioBrandkits';

interface KitGraphicStageProps {
  kit: BrandkitDefinition;
  accentColor: string;
  width: number;
  height: number;
  intensity: number;
}

/**
 * Unified Chroma Series Vector Architecture:
 * All 4 colorways share one cohesive geometric language (stepped top-right plane,
 * angled primary slash, counter-balanced bottom-left chevron, architectural axis,
 * and twin geometric target rings) while shifting Hue, Saturation, Tone, and rhythm.
 */
export const KitGraphicStage: React.FC<KitGraphicStageProps> = ({
  kit,
  accentColor,
  width,
  height,
  intensity,
}) => {
  const secondary = kit.palette.secondary;
  const tertiary = kit.palette.tertiary;
  const surface = kit.palette.canvasSecondary;
  const ink = kit.palette.ink;
  const opacityScale = Math.max(0.15, Math.min(1, intensity / 100));

  // Shared family geometry parameterized subtly per colorway rhythm
  const topSlope =
    kit.id === 'neo-tokyo'
      ? 0.56
      : kit.id === 'invitational'
      ? 0.62
      : kit.id === 'national-broadcast'
      ? 0.58
      : 0.60;

  const ringCx = width * (kit.id === 'invitational' ? 0.86 : 0.89);
  const ringCy = height * (kit.id === 'arena-crimson' ? 0.22 : 0.19);
  const ringR = Math.min(width, height) * 0.16;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: opacityScale }}
    >
      <defs>
        <pattern
          id={`family-dots-${kit.id}`}
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4" cy="4" r="2.2" fill={accentColor} fillOpacity="0.28" />
          <circle cx="13" cy="13" r="1.4" fill={ink} fillOpacity="0.14" />
        </pattern>

        <pattern
          id={`family-stripes-${kit.id}`}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="9" height="24" fill={ink} fillOpacity="0.16" />
        </pattern>
      </defs>

      {/* 1. Secondary Tonal Backdrop Plane (Top-Right Stepped Field) */}
      <polygon
        points={`${width * topSlope},0 ${width},0 ${width},${height * 0.44} ${width * (topSlope + 0.16)},${height * 0.44}`}
        fill={surface}
      />

      {/* 2. Primary Chroma Geometric Slash */}
      <polygon
        points={`${width * (topSlope + 0.15)},0 ${width},0 ${width * 0.84},${height * 0.34} ${width * (topSlope + 0.08)},${height * 0.34}`}
        fill={accentColor}
        fillOpacity={kit.id === 'invitational' ? 0.82 : 0.90}
      />

      {/* 3. Counter-Wedge Accent Triangle (Top-Right Edge) */}
      <polygon
        points={`${width * 0.89},0 ${width},0 ${width},${height * 0.22}`}
        fill={secondary}
        fillOpacity="0.92"
      />

      {/* 4. Bottom-Left Anchor Chevron (Dual-Tone Family Signature) */}
      <polygon
        points={`0,${height * 0.72} ${width * 0.25},${height} 0,${height}`}
        fill={tertiary}
        fillOpacity={kit.id === 'arena-crimson' ? 0.12 : 0.24}
      />
      <polygon
        points={`0,${height * 0.83} ${width * 0.15},${height} 0,${height}`}
        fill={secondary}
        fillOpacity="0.92"
      />

      {/* 5. Halftone / Stripe Architectural Accents */}
      <polygon
        points={`0,0 ${width * 0.22},0 0,${height * 0.26}`}
        fill={`url(#family-dots-${kit.id})`}
      />
      <rect
        x={width * topSlope}
        y={0}
        width={width * 0.16}
        height={14}
        fill={`url(#family-stripes-${kit.id})`}
      />

      {/* 6. Twin Concentric Target Rings (Shared Precision Emblem) */}
      <g transform={`translate(${ringCx}, ${ringCy})`}>
        <circle
          r={ringR}
          fill="none"
          stroke={ink}
          strokeWidth="2.5"
          strokeDasharray="18 9"
          strokeOpacity="0.38"
        />
        <circle
          r={ringR * 0.62}
          fill="none"
          stroke={accentColor}
          strokeWidth="3"
          strokeOpacity="0.72"
        />
        <circle
          r={ringR * 0.18}
          fill={secondary}
          fillOpacity="0.85"
        />
      </g>

      {/* 7. Unified Architectural Frame Lines & Registration Crosshairs */}
      <line
        x1={width * topSlope}
        y1={0}
        x2={width * (topSlope + 0.16)}
        y2={height * 0.44}
        stroke={ink}
        strokeWidth="1.5"
        strokeOpacity="0.22"
      />
      <rect
        x={0}
        y={height * 0.34}
        width={10}
        height={height * 0.28}
        fill={hexToRgba(accentColor, 0.85)}
      />
      <rect
        x={width - 10}
        y={height * 0.48}
        width={10}
        height={height * 0.24}
        fill={ink}
        fillOpacity="0.85"
      />
      {[0.25, 0.5, 0.75].map((r) => (
        <g key={`axis-${r}`}>
          <line
            x1={18}
            y1={height * r}
            x2={32}
            y2={height * r}
            stroke={ink}
            strokeWidth="2"
            strokeOpacity="0.45"
          />
          <line
            x1={width - 32}
            y1={height * r}
            x2={width - 18}
            y2={height * r}
            stroke={ink}
            strokeWidth="2"
            strokeOpacity="0.45"
          />
        </g>
      ))}
    </svg>
  );
};
