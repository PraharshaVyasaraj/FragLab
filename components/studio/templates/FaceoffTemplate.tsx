import React from 'react';
import { TeamData } from '../../../types';
import { calculateHeadToHeadProbability } from '../../../services/analyticsEngine';
import {
  getContrastInk,
  getSurfaceClipPath,
  hexToRgba,
} from '../../../lib/studioBrandkits';
import {
  getTeamWwcd,
  KitSurface,
  StudioTemplateCommonProps,
  TeamCrest,
} from './shared';

interface FaceoffTemplateProps extends StudioTemplateCommonProps {
  teamA: TeamData | null;
  teamB: TeamData | null;
}

const getMatchupLabel = (teamA: TeamData, teamB: TeamData): string => {
  const totalKills = teamA.totalFinishes + teamB.totalFinishes;
  const totalMatches = Math.max(1, teamA.matchesPlayed + teamB.matchesPlayed);
  if (totalKills / totalMatches > 12) return 'TOTAL WAR';
  if (teamA.avgSurvivalTime > 20 && teamB.avgSurvivalTime > 20)
    return 'TACTICAL STANDOFF';
  if (Math.abs(teamA.aggressionIndex - teamB.aggressionIndex) > 35)
    return 'STYLE CLASH';
  if (Math.abs(teamA.totalPoints - teamB.totalPoints) < 12)
    return 'GRUDGE MATCH';
  return 'HEAD-TO-HEAD DUEL';
};

export const FaceoffTemplate: React.FC<FaceoffTemplateProps> = ({
  teamA,
  teamB,
  branding,
  kit,
  accentColor,
  aspectRatio,
  showTeamLogos,
  showWwcd,
  showDamage,
}) => {
  if (!teamA || !teamB) {
    return (
      <div
        className="flex-1 flex items-center justify-center font-mono text-xl"
        style={{ color: kit.palette.mutedInk }}
      >
        At least two teams are required for a Head-to-Head Faceoff poster.
      </div>
    );
  }

  const brandA = branding.teamBranding?.[teamA.name];
  const brandB = branding.teamBranding?.[teamB.name];
  const colorA =
    brandA?.primaryColor && /^#[0-9a-fA-F]{6}$/.test(brandA.primaryColor)
      ? brandA.primaryColor
      : accentColor;
  const colorB =
    brandB?.primaryColor && /^#[0-9a-fA-F]{6}$/.test(brandB.primaryColor)
      ? brandB.primaryColor
      : kit.palette.secondary;

  const probs = calculateHeadToHeadProbability(teamA, teamB);
  const matchupTag = getMatchupLabel(teamA, teamB);
  const starA = [...teamA.players].sort((a, b) => b.impactScore - a.impactScore)[0];
  const starB = [...teamB.players].sort((a, b) => b.impactScore - a.impactScore)[0];

  const wwcdA = getTeamWwcd(teamA);
  const wwcdB = getTeamWwcd(teamB);
  const avgDmgA = Math.round(teamA.totalDamage / Math.max(1, teamA.matchesPlayed));
  const avgDmgB = Math.round(teamB.totalDamage / Math.max(1, teamB.matchesPlayed));

  const rows: Array<{
    label: string;
    valA: number;
    valB: number;
    displayA: string;
    displayB: string;
  }> = [
    {
      label: 'TOTAL POINTS',
      valA: teamA.totalPoints,
      valB: teamB.totalPoints,
      displayA: String(teamA.totalPoints),
      displayB: String(teamB.totalPoints),
    },
    {
      label: 'TOTAL KILLS',
      valA: teamA.totalFinishes,
      valB: teamB.totalFinishes,
      displayA: String(teamA.totalFinishes),
      displayB: String(teamB.totalFinishes),
    },
    {
      label: 'PLACEMENT PTS',
      valA: teamA.placementPoints,
      valB: teamB.placementPoints,
      displayA: String(teamA.placementPoints),
      displayB: String(teamB.placementPoints),
    },
    ...(showDamage
      ? [
          {
            label: 'AVG DAMAGE',
            valA: avgDmgA,
            valB: avgDmgB,
            displayA: avgDmgA.toLocaleString(),
            displayB: avgDmgB.toLocaleString(),
          },
        ]
      : []),
    {
      label: 'AVG SURVIVAL',
      valA: teamA.avgSurvivalTime,
      valB: teamB.avgSurvivalTime,
      displayA: `${teamA.avgSurvivalTime.toFixed(1)}m`,
      displayB: `${teamB.avgSurvivalTime.toFixed(1)}m`,
    },
    ...(showWwcd
      ? [
          {
            label: 'WWCD WINS',
            valA: wwcdA,
            valB: wwcdB,
            displayA: String(wwcdA),
            displayB: String(wwcdB),
          },
        ]
      : []),
  ];

  const isWide = aspectRatio === '16:9';
  const crestSize = isWide ? 104 : aspectRatio === '1:1' ? 76 : 92;

  return (
    <div className="flex-1 flex flex-col justify-between gap-6 min-h-0">
      {/* Teams Matchup Banner */}
      <KitSurface
        kit={kit}
        accentColor={accentColor}
        elevated
        clipSize="lg"
        className="p-7 sm:p-8"
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          {/* Team A */}
          <div className="flex items-center gap-5 min-w-0">
            {showTeamLogos && (
              <TeamCrest
                teamName={teamA.name}
                logoUrl={brandA?.logoUrl || teamA.logoUrl}
                teamColor={colorA}
                accentColor={colorA}
                size={crestSize}
                kit={kit}
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-1.5">
                <span
                  className="font-mono text-[15px] font-bold px-2.5 py-0.5 tabular-nums"
                  style={{
                    backgroundColor: colorA,
                    color: getContrastInk(colorA),
                    clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                  }}
                >
                  RANK #{teamA.rank}
                </span>
                <span
                  className="font-mono text-[14px] uppercase"
                  style={{ color: kit.palette.mutedInk }}
                >
                  {teamA.matchesPlayed}M
                </span>
              </div>
              <div
                className={`${kit.displayFontClass} font-bold uppercase leading-none truncate`}
                style={{
                  fontSize: isWide ? 52 : aspectRatio === '1:1' ? 38 : 42,
                  color: kit.palette.ink,
                }}
              >
                {teamA.name}
              </div>
            </div>
          </div>

          {/* Center VS */}
          <div className="flex flex-col items-center px-3">
            <div
              className={`${kit.displayFontClass} font-bold italic leading-none`}
              style={{
                fontSize: isWide ? 54 : 44,
                color: accentColor,
              }}
            >
              VS
            </div>
            <div
              className="mt-2 font-mono text-[12px] font-bold uppercase tracking-widest whitespace-nowrap"
              style={{ color: kit.palette.mutedInk }}
            >
              {matchupTag}
            </div>
          </div>

          {/* Team B */}
          <div className="flex items-center justify-end gap-5 min-w-0 text-right">
            <div className="min-w-0">
              <div className="flex items-center justify-end gap-2.5 mb-1.5">
                <span
                  className="font-mono text-[14px] uppercase"
                  style={{ color: kit.palette.mutedInk }}
                >
                  {teamB.matchesPlayed}M
                </span>
                <span
                  className="font-mono text-[15px] font-bold px-2.5 py-0.5 tabular-nums"
                  style={{
                    backgroundColor: colorB,
                    color: getContrastInk(colorB),
                    clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                  }}
                >
                  RANK #{teamB.rank}
                </span>
              </div>
              <div
                className={`${kit.displayFontClass} font-bold uppercase leading-none truncate`}
                style={{
                  fontSize: isWide ? 52 : aspectRatio === '1:1' ? 38 : 42,
                  color: kit.palette.ink,
                }}
              >
                {teamB.name}
              </div>
            </div>
            {showTeamLogos && (
              <TeamCrest
                teamName={teamB.name}
                logoUrl={brandB?.logoUrl || teamB.logoUrl}
                teamColor={colorB}
                accentColor={colorB}
                size={crestSize}
                kit={kit}
              />
            )}
          </div>
        </div>

        {/* Win Forecast Dual Bar */}
        <div className="mt-7 tabular-nums">
          <div className="flex items-center justify-between font-mono text-[14px] font-bold uppercase tracking-wider mb-2">
            <span style={{ color: colorA }}>
              {probs.probA.toFixed(0)}% WIN PROBABILITY
            </span>
            <span style={{ color: kit.palette.mutedInk }}>MATCHUP FORECAST</span>
            <span style={{ color: colorB }}>
              {probs.probB.toFixed(0)}% WIN PROBABILITY
            </span>
          </div>
          <div
            className="h-5 w-full flex overflow-hidden relative"
            style={{
              backgroundColor: kit.palette.trackBg,
              border: `1.5px solid ${kit.palette.border}`,
              clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
            }}
          >
            <div
              style={{
                width: `${probs.probA}%`,
                backgroundColor: colorA,
              }}
            />
            <div
              style={{
                width: `${probs.probB}%`,
                backgroundColor: colorB,
              }}
            />
            <div
              className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2"
              style={{ backgroundColor: kit.palette.surface }}
            />
          </div>
        </div>
      </KitSurface>

      {/* Tale of the Tape Butterfly Metrics */}
      <KitSurface
        kit={kit}
        accentColor={accentColor}
        clipSize="md"
        className="flex-1 flex flex-col justify-center px-8 py-6 gap-4 tabular-nums"
      >
        {rows.map((row) => {
          const max = Math.max(row.valA, row.valB, 1);
          const pctA = Math.max(6, (row.valA / max) * 100);
          const pctB = Math.max(6, (row.valB / max) * 100);
          const aWins = row.valA > row.valB;
          const bWins = row.valB > row.valA;

          return (
            <div
              key={row.label}
              className="grid grid-cols-[1fr_200px_1fr] items-center gap-6"
            >
              {/* Left Bar */}
              <div className="flex items-center justify-end gap-4">
                <span
                  className="font-mono text-[26px] font-bold"
                  style={{
                    color: aWins ? colorA : kit.palette.ink,
                  }}
                >
                  {row.displayA}
                </span>
                <div
                  className="flex-1 max-w-[260px] h-3.5 flex justify-end overflow-hidden"
                  style={{ backgroundColor: kit.palette.trackBg }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${pctA}%`,
                      backgroundColor: aWins
                        ? colorA
                        : hexToRgba(colorA, 0.42),
                    }}
                  />
                </div>
              </div>

              {/* Center Metric Label */}
              <div
                className="text-center font-mono text-[14px] font-bold uppercase tracking-widest"
                style={{ color: kit.palette.mutedInk }}
              >
                {row.label}
              </div>

              {/* Right Bar */}
              <div className="flex items-center justify-start gap-4">
                <div
                  className="flex-1 max-w-[260px] h-3.5 flex justify-start overflow-hidden"
                  style={{ backgroundColor: kit.palette.trackBg }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${pctB}%`,
                      backgroundColor: bWins
                        ? colorB
                        : hexToRgba(colorB, 0.42),
                    }}
                  />
                </div>
                <span
                  className="font-mono text-[26px] font-bold"
                  style={{
                    color: bWins ? colorB : kit.palette.ink,
                  }}
                >
                  {row.displayB}
                </span>
              </div>
            </div>
          );
        })}
      </KitSurface>

      {/* Star Player Duel Strip */}
      {starA && starB && (
        <KitSurface
          kit={kit}
          accentColor={accentColor}
          clipSize="sm"
          className="px-8 py-5 grid grid-cols-[1fr_auto_1fr] items-center gap-6 tabular-nums"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div
                className="font-mono text-[12px] uppercase tracking-widest"
                style={{ color: colorA }}
              >
                KEY PLAYER · {teamA.name}
              </div>
              <div
                className={`${kit.displayFontClass} text-[28px] font-bold uppercase truncate`}
                style={{ color: kit.palette.ink }}
              >
                {starA.playerName}
              </div>
            </div>
            <div className="text-right font-mono">
              <div
                className="text-[24px] font-bold leading-none"
                style={{ color: kit.palette.ink }}
              >
                {starA.finishes} KILLS
              </div>
              <div
                className="text-[14px] mt-1"
                style={{ color: kit.palette.mutedInk }}
              >
                {starA.impactScore.toFixed(0)} IMP
              </div>
            </div>
          </div>

          <div
            className="px-4 py-1.5 font-mono text-[13px] font-bold uppercase tracking-widest"
            style={{
              border: `1px solid ${kit.palette.border}`,
              color: kit.palette.mutedInk,
            }}
          >
            STAR DUEL
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="text-left font-mono">
              <div
                className="text-[24px] font-bold leading-none"
                style={{ color: kit.palette.ink }}
              >
                {starB.finishes} KILLS
              </div>
              <div
                className="text-[14px] mt-1"
                style={{ color: kit.palette.mutedInk }}
              >
                {starB.impactScore.toFixed(0)} IMP
              </div>
            </div>
            <div className="min-w-0 text-right">
              <div
                className="font-mono text-[12px] uppercase tracking-widest"
                style={{ color: colorB }}
              >
                KEY PLAYER · {teamB.name}
              </div>
              <div
                className={`${kit.displayFontClass} text-[28px] font-bold uppercase truncate`}
                style={{ color: kit.palette.ink }}
              >
                {starB.playerName}
              </div>
            </div>
          </div>
        </KitSurface>
      )}
    </div>
  );
};
