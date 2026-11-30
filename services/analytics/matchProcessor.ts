import {
  CarryClass,
  MatchData,
  PlayerAtomic,
  PlayerDerived,
  ScoringRules,
  TeamMatchStats,
} from '../../types';
import { calculateStdDev, normalizePlayerName, safeDivide } from './playerIdentity';

export const calculateMatchStats = (
  rawPlayers: PlayerAtomic[],
  rules: ScoringRules,
  day: number,
  matchInDay: number
): TeamMatchStats[] => {
  const matchId = `d${day}-m${matchInDay}`;
  const teamsMap = new Map<string, PlayerAtomic[]>();

  rawPlayers.forEach((p) => {
    const safeName = (p.teamName || 'Unknown Team').trim();
    const existing = teamsMap.get(safeName) || [];
    existing.push(p);
    teamsMap.set(safeName, existing);
  });

  const matchTeams: TeamMatchStats[] = [];

  teamsMap.forEach((players, teamName) => {
    const totalDamage = players.reduce((sum, p) => sum + p.damage, 0);
    const totalKills = players.reduce((sum, p) => sum + p.kills, 0);
    const totalAssists = players.reduce((sum, p) => sum + p.assists, 0);
    const manualPoints = players.reduce((sum, p) => sum + (p.manualPoints || 0), 0);

    const rank = Math.min(...players.map((p) => p.teamRank || 99));

    const placementPts = rules.rankPoints[rank] ?? rules.belowThresholdPoints;
    const killPts = totalKills * rules.killMultiplier;
    const totalPoints = placementPts + killPts + manualPoints;

    const totalPlayers = rawPlayers.length || 64;
    const teamAvgKills = safeDivide(totalKills, players.length);
    const teamAvgDamage = safeDivide(totalDamage, players.length);
    const teamAvgPlayerRank =
      players.reduce((sum, pl) => sum + (pl.individualRank || rank), 0) /
      Math.max(1, players.length);
    const lowestPlayerRank = Math.min(...players.map((pl) => pl.individualRank || rank));

    const derivedPlayers: PlayerDerived[] = players.map((p) => {
      const damageShare = totalDamage > 0 ? (p.damage / totalDamage) * 100 : 0;

      let carryClass: CarryClass = 'BALANCED';
      if (damageShare >= 50) carryClass = 'SYSTEM_COLLAPSE';
      else if (damageShare >= 40) carryClass = 'HARD_CARRY';
      else if (damageShare >= 30) carryClass = 'PRIMARY';

      const minutes = p.survivalTimeSeconds / 60;
      const dpm = minutes > 0 ? p.damage / minutes : 0;
      const impactScore = p.kills * 3.0 + p.assists * 1.5 + p.damage / 200;

      const meanDmg = totalDamage / Math.max(1, players.length);
      const stdDmg = calculateStdDev(players.map((x) => x.damage)) || 1;
      const zScoreDamage = (p.damage - meanDmg) / stdDmg;

      const meanKills = totalKills / Math.max(1, players.length);
      const stdKills = calculateStdDev(players.map((x) => x.kills)) || 1;
      const zScoreKills = (p.kills - meanKills) / stdKills;

      const normalizedName = normalizePlayerName(p.playerName, teamName);
      const clutchRating = minutes * 0.5 + p.kills * 2 + 100 / Math.max(1, rank);
      const supportRating = p.assists * 3 + minutes * 0.3;

      const playerRank = p.individualRank || rank;
      const survivalPercentile = safeDivide(totalPlayers - playerRank, totalPlayers);
      const killAboveTeamAvg = p.kills - teamAvgKills;
      const soloCarryProxy = killAboveTeamAvg * survivalPercentile;

      return {
        ...p,
        playerName: normalizedName,
        damagePerMinute: dpm,
        killsPerMatch: p.kills,
        kpm: p.kills,
        damageShare,
        carryClass,
        impactScore,
        clutchRating,
        supportRating,
        zScoreDamage,
        zScoreKills,
        isOutlier: minutes < 1 && p.damage < 50,
        outlierReason: minutes < 1 ? 'Early Exit' : undefined,
        history: [
          {
            matchId,
            day,
            damage: p.damage,
            finishes: p.kills,
            impact: impactScore,
            zScoreDamage,
            zScoreKills,
          },
        ],
        performanceTrend: [impactScore],
        finishes: p.kills,
        playTimeMinutes: minutes,
        individualRank: p.individualRank,
        matchesPlayed: 1,
        dpk: p.kills > 0 ? p.damage / p.kills : p.damage,

        assistsPerMinute: safeDivide(p.assists, minutes),
        damagePerKill: safeDivide(p.damage, Math.max(p.kills, 1)),
        killAssistCombined: p.kills + p.assists,
        survivalPercentile,
        pointsPerMatch: totalPoints,
        killPointsPerMatch: killPts,
        placementPointsPerMatch: placementPts,
        avgKillsPerMatch: p.kills,
        avgDamagePerMatch: p.damage,
        avgAssistsPerMatch: p.assists,
        killToAssistRatio: safeDivide(p.kills, Math.max(p.assists, 1)),
        survivedToEndFlag: playerRank === 1 ? 1 : 0,
        earlyEliminationFlag: playerRank > totalPlayers * 0.75 ? 1 : 0,

        combatScore: impactScore,
        efficiencyScore: safeDivide(impactScore, minutes),
        survivalQuality: survivalPercentile * minutes,
        aggressionIndex: safeDivide(p.damage + p.kills * 50, minutes),
        killEfficiencyRating: safeDivide(p.kills, Math.max(p.damage, 1)) * 1000,
        contributionRate: safeDivide(p.kills + p.assists + p.damage / 200, minutes),
        impactPerMinute: safeDivide(impactScore, minutes),
        damageSurvivalIndex: p.damage * survivalPercentile,
        killSurvivalIndex: p.kills * survivalPercentile,
        pointsEfficiency: safeDivide(totalPoints, Math.max(minutes, 1)),
        activeContributionFlag: p.damage > 0 || p.kills > 0 || p.assists > 0 ? 1 : 0,
        deadWeightFlag: p.damage === 0 && p.kills === 0 && p.assists === 0 ? 1 : 0,

        killShare: safeDivide(p.kills, Math.max(totalKills, 1)),
        killAboveTeamAvg,
        damageAboveTeamAvg: p.damage - teamAvgDamage,
        soloCarryProxy,
        carryPlacementBonus: soloCarryProxy * (1 + placementPts),
        survivalLead: teamAvgPlayerRank - playerRank,
        survivedLongestFlag: playerRank === lowestPlayerRank ? 1 : 0,
        survivedToEndVsTeam: playerRank === 1 && rank === 1 ? 1 : 0,
      };
    });

    const flags: string[] = [];
    if (rank === 1) flags.push('WINNER');
    if (totalKills > 15) flags.push('HIGH_LETHALITY');
    if (totalDamage > 3000 && rank > 5) flags.push('UNLUCKY');

    const avgSurvival =
      players.reduce((s, p) => s + p.survivalTimeSeconds, 0) / Math.max(1, players.length);
    const avgSurvivalMinutes = avgSurvival / 60;

    matchTeams.push({
      matchId,
      dayId: day,
      teamName,
      rank: rank === 99 ? 0 : rank,
      placementPoints: placementPts,
      killPoints: killPts,
      manualPointsAdjustment: manualPoints,
      totalPoints,
      totalKills,
      totalDamage,
      totalAssists,
      avgSurvivalSeconds: avgSurvival,
      players: derivedPlayers.sort((a, b) => b.damage - a.damage),
      flags,

      teamKillDistribution: calculateStdDev(players.map((p) => p.kills)),
      teamDamageDistribution: calculateStdDev(players.map((p) => p.damage)),
      teamActivePlayerCount: derivedPlayers.filter((p) => p.activeContributionFlag === 1).length,
      teamDeadWeightCount: derivedPlayers.filter((p) => p.deadWeightFlag === 1).length,
      teamDamagePerMinute: safeDivide(totalDamage, avgSurvivalMinutes),
      teamKillsPerMinute: safeDivide(totalKills, avgSurvivalMinutes),
    });
  });

  return matchTeams.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.placementPoints !== a.placementPoints) return b.placementPoints - a.placementPoints;
    return b.totalDamage - a.totalDamage;
  });
};

export const recalculateMatchScores = (
  matches: MatchData[],
  rules: ScoringRules
): MatchData[] => {
  return matches.map((m) => {
    const newTeams = (m.teams || [])
      .map((t) => {
        const placement = rules.rankPoints[t.rank] ?? rules.belowThresholdPoints;
        const kill = t.totalKills * rules.killMultiplier;
        const total = placement + kill + t.manualPointsAdjustment;

        const newPlayers = t.players.map((p) => ({
          ...p,
          playerName: normalizePlayerName(p.playerName, t.teamName),
        }));

        return {
          ...t,
          players: newPlayers,
          placementPoints: placement,
          killPoints: kill,
          totalPoints: total,
        };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.placementPoints !== a.placementPoints) return b.placementPoints - a.placementPoints;
        return b.totalDamage - a.totalDamage;
      });

    return { ...m, teams: newTeams };
  });
};

export const applySlotMapping = (
  teams: TeamMatchStats[],
  slotMap: Record<number, string>
): TeamMatchStats[] => {
  if (!slotMap || Object.keys(slotMap).length === 0) return teams;
  return teams.map((team) => {
    const match = (team.teamName || '').match(/^(?:Team|Slot|#)?[\s-]*(\d+)$/i);
    if (match) {
      const slot = parseInt(match[1], 10);
      if (slotMap[slot]) {
        const newName = slotMap[slot];
        return {
          ...team,
          teamName: newName,
          players: team.players.map((p) => ({
            ...p,
            teamName: newName,
            playerName: normalizePlayerName(p.playerName, newName),
          })),
        };
      }
    }
    return team;
  });
};
