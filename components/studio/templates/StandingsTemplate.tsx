import React from 'react';
import {
  StudioSplitMode,
  StudioStandingsLayout,
  TeamData,
} from '../../../types';
import {
  getContrastInk,
  getSurfaceClipPath,
  hexToRgba,
} from '../../../lib/studioBrandkits';
import {
  getTeamWwcd,
  StudioTemplateCommonProps,
  TeamCrest,
} from './shared';

interface StandingsTemplateProps extends StudioTemplateCommonProps {
  splitMode: StudioSplitMode;
  standingsLayout: StudioStandingsLayout;
}

interface RankedTeam {
  globalRank: number;
  team: TeamData;
}

const getRankStyle = (
  rank: number,
  kit: StandingsTemplateProps['kit'],
  accentColor: string
): { bg: string; text: string } => {
  if (rank === 1) {
    return { bg: accentColor, text: getContrastInk(accentColor) };
  }
  if (rank === 2) {
    return { bg: kit.palette.rank2Bg, text: kit.palette.rank2Text };
  }
  if (rank === 3) {
    return { bg: kit.palette.rank3Bg, text: kit.palette.rank3Text };
  }
  return {
    bg: kit.palette.trackBg,
    text: kit.palette.ink,
  };
};

/* Distinct Hero Leader Monolith for Solar Street & Crimson Concrete */
const HeroLeaderBlock: React.FC<{
  entry: RankedTeam;
  props: StandingsTemplateProps;
  vertical?: boolean;
}> = ({ entry, props, vertical = false }) => {
  const { team, globalRank } = entry;
  const { branding, kit, accentColor, showTeamLogos, showWwcd, showDamage } =
    props;
  const wwcd = getTeamWwcd(team);
  const avgDmg = Math.round(team.totalDamage / Math.max(1, team.matchesPlayed));
  const teamBrand = branding.teamBranding?.[team.name];
  const isBrutalist = kit.surfaceStyle === 'arena-brutalist';

  return (
    <div
      className={`flex justify-between relative overflow-hidden ${
        vertical ? 'flex-col p-8 gap-6' : 'flex-row items-center px-8 py-6 gap-8'
      }`}
      style={{
        backgroundColor: accentColor,
        color: getContrastInk(accentColor),
        border: `2px solid ${kit.palette.ink}`,
        boxShadow: isBrutalist
          ? `8px 8px 0px ${kit.palette.ink}`
          : `6px 6px 0px ${kit.palette.ink}`,
        clipPath: getSurfaceClipPath(kit.surfaceStyle, 'lg'),
      }}
    >
      <div className="flex items-center gap-6 min-w-0">
        <div
          className={`${kit.displayFontClass} font-bold leading-none tabular-nums shrink-0`}
          style={{
            fontSize: vertical ? 92 : 76,
            color: getContrastInk(accentColor),
          }}
        >
          #{String(globalRank).padStart(2, '0')}
        </div>

        {showTeamLogos && (
          <TeamCrest
            teamName={team.name}
            logoUrl={teamBrand?.logoUrl || team.logoUrl}
            teamColor={teamBrand?.primaryColor}
            accentColor={kit.palette.ink}
            size={vertical ? 84 : 70}
            kit={kit}
          />
        )}

        <div className="min-w-0">
          <div className="font-mono text-[14px] font-bold uppercase tracking-[0.2em] opacity-85">
            CURRENT LEADER · {team.matchesPlayed} MATCHES
          </div>
          <h2
            className={`${kit.displayFontClass} font-bold uppercase leading-[0.95] truncate mt-1`}
            style={{ fontSize: vertical ? 54 : 44 }}
          >
            {team.name}
          </h2>
        </div>
      </div>

      {/* Leader Stats Strip */}
      <div
        className={`flex items-center gap-7 shrink-0 tabular-nums ${
          vertical ? 'pt-5 border-t-2 border-black/25 justify-between' : ''
        }`}
      >
        {showWwcd && (
          <div>
            <div className="font-mono text-[12px] font-bold uppercase opacity-80">
              WWCD
            </div>
            <div className="font-mono text-[32px] font-bold leading-none mt-1">
              {wwcd}
            </div>
          </div>
        )}
        <div>
          <div className="font-mono text-[12px] font-bold uppercase opacity-80">
            PLACE
          </div>
          <div className="font-mono text-[32px] font-bold leading-none mt-1">
            {team.placementPoints}
          </div>
        </div>
        <div>
          <div className="font-mono text-[12px] font-bold uppercase opacity-80">
            KILLS
          </div>
          <div className="font-mono text-[32px] font-bold leading-none mt-1">
            {team.killPoints}
          </div>
        </div>
        {showDamage && (
          <div>
            <div className="font-mono text-[12px] font-bold uppercase opacity-80">
              AVG DMG
            </div>
            <div className="font-mono text-[30px] font-bold leading-none mt-1">
              {avgDmg.toLocaleString()}
            </div>
          </div>
        )}
        <div
          className="px-5 py-3 text-right"
          style={{
            backgroundColor: kit.palette.ink,
            color: kit.palette.canvas,
            clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
          }}
        >
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-80">
            TOTAL PTS
          </div>
          <div className="font-mono text-[40px] font-bold leading-none mt-0.5">
            {team.totalPoints}
          </div>
        </div>
      </div>
    </div>
  );
};

/* Editorial Podium Cards (Paris Chalk & Azure Federation Top-3 Strip) */
const PodiumCardsStrip: React.FC<{
  topEntries: RankedTeam[];
  props: StandingsTemplateProps;
}> = ({ topEntries, props }) => {
  const { branding, kit, accentColor, showTeamLogos, showWwcd } = props;
  const isBroadcast = kit.surfaceStyle === 'broadcast-bar';

  return (
    <div
      className="grid gap-4 shrink-0"
      style={{
        gridTemplateColumns: `repeat(${topEntries.length}, minmax(0, 1fr))`,
      }}
    >
      {topEntries.map(({ globalRank, team }) => {
        const wwcd = getTeamWwcd(team);
        const teamBrand = branding.teamBranding?.[team.name];
        const isFirst = globalRank === 1;
        const cardBg = isFirst
          ? accentColor
          : isBroadcast && globalRank === 2
          ? kit.palette.secondary
          : kit.palette.surface;
        const cardInk = isFirst
          ? getContrastInk(accentColor)
          : isBroadcast && globalRank === 2
          ? kit.palette.onSecondaryInk
          : kit.palette.ink;

        return (
          <div
            key={`podium-${team.name}-${globalRank}`}
            className="p-5 flex flex-col justify-between gap-4 tabular-nums"
            style={{
              backgroundColor: cardBg,
              color: cardInk,
              border: `1.5px solid ${
                isFirst ? accentColor : kit.palette.border
              }`,
              clipPath: getSurfaceClipPath(kit.surfaceStyle, 'md'),
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {showTeamLogos && (
                  <TeamCrest
                    teamName={team.name}
                    logoUrl={teamBrand?.logoUrl || team.logoUrl}
                    teamColor={teamBrand?.primaryColor}
                    accentColor={isFirst ? cardInk : accentColor}
                    size={46}
                    kit={kit}
                  />
                )}
                <div className="min-w-0">
                  <div className="font-mono text-[13px] font-bold uppercase opacity-80">
                    RANK #{String(globalRank).padStart(2, '0')}
                    {showWwcd && wwcd > 0 ? ` · ${wwcd} WWCD` : ''}
                  </div>
                  <div
                    className={`${kit.displayFontClass} text-[28px] font-bold uppercase leading-tight truncate`}
                  >
                    {team.name}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-[38px] font-bold leading-none">
                  {team.totalPoints}
                </div>
                <div className="font-mono text-[11px] font-bold uppercase opacity-75">
                  PTS
                </div>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-2.5 text-[14px] font-mono font-semibold"
              style={{
                borderTop: `1px solid ${
                  isFirst || (isBroadcast && globalRank === 2)
                    ? 'rgba(255,255,255,0.28)'
                    : kit.palette.border
                }`,
              }}
            >
              <span>PLACE: {team.placementPoints}</span>
              <span>KILLS: {team.killPoints}</span>
              <span>MATCHES: {team.matchesPlayed}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const StandingsColumn: React.FC<{
  rows: RankedTeam[];
  compact: boolean;
  isPortrait: boolean;
  props: StandingsTemplateProps;
}> = ({ rows, compact, isPortrait, props }) => {
  const {
    branding,
    kit,
    accentColor,
    showTeamLogos,
    showWwcd,
    showDamage,
  } = props;

  const rowHeight = compact ? 52 : isPortrait ? 76 : 62;
  const crestSize = compact ? 32 : isPortrait ? 42 : 38;
  const clipPath = getSurfaceClipPath(kit.surfaceStyle, 'sm');
  const displayDamage = showDamage && !compact;

  const gridTemplate = [
    compact ? '60px' : '72px',
    'minmax(0, 1fr)',
    compact ? '52px' : '62px',
    ...(showWwcd ? [compact ? '62px' : '76px'] : []),
    compact ? '66px' : '80px',
    compact ? '66px' : '80px',
    ...(displayDamage ? ['106px'] : []),
    compact ? '84px' : '102px',
  ].join(' ');

  return (
    <div className="flex flex-col flex-1 min-w-0">
      {/* Column Header Bar */}
      <div
        className={`grid items-center px-4 uppercase font-mono font-bold tracking-wider ${
          compact ? 'h-10 text-[13px]' : 'h-11 text-[14px]'
        }`}
        style={{
          gridTemplateColumns: gridTemplate,
          backgroundColor: kit.palette.ink,
          color: kit.palette.canvas,
          clipPath:
            kit.surfaceStyle === 'broadcast-bar'
              ? getSurfaceClipPath('broadcast-bar', 'sm')
              : undefined,
        }}
      >
        <span>RK</span>
        <span>TEAM</span>
        <span className="text-center">M</span>
        {showWwcd && <span className="text-center">WWCD</span>}
        <span className="text-center">PLACE</span>
        <span className="text-center">KILLS</span>
        {displayDamage && <span className="text-center">AVG DMG</span>}
        <span className="text-right">PTS</span>
      </div>

      {/* Rows */}
      <div
        className="flex flex-col flex-1 justify-start"
        style={{
          gap:
            kit.surfaceStyle === 'editorial-hairline'
              ? 0
              : compact
              ? 6
              : 8,
          marginTop: kit.surfaceStyle === 'editorial-hairline' ? 0 : 8,
        }}
      >
        {rows.map(({ globalRank, team }, idx) => {
          const wwcd = getTeamWwcd(team);
          const avgDmg = Math.round(
            team.totalDamage / Math.max(1, team.matchesPlayed)
          );
          const rankStyle = getRankStyle(globalRank, kit, accentColor);
          const isLeader = globalRank === 1;
          const teamBrand = branding.teamBranding?.[team.name];

          const rowBg = isLeader
            ? hexToRgba(accentColor, 0.14)
            : kit.surfaceStyle === 'broadcast-bar' && idx % 2 === 1
            ? kit.palette.surfaceAlt
            : kit.palette.surface;

          const rowBorder =
            kit.surfaceStyle === 'editorial-hairline'
              ? {
                  borderBottom: `1px solid ${kit.palette.border}`,
                }
              : {
                  border: `1.5px solid ${
                    isLeader ? accentColor : kit.palette.border
                  }`,
                  boxShadow:
                    kit.surfaceStyle === 'chamfer'
                      ? `3px 3px 0px ${kit.palette.ink}`
                      : undefined,
                  clipPath,
                };

          return (
            <div
              key={`${team.name}-${globalRank}`}
              className="grid items-center px-4 tabular-nums"
              style={{
                height: rowHeight,
                gridTemplateColumns: gridTemplate,
                backgroundColor: rowBg,
                ...rowBorder,
              }}
            >
              {/* Rank Cell */}
              <div className="flex items-center">
                <span
                  className={`inline-flex items-center justify-center font-mono font-bold ${
                    compact ? 'w-10 h-8 text-[16px]' : 'w-11 h-9 text-[18px]'
                  }`}
                  style={{
                    backgroundColor: rankStyle.bg,
                    color: rankStyle.text,
                    clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                  }}
                >
                  {String(globalRank).padStart(2, '0')}
                </span>
              </div>

              {/* Team Cell */}
              <div className="flex items-center gap-3.5 min-w-0 pr-3">
                {showTeamLogos && (
                  <TeamCrest
                    teamName={team.name}
                    logoUrl={teamBrand?.logoUrl || team.logoUrl}
                    teamColor={teamBrand?.primaryColor}
                    accentColor={accentColor}
                    size={crestSize}
                    kit={kit}
                  />
                )}
                <div
                  className={`truncate font-bold uppercase ${kit.displayFontClass}`}
                  style={{
                    fontSize: compact ? 22 : isPortrait ? 26 : 24,
                    color: kit.palette.ink,
                  }}
                >
                  {team.name}
                </div>
              </div>

              {/* Matches */}
              <div
                className="text-center font-mono font-semibold"
                style={{
                  fontSize: compact ? 17 : 20,
                  color: kit.palette.mutedInk,
                }}
              >
                {team.matchesPlayed}
              </div>

              {/* WWCD */}
              {showWwcd && (
                <div
                  className="text-center font-mono font-bold"
                  style={{
                    fontSize: compact ? 17 : 20,
                    color: wwcd > 0 ? accentColor : kit.palette.mutedInk,
                  }}
                >
                  {wwcd > 0 ? wwcd : '—'}
                </div>
              )}

              {/* Placement Points */}
              <div
                className="text-center font-mono font-semibold"
                style={{
                  fontSize: compact ? 18 : 21,
                  color: kit.palette.ink,
                }}
              >
                {team.placementPoints}
              </div>

              {/* Kill Points */}
              <div
                className="text-center font-mono font-semibold"
                style={{
                  fontSize: compact ? 18 : 21,
                  color: kit.palette.ink,
                }}
              >
                {team.killPoints}
              </div>

              {/* Avg Damage */}
              {displayDamage && (
                <div
                  className="text-center font-mono font-medium"
                  style={{
                    fontSize: 18,
                    color: kit.palette.mutedInk,
                  }}
                >
                  {avgDmg.toLocaleString()}
                </div>
              )}

              {/* Total Points */}
              <div className="flex items-center justify-end">
                <span
                  className={`font-mono font-bold px-3 py-1 ${
                    compact ? 'text-[22px]' : 'text-[25px]'
                  }`}
                  style={{
                    color: isLeader
                      ? getContrastInk(accentColor)
                      : kit.palette.ink,
                    backgroundColor: isLeader
                      ? accentColor
                      : kit.palette.trackBg,
                    clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
                  }}
                >
                  {team.totalPoints}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const StandingsTemplate: React.FC<StandingsTemplateProps> = (props) => {
  const { teams, splitMode, aspectRatio, kit } = props;

  const rankedAll: RankedTeam[] = teams.map((team, index) => ({
    globalRank: index + 1,
    team,
  }));

  let visible: RankedTeam[] = rankedAll;
  if (splitMode === '1-8') {
    visible = rankedAll.slice(0, 8);
  } else if (splitMode === '9-16') {
    visible = rankedAll.slice(8, 16);
  } else if (splitMode === 'top-12') {
    visible = rankedAll.slice(0, 12);
  }

  if (visible.length === 0) {
    return (
      <div
        className="flex-1 flex flex-col items-center justify-center text-center"
        style={{ color: kit.palette.mutedInk }}
      >
        <p
          className={`${kit.displayFontClass} text-3xl font-bold mb-2`}
          style={{ color: kit.palette.ink }}
        >
          No Teams In This Range
        </p>
        <p className="font-mono text-lg">
          Current lobby has {teams.length} teams. Switch split range to Ranks 1–8 or All.
        </p>
      </div>
    );
  }

  const includesRank1 = visible[0].globalRank === 1;
  const isWide = aspectRatio === '16:9';
  const isPortrait = aspectRatio === '4:5' || aspectRatio === '9:16';

  const effectiveLayout =
    props.standingsLayout === 'auto'
      ? kit.id === 'neo-tokyo' || kit.id === 'arena-crimson'
        ? 'hero'
        : 'podium'
      : props.standingsLayout;

  /* Asymmetric #01 Hero Block + Lower Ladder */
  if (includesRank1 && effectiveLayout === 'hero' && visible.length > 1) {
    const leader = visible[0];
    const rest = visible.slice(1);

    if (isWide && rest.length > 7) {
      const mid = Math.ceil(rest.length / 2);
      return (
        <div className="flex-1 flex flex-col gap-5 min-h-0">
          <HeroLeaderBlock entry={leader} props={props} />
          <div className="flex-1 flex gap-7 items-start min-h-0">
            <StandingsColumn
              rows={rest.slice(0, mid)}
              compact={rest.length > 10}
              isPortrait={false}
              props={props}
            />
            <StandingsColumn
              rows={rest.slice(mid)}
              compact={rest.length > 10}
              isPortrait={false}
              props={props}
            />
          </div>
        </div>
      );
    }

    const maxRest =
      aspectRatio === '1:1' ? 7 : aspectRatio === '4:5' ? 9 : aspectRatio === '9:16' ? 13 : 8;
    const slicedRest = rest.slice(0, maxRest);

    return (
      <div className="flex-1 flex flex-col gap-5 min-h-0">
        <HeroLeaderBlock
          entry={leader}
          props={props}
          vertical={aspectRatio === '9:16'}
        />
        <StandingsColumn
          rows={slicedRest}
          compact={slicedRest.length > 7 || aspectRatio === '1:1'}
          isPortrait={isPortrait}
          props={props}
        />
      </div>
    );
  }

  /* Top-3 Podium Cards + Clean Lower Ladder */
  if (includesRank1 && effectiveLayout === 'podium' && visible.length >= 4) {
    const topThree = visible.slice(0, 3);
    const rest = visible.slice(3);

    if (isWide && rest.length > 6) {
      const mid = Math.ceil(rest.length / 2);
      return (
        <div className="flex-1 flex flex-col gap-5 min-h-0">
          <PodiumCardsStrip topEntries={topThree} props={props} />
          <div className="flex-1 flex gap-7 items-start min-h-0">
            <StandingsColumn
              rows={rest.slice(0, mid)}
              compact={rest.length > 8}
              isPortrait={false}
              props={props}
            />
            <StandingsColumn
              rows={rest.slice(mid)}
              compact={rest.length > 8}
              isPortrait={false}
              props={props}
            />
          </div>
        </div>
      );
    }

    const maxRest =
      aspectRatio === '1:1' ? 6 : aspectRatio === '4:5' ? 8 : aspectRatio === '9:16' ? 12 : 6;
    const slicedRest = rest.slice(0, maxRest);

    return (
      <div className="flex-1 flex flex-col gap-5 min-h-0">
        <PodiumCardsStrip topEntries={topThree} props={props} />
        <StandingsColumn
          rows={slicedRest}
          compact={slicedRest.length > 6 || aspectRatio === '1:1'}
          isPortrait={isPortrait}
          props={props}
        />
      </div>
    );
  }

  /* Ranks 9-16 Split or Small Lobbies */
  const useTwoColumns = isWide && visible.length > 8;
  if (useTwoColumns) {
    const mid = Math.ceil(visible.length / 2);
    return (
      <div className="flex-1 flex gap-8 items-start min-h-0">
        <StandingsColumn
          rows={visible.slice(0, mid)}
          compact={visible.length > 12}
          isPortrait={false}
          props={props}
        />
        <StandingsColumn
          rows={visible.slice(mid)}
          compact={visible.length > 12}
          isPortrait={false}
          props={props}
        />
      </div>
    );
  }

  const maxSingleColumn =
    aspectRatio === '1:1'
      ? 9
      : aspectRatio === '4:5'
      ? 11
      : aspectRatio === '9:16'
      ? 15
      : 9;
  const rowsToRender = visible.slice(0, maxSingleColumn);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <StandingsColumn
        rows={rowsToRender}
        compact={rowsToRender.length > 8 || aspectRatio === '1:1'}
        isPortrait={isPortrait}
        props={props}
      />
    </div>
  );
};
