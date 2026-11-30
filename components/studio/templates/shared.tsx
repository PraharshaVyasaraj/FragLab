import React, { useState } from 'react';
import {
  BrandingConfig,
  StudioAspectRatio,
  TeamData,
} from '../../../types';
import {
  BrandkitDefinition,
  getSurfaceClipPath,
  hexToRgba,
} from '../../../lib/studioBrandkits';

export const getTeamWwcd = (team: TeamData): number =>
  team.history?.filter((h) => h.rank === 1).length || 0;

export const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 3).toUpperCase();
};

export const TeamCrest: React.FC<{
  teamName: string;
  logoUrl?: string;
  accentColor: string;
  size: number;
  kit: BrandkitDefinition;
  teamColor?: string;
}> = ({ teamName, logoUrl, accentColor, size, kit, teamColor }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const clipPath = getSurfaceClipPath(kit.surfaceStyle, 'sm');
  const activeColor =
    teamColor && /^#[0-9a-fA-F]{6}$/.test(teamColor) ? teamColor : accentColor;

  if (logoUrl && !imgFailed) {
    return (
      <div
        className="shrink-0 flex items-center justify-center overflow-hidden"
        style={{
          width: size,
          height: size,
          backgroundColor: kit.palette.surfaceElevated,
          border: `1.5px solid ${activeColor}`,
          clipPath,
        }}
      >
        <img
          src={logoUrl}
          alt={teamName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-1"
        />
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 flex items-center justify-center font-bold uppercase ${kit.displayFontClass}`}
      style={{
        width: size,
        height: size,
        backgroundColor: kit.palette.surfaceElevated,
        border: `1.5px solid ${activeColor}`,
        color: '#FFFFFF',
        fontSize: Math.max(12, Math.round(size * 0.34)),
        letterSpacing: '0.04em',
        clipPath,
      }}
    >
      {getInitials(teamName)}
    </div>
  );
};

export const PlayerPortrait: React.FC<{
  playerName: string;
  photoUrl?: string;
  accentColor: string;
  width: number;
  height: number;
  kit: BrandkitDefinition;
}> = ({ playerName, photoUrl, accentColor, width, height, kit }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const clipPath = getSurfaceClipPath(kit.surfaceStyle, 'lg');

  if (photoUrl && !imgFailed) {
    return (
      <div
        className="shrink-0 overflow-hidden relative"
        style={{
          width,
          height,
          backgroundColor: kit.palette.surfaceElevated,
          border: `2px solid ${accentColor}`,
          clipPath,
        }}
      >
        <img
          src={photoUrl}
          alt={playerName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className="shrink-0 relative overflow-hidden flex flex-col items-center justify-center"
      style={{
        width,
        height,
        background: `linear-gradient(145deg, ${kit.palette.surfaceElevated} 0%, ${hexToRgba(
          accentColor,
          0.9
        )} 180%)`,
        border: `2px solid ${accentColor}`,
        clipPath,
      }}
    >
      <div
        className={`${kit.displayFontClass} font-bold uppercase tracking-tight leading-none`}
        style={{
          fontSize: Math.round(Math.min(width, height) * 0.36),
          color: '#FFFFFF',
        }}
      >
        {getInitials(playerName)}
      </div>
      <div
        className="mt-3 h-1 w-12"
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
};

export const KitSurface: React.FC<{
  kit: BrandkitDefinition;
  accentColor: string;
  elevated?: boolean;
  highlight?: boolean;
  clipSize?: 'sm' | 'md' | 'lg';
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({
  kit,
  accentColor,
  elevated = false,
  highlight = false,
  clipSize = 'md',
  className = '',
  style,
  children,
}) => {
  const clipPath = getSurfaceClipPath(kit.surfaceStyle, clipSize);

  const backgroundColor = highlight
    ? kit.palette.surfaceAlt
    : elevated
    ? kit.palette.surface
    : kit.palette.surface;

  const borderColor = highlight
    ? accentColor
    : kit.palette.border;

  return (
    <div
      className={`relative ${className}`}
      style={{
        backgroundColor,
        border:
          kit.surfaceStyle === 'chamfer' ||
          kit.surfaceStyle === 'arena-brutalist'
            ? `2px solid ${borderColor}`
            : `1px solid ${borderColor}`,
        boxShadow:
          kit.surfaceStyle === 'chamfer'
            ? `5px 5px 0px ${kit.palette.ink}`
            : kit.surfaceStyle === 'arena-brutalist'
            ? `6px 6px 0px ${highlight ? accentColor : kit.palette.ink}`
            : undefined,
        clipPath,
        ...style,
      }}
    >
      {kit.surfaceStyle === 'chamfer' && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2"
            style={{ borderColor: accentColor }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2"
            style={{ borderColor: kit.palette.secondary }}
          />
        </>
      )}
      {kit.surfaceStyle === 'arena-brutalist' && highlight && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[4px]"
          style={{ backgroundColor: accentColor }}
        />
      )}
      {children}
    </div>
  );
};

export interface StudioTemplateCommonProps {
  teams: TeamData[];
  branding: BrandingConfig;
  kit: BrandkitDefinition;
  accentColor: string;
  aspectRatio: StudioAspectRatio;
  showTeamLogos: boolean;
  showPlayerPhotos: boolean;
  showWwcd: boolean;
  showDamage: boolean;
}
