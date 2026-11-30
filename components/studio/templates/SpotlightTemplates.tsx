import React from 'react';
import { PlayerDerived, TeamData } from '../../../types';
import {
  getContrastInk,
  getSurfaceClipPath,
  hexToRgba,
} from '../../../lib/studioBrandkits';
import {
  getTeamWwcd,
  KitSurface,
  PlayerPortrait,
  StudioTemplateCommonProps,
  TeamCrest,
} from './shared';

interface TeamSpotlightProps extends StudioTemplateCommonProps {
  team: TeamData | null;
}

export const TeamSpotlightTemplate: React.FC<TeamSpotlightProps> = ({
  team,
  branding,
  kit,
  accentColor,
  aspectRatio,
  showTeamLogos,
  showPlayerPhotos,
  showWwcd,
  showDamage,
}) => {
  if (!team) {
    return (
      <div
        className="flex-1 flex items-center justify-center font-mono text-xl"
        style={{ color: kit.palette.mutedInk }}
      >
        Select a team to render a Team Spotlight poster.
      </div>
    );
  }

  const teamBrand = branding.teamBranding?.[team.name];
  const resolvedTeamAccent =
    teamBrand?.primaryColor && /^#[0-9a-fA-F]{6}$/.test(teamBrand.primaryColor)
      ? teamBrand.primaryColor
      : accentColor;
  const wwcd = getTeamWwcd(team);
  const avgDmg = Math.round(team.totalDamage / Math.max(1, team.matchesPlayed));
  const isWide = aspectRatio === '16:9';

  const summaryKpis = [
    { label: 'TOTAL POINTS', value: String(team.totalPoints), highlight: true },
    { label: 'PLACE PTS', value: String(team.placementPoints), highlight: false },
    { label: 'KILL PTS', value: String(team.killPoints), highlight: false },
    ...(showWwcd
      ? [{ label: 'WWCD WINS', value: String(wwcd), highlight: wwcd > 0 }]
      : []),
    ...(showDamage
      ? [
          {
            label: 'AVG DAMAGE',
            value: avgDmg.toLocaleString(),
            highlight: false,
          },
        ]
      : [
          {
            label: 'AVG PLACEMENT',
            value: `#${team.avgPlacement.toFixed(1)}`,
            highlight: false,
          },
        ]),
  ];

  const sortedRoster = [...team.players]
    .sort((a, b) => b.impactScore - a.impactScore)
    .slice(0, 4);

  return (
    <div className="flex-1 flex flex-col justify-between gap-7 min-h-0">
      {/* Team Hero Header */}
      <KitSurface
        kit={kit}
        accentColor={resolvedTeamAccent}
        elevated
        highlight
        clipSize="lg"
        className="p-8 sm:p-10 flex flex-col justify-between gap-7"
      >
        <div className="flex items-center justify-between gap-8">
          <div className="flex items-center gap-7 min-w-0">
            {showTeamLogos && (
              <TeamCrest
                teamName={team.name}
                logoUrl={teamBrand?.logoUrl || team.logoUrl}
                teamColor={resolvedTeamAccent}
                accentColor={resolvedTeamAccent}
                size={isWide ? 132 : 108}
                kit={kit}
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="font-mono text-[16px] font-bold uppercase px-3 py-1 tabular-nums"
                  style={{
                    backgroundColor: resolvedTeamAccent,
                    color: getContrastInk(resolvedTeamAccent),
                    clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                  }}
                >
                  RANK #{String(team.rank).padStart(2, '0')}
                </span>
                <span
                  className="font-mono text-[15px] uppercase tracking-wider tabular-nums"
                  style={{ color: kit.palette.mutedInk }}
                >
                  {team.matchesPlayed} MATCHES · AVG #{team.avgPlacement.toFixed(1)}
                </span>
              </div>
              <h2
                className={`${kit.displayFontClass} ${kit.titleTracking} font-bold uppercase leading-[0.95] truncate`}
                style={{
                  fontSize: isWide ? 78 : aspectRatio === '1:1' ? 56 : 64,
                  color: kit.palette.ink,
                }}
              >
                {team.name}
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0 tabular-nums">
            <div
              className="font-mono text-[14px] uppercase tracking-widest"
              style={{ color: kit.palette.mutedInk }}
            >
              TOTAL FINISHES
            </div>
            <div
              className={`${kit.displayFontClass} font-bold leading-none mt-1`}
              style={{
                fontSize: isWide ? 72 : 56,
                color: resolvedTeamAccent,
              }}
            >
              {team.totalFinishes}
            </div>
          </div>
        </div>

        {/* KPI Bar */}
        <div
          className="grid gap-4 pt-6 tabular-nums"
          style={{
            gridTemplateColumns: `repeat(${summaryKpis.length}, minmax(0, 1fr))`,
            borderTop: `1px solid ${hexToRgba(resolvedTeamAccent, 0.34)}`,
          }}
        >
          {summaryKpis.map((kpi) => (
            <div key={kpi.label}>
              <div
                className="font-mono text-[13px] font-semibold uppercase tracking-widest mb-1"
                style={{ color: kit.palette.mutedInk }}
              >
                {kpi.label}
              </div>
              <div
                className={`${kit.displayFontClass} font-bold leading-none`}
                style={{
                  fontSize: isWide ? 42 : 34,
                  color: kpi.highlight ? resolvedTeamAccent : kit.palette.ink,
                }}
              >
                {kpi.value}
              </div>
            </div>
          ))}
        </div>
      </KitSurface>

      {/* Roster Grid */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-4">
          <h3
            className={`${kit.displayFontClass} text-[24px] font-bold uppercase tracking-wider`}
            style={{ color: kit.palette.ink }}
          >
            Active Squad Roster
          </h3>
          <span
            className="font-mono text-[14px] uppercase tracking-widest tabular-nums"
            style={{ color: kit.palette.mutedInk }}
          >
            EFFICIENCY {team.efficiencyRating.toFixed(0)} · AGGRESSION{' '}
            {team.aggressionIndex.toFixed(0)}
          </span>
        </div>

        <div
          className={`grid flex-1 gap-5 ${
            isWide ? 'grid-cols-4' : 'grid-cols-2'
          }`}
        >
          {sortedRoster.map((player) => {
            const pBrand = branding.playerBranding?.[player.playerName];
            return (
              <KitSurface
                key={player.playerName}
                kit={kit}
                accentColor={resolvedTeamAccent}
                clipSize="md"
                className="p-6 flex flex-col justify-between tabular-nums"
              >
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    {showPlayerPhotos && (
                      <PlayerPortrait
                        playerName={player.playerName}
                        photoUrl={pBrand?.photoUrl}
                        accentColor={resolvedTeamAccent}
                        width={64}
                        height={72}
                        kit={kit}
                      />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`${kit.displayFontClass} text-[28px] font-bold uppercase leading-tight truncate`}
                        style={{ color: kit.palette.ink }}
                      >
                        {player.playerName}
                      </div>
                      <div
                        className="font-mono text-[13px] uppercase tracking-wider mt-1"
                        style={{ color: resolvedTeamAccent }}
                      >
                        {pBrand?.role || player.carryClass.replace('_', ' ')}
                        {pBrand?.countryCode ? ` · ${pBrand.countryCode}` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="grid grid-cols-2 gap-3 pt-4"
                  style={{ borderTop: `1px solid ${kit.palette.border}` }}
                >
                  <div>
                    <div
                      className="font-mono text-[12px] uppercase"
                      style={{ color: kit.palette.mutedInk }}
                    >
                      KILLS
                    </div>
                    <div
                      className="font-mono text-[26px] font-bold"
                      style={{ color: kit.palette.ink }}
                    >
                      {player.finishes}
                    </div>
                  </div>
                  <div>
                    <div
                      className="font-mono text-[12px] uppercase"
                      style={{ color: kit.palette.mutedInk }}
                    >
                      {showDamage ? 'DAMAGE' : 'IMPACT'}
                    </div>
                    <div
                      className="font-mono text-[24px] font-bold"
                      style={{ color: resolvedTeamAccent }}
                    >
                      {showDamage
                        ? player.damage.toLocaleString()
                        : player.impactScore.toFixed(0)}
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

interface PlayerSpotlightProps extends StudioTemplateCommonProps {
  player: PlayerDerived | null;
  team: TeamData | null;
}

export const PlayerSpotlightTemplate: React.FC<PlayerSpotlightProps> = ({
  player,
  team,
  branding,
  kit,
  accentColor,
  aspectRatio,
  showTeamLogos,
  showPlayerPhotos,
  showDamage,
}) => {
  if (!player || !team) {
    return (
      <div
        className="flex-1 flex items-center justify-center font-mono text-xl"
        style={{ color: kit.palette.mutedInk }}
      >
        Select a player to render a Player Spotlight poster.
      </div>
    );
  }

  const pBrand = branding.playerBranding?.[player.playerName];
  const tBrand = branding.teamBranding?.[team.name];
  const activeAccent =
    tBrand?.primaryColor && /^#[0-9a-fA-F]{6}$/.test(tBrand.primaryColor)
      ? tBrand.primaryColor
      : accentColor;

  const isWide = aspectRatio === '16:9';
  const avgDmg = Math.round(player.damage / Math.max(1, player.matchesPlayed));
  const avgKills = (player.finishes / Math.max(1, player.matchesPlayed)).toFixed(2);
  const avgSurv = (
    player.playTimeMinutes / Math.max(1, player.matchesPlayed)
  ).toFixed(1);

  const metrics: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: 'TOTAL KILLS', value: String(player.finishes), accent: true },
    { label: 'KILLS / MATCH', value: avgKills },
    {
      label: 'IMPACT RATING',
      value: player.impactScore.toFixed(0),
      accent: true,
    },
    ...(showDamage
      ? [
          { label: 'TOTAL DAMAGE', value: player.damage.toLocaleString() },
          { label: 'AVG DMG / MATCH', value: avgDmg.toLocaleString() },
          { label: 'DAMAGE SHARE', value: `${player.damageShare.toFixed(0)}%` },
        ]
      : [
          { label: 'ASSISTS', value: String(player.assists) },
          { label: 'AVG SURVIVAL', value: `${avgSurv}m` },
          { label: 'MATCHES PLAYED', value: String(player.matchesPlayed) },
        ]),
  ];

  return (
    <div
      className={`flex-1 flex min-h-0 ${
        isWide ? 'flex-row gap-10 items-stretch' : 'flex-col gap-7'
      }`}
    >
      {/* Portrait & Identity Column */}
      <KitSurface
        kit={kit}
        accentColor={activeAccent}
        elevated
        highlight
        clipSize="lg"
        className={`p-8 sm:p-10 flex ${
          isWide
            ? 'w-[42%] flex-col items-center justify-between text-center'
            : 'flex-row items-center justify-between gap-7'
        }`}
      >
        {showPlayerPhotos && (
          <PlayerPortrait
            playerName={player.playerName}
            photoUrl={pBrand?.photoUrl}
            accentColor={activeAccent}
            width={isWide ? 340 : aspectRatio === '1:1' ? 210 : 250}
            height={isWide ? 400 : aspectRatio === '1:1' ? 240 : 300}
            kit={kit}
          />
        )}

        <div className={`${isWide ? 'w-full mt-6' : 'flex-1 min-w-0'}`}>
          <div
            className={`flex items-center gap-3 mb-3 ${
              isWide ? 'justify-center' : 'justify-start'
            }`}
          >
            <span
              className="font-mono text-[14px] font-bold uppercase px-3 py-1"
              style={{
                backgroundColor: activeAccent,
                color: getContrastInk(activeAccent),
                clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
              }}
            >
              {pBrand?.role || player.carryClass.replace('_', ' ')}
            </span>
            {pBrand?.countryCode && (
              <span
                className="font-mono text-[15px] font-bold uppercase tracking-widest"
                style={{ color: kit.palette.mutedInk }}
              >
                {pBrand.countryCode}
              </span>
            )}
          </div>

          <h2
            className={`${kit.displayFontClass} ${kit.titleTracking} font-bold uppercase leading-[0.95] truncate`}
            style={{
              fontSize: isWide ? 66 : aspectRatio === '1:1' ? 54 : 64,
              color: kit.palette.ink,
            }}
          >
            {player.playerName}
          </h2>

          <div
            className={`flex items-center gap-3 mt-4 ${
              isWide ? 'justify-center' : 'justify-start'
            }`}
          >
            {showTeamLogos && (
              <TeamCrest
                teamName={team.name}
                logoUrl={tBrand?.logoUrl || team.logoUrl}
                teamColor={activeAccent}
                accentColor={activeAccent}
                size={34}
                kit={kit}
              />
            )}
            <span
              className="font-mono text-[20px] font-bold uppercase tracking-wider truncate"
              style={{ color: activeAccent }}
            >
              {team.name}
            </span>
            <span
              className="font-mono text-[16px] uppercase tabular-nums"
              style={{ color: kit.palette.mutedInk }}
            >
              · TEAM #{team.rank}
            </span>
          </div>
        </div>
      </KitSurface>

      {/* Combat Telemetry Grid */}
      <div className="flex-1 flex flex-col justify-between gap-6 min-h-0">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 flex-1 tabular-nums">
          {metrics.map((metric) => (
            <KitSurface
              key={metric.label}
              kit={kit}
              accentColor={activeAccent}
              highlight={metric.accent}
              clipSize="md"
              className="p-7 flex flex-col justify-between"
            >
              <span
                className="font-mono text-[14px] font-bold uppercase tracking-widest"
                style={{ color: kit.palette.mutedInk }}
              >
                {metric.label}
              </span>
              <span
                className={`${kit.displayFontClass} font-bold leading-none mt-4`}
                style={{
                  fontSize: isWide ? 64 : aspectRatio === '1:1' ? 46 : 56,
                  color: metric.accent ? activeAccent : kit.palette.ink,
                }}
              >
                {metric.value}
              </span>
            </KitSurface>
          ))}
        </div>

        {/* Performance Summary Bar */}
        <KitSurface
          kit={kit}
          accentColor={activeAccent}
          clipSize="sm"
          className="px-7 py-5 flex items-center justify-between font-mono tabular-nums"
        >
          <div>
            <span
              className="text-[13px] uppercase tracking-widest block"
              style={{ color: kit.palette.mutedInk }}
            >
              CARRY PROFILE
            </span>
            <span
              className="text-[22px] font-bold uppercase"
              style={{ color: kit.palette.ink }}
            >
              {player.carryClass.replace('_', ' ')}
            </span>
          </div>
          <div className="text-center">
            <span
              className="text-[13px] uppercase tracking-widest block"
              style={{ color: kit.palette.mutedInk }}
            >
              AVG SURVIVAL
            </span>
            <span
              className="text-[22px] font-bold"
              style={{ color: kit.palette.ink }}
            >
              {avgSurv} MIN
            </span>
          </div>
          <div className="text-right">
            <span
              className="text-[13px] uppercase tracking-widest block"
              style={{ color: kit.palette.mutedInk }}
            >
              DAMAGE Z-SCORE
            </span>
            <span
              className="text-[22px] font-bold"
              style={{ color: activeAccent }}
            >
              {player.zScoreDamage >= 0 ? '+' : ''}
              {player.zScoreDamage.toFixed(2)}σ
            </span>
          </div>
        </KitSurface>
      </div>
    </div>
  );
};
