import React from 'react';
import { PlayerDerived } from '../../../types';
import {
  getContrastInk,
  getSurfaceClipPath,
  hexToRgba,
} from '../../../lib/studioBrandkits';
import {
  KitSurface,
  PlayerPortrait,
  StudioTemplateCommonProps,
  TeamCrest,
} from './shared';

interface MvpCandidate extends PlayerDerived {
  teamRank: number;
}

export const MvpTemplate: React.FC<StudioTemplateCommonProps> = ({
  teams,
  branding,
  kit,
  accentColor,
  aspectRatio,
  showTeamLogos,
  showPlayerPhotos,
  showDamage,
}) => {
  const candidates: MvpCandidate[] = teams
    .flatMap((team) =>
      team.players.map((p) => ({
        ...p,
        teamName: team.name,
        teamRank: team.rank,
      }))
    )
    .sort((a, b) => b.impactScore - a.impactScore);

  const mvp = candidates[0];
  const contenders = candidates.slice(1, aspectRatio === '1:1' ? 4 : 5);

  if (!mvp) {
    return (
      <div
        className="flex-1 flex items-center justify-center font-mono text-xl"
        style={{ color: kit.palette.mutedInk }}
      >
        No player telemetry available for MVP calculation.
      </div>
    );
  }

  const mvpBrand = branding.playerBranding?.[mvp.playerName];
  const mvpTeamBrand = branding.teamBranding?.[mvp.teamName];
  const isWide = aspectRatio === '16:9';
  const isTall = aspectRatio === '9:16';

  const heroStats = [
    {
      label: 'TOTAL KILLS',
      value: String(mvp.finishes),
      accent: true,
    },
    showDamage
      ? {
          label: 'TOTAL DAMAGE',
          value: mvp.damage.toLocaleString(),
          accent: false,
        }
      : {
          label: 'KILLS / MATCH',
          value: (mvp.finishes / Math.max(1, mvp.matchesPlayed)).toFixed(2),
          accent: false,
        },
    {
      label: 'IMPACT RATING',
      value: mvp.impactScore.toFixed(0),
      accent: true,
    },
    showDamage
      ? {
          label: 'DAMAGE SHARE',
          value: `${mvp.damageShare.toFixed(0)}%`,
          accent: false,
        }
      : {
          label: 'MATCHES',
          value: String(mvp.matchesPlayed),
          accent: false,
        },
  ];

  return (
    <div
      className={`flex-1 flex min-h-0 ${
        isWide ? 'flex-row gap-10 items-stretch' : 'flex-col gap-7'
      }`}
    >
      {/* Hero #1 MVP Card */}
      <KitSurface
        kit={kit}
        accentColor={accentColor}
        elevated
        highlight
        clipSize="lg"
        className={`flex flex-col justify-between p-9 ${
          isWide ? 'w-[54%]' : 'w-full'
        }`}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 mb-4">
              <span
                className="font-mono font-bold uppercase px-3 py-1 text-[14px] tracking-widest"
                style={{
                  backgroundColor: accentColor,
                  color: getContrastInk(accentColor),
                  clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                }}
              >
                #01 TOURNAMENT MVP
              </span>
              {mvpBrand?.countryCode && (
                <span
                  className="font-mono text-[14px] font-bold uppercase tracking-widest"
                  style={{ color: kit.palette.mutedInk }}
                >
                  {mvpBrand.countryCode}
                </span>
              )}
              {mvpBrand?.role && (
                <span
                  className="font-mono text-[14px] font-semibold uppercase tracking-wider"
                  style={{ color: kit.palette.mutedInk }}
                >
                  · {mvpBrand.role}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5 mb-2">
              {showTeamLogos && (
                <TeamCrest
                  teamName={mvp.teamName}
                  logoUrl={mvpTeamBrand?.logoUrl}
                  teamColor={mvpTeamBrand?.primaryColor}
                  accentColor={accentColor}
                  size={38}
                  kit={kit}
                />
              )}
              <span
                className="font-mono text-[20px] font-bold uppercase tracking-wider truncate"
                style={{ color: accentColor }}
              >
                {mvp.teamName}
              </span>
            </div>

            <h2
              className={`${kit.displayFontClass} ${kit.titleTracking} font-bold uppercase leading-[0.96] truncate`}
              style={{
                fontSize: isWide ? 74 : aspectRatio === '1:1' ? 58 : 68,
                color: kit.palette.ink,
              }}
            >
              {mvp.playerName}
            </h2>
          </div>

          {showPlayerPhotos && (
            <PlayerPortrait
              playerName={mvp.playerName}
              photoUrl={mvpBrand?.photoUrl}
              accentColor={accentColor}
              width={isWide ? 220 : aspectRatio === '1:1' ? 168 : 200}
              height={isWide ? 270 : aspectRatio === '1:1' ? 196 : 244}
              kit={kit}
            />
          )}
        </div>

        {/* Hero KPI Grid */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-7 mt-7 tabular-nums"
          style={{ borderTop: `1px solid ${hexToRgba(accentColor, 0.35)}` }}
        >
          {heroStats.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <div
                className="font-mono text-[13px] font-semibold uppercase tracking-widest mb-1.5"
                style={{ color: kit.palette.mutedInk }}
              >
                {stat.label}
              </div>
              <div
                className={`${kit.displayFontClass} font-bold leading-none`}
                style={{
                  fontSize: isWide ? 44 : 40,
                  color: stat.accent ? accentColor : kit.palette.ink,
                }}
              >
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </KitSurface>

      {/* Top Fraggers / Contenders Strip */}
      <div className={`flex flex-col min-h-0 ${isWide ? 'flex-1' : 'flex-1'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3
            className={`${kit.displayFontClass} text-[24px] font-bold uppercase tracking-wider`}
            style={{ color: kit.palette.ink }}
          >
            Top Fraggers Leaderboard
          </h3>
          <span
            className="font-mono text-[14px] uppercase tracking-widest"
            style={{ color: kit.palette.mutedInk }}
          >
            RANKED BY IMPACT
          </span>
        </div>

        <div
          className="flex flex-col flex-1 justify-between"
          style={{ gap: isTall ? 18 : 12 }}
        >
          {contenders.map((player, idx) => {
            const rankNum = idx + 2;
            const pBrand = branding.playerBranding?.[player.playerName];
            const tBrand = branding.teamBranding?.[player.teamName];

            return (
              <KitSurface
                key={`${player.teamName}-${player.playerName}-${rankNum}`}
                kit={kit}
                accentColor={accentColor}
                clipSize="sm"
                className="flex items-center justify-between px-6 flex-1 min-h-[82px] tabular-nums"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className="w-11 h-11 shrink-0 flex items-center justify-center font-mono text-[19px] font-bold"
                    style={{
                      backgroundColor:
                        rankNum === 2
                          ? kit.palette.rank2Bg
                          : rankNum === 3
                          ? kit.palette.rank3Bg
                          : kit.palette.trackBg,
                      color:
                        rankNum === 2
                          ? kit.palette.rank2Text
                          : rankNum === 3
                          ? kit.palette.rank3Text
                          : kit.palette.ink,
                      clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                    }}
                  >
                    0{rankNum}
                  </span>

                  {showPlayerPhotos && (
                    <PlayerPortrait
                      playerName={player.playerName}
                      photoUrl={pBrand?.photoUrl}
                      accentColor={accentColor}
                      width={52}
                      height={56}
                      kit={kit}
                    />
                  )}

                  <div className="min-w-0">
                    <div
                      className={`${kit.displayFontClass} text-[26px] font-bold uppercase leading-tight truncate`}
                      style={{ color: kit.palette.ink }}
                    >
                      {player.playerName}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      {showTeamLogos && (
                        <TeamCrest
                          teamName={player.teamName}
                          logoUrl={tBrand?.logoUrl}
                          teamColor={tBrand?.primaryColor}
                          accentColor={accentColor}
                          size={20}
                          kit={kit}
                        />
                      )}
                      <span
                        className="font-mono text-[14px] uppercase tracking-wider truncate"
                        style={{ color: kit.palette.mutedInk }}
                      >
                        {player.teamName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-7 shrink-0">
                  <div className="text-right">
                    <div
                      className="font-mono text-[12px] uppercase tracking-wider"
                      style={{ color: kit.palette.mutedInk }}
                    >
                      KILLS
                    </div>
                    <div
                      className="font-mono text-[26px] font-bold leading-none mt-1"
                      style={{ color: kit.palette.ink }}
                    >
                      {player.finishes}
                    </div>
                  </div>
                  {showDamage && (
                    <div className="text-right min-w-[82px]">
                      <div
                        className="font-mono text-[12px] uppercase tracking-wider"
                        style={{ color: kit.palette.mutedInk }}
                      >
                        DMG
                      </div>
                      <div
                        className="font-mono text-[22px] font-semibold leading-none mt-1"
                        style={{ color: kit.palette.mutedInk }}
                      >
                        {player.damage.toLocaleString()}
                      </div>
                    </div>
                  )}
                  <div className="text-right min-w-[74px]">
                    <div
                      className="font-mono text-[12px] uppercase tracking-wider"
                      style={{ color: kit.palette.mutedInk }}
                    >
                      IMP
                    </div>
                    <div
                      className="font-mono text-[26px] font-bold leading-none mt-1"
                      style={{ color: accentColor }}
                    >
                      {player.impactScore.toFixed(0)}
                    </div>
                  </div>
                </div>
              </KitSurface>
            );
          })}
        </div>
      </div>
    </div>
  );
};
