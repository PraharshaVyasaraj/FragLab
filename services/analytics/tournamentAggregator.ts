import {
  MatchData,
  PlayerDerived,
  PlayerHistoryEntry,
  RegistryConfig,
  TeamData,
} from '../../types';
import { calculateStdDev, safeDivide } from './playerIdentity';

interface PlayerAccumulator {
  raw: PlayerDerived;
  matches: number;
  totalDmg: number;
  totalKills: number;
  totalAssists: number;
  totalSurvival: number;
  totalImpact: number;
  totalClutch: number;
  totalSupport: number;
  totalSurvivalPercentile: number;
  totalSoloCarryProxy: number;
  totalSurvivalLead: number;
  history: PlayerHistoryEntry[];
}

export type GlobalRegistryPlayer = PlayerDerived & {
  teamsPlayed: string[];
};

export const aggregateTournamentStats = (
  matches: MatchData[],
  registry?: RegistryConfig
): TeamData[] => {
  const teamMap = new Map<string, TeamData>();
  const teamPlayersMap = new Map<string, Map<string, PlayerAccumulator>>();
  const teamMatchDamages = new Map<string, number[]>();

  matches.forEach((match) => {
    if (!match.teams) return;
    match.teams.forEach((team) => {
      const rawName = team.teamName || 'Unknown Team';
      const masterName = registry?.aliases[rawName] || rawName;
      const key = masterName.toLowerCase().trim();

      if (!teamMap.has(key)) {
        teamMap.set(key, {
          rank: 99,
          name: masterName,
          totalPoints: 0,
          killPoints: 0,
          placementPoints: 0,
          manualPointsAdjustment: 0,
          totalDamage: 0,
          totalFinishes: 0,
          matchesPlayed: 0,
          avgSurvivalTime: 0,
          avgPlacement: 0,
          aggressionIndex: 0,
          efficiencyRating: 0,
          conversionRate: 0,
          lobbyShare: 0,
          teamClutchScore: 0,
          teamSupportScore: 0,
          damageVariance: 0,
          isWinner: false,
          flags: [],
          players: [],
          history: [],
          rollingAvgPoints: 0,
          trend: 'STABLE',
        });
        teamPlayersMap.set(key, new Map<string, PlayerAccumulator>());
        teamMatchDamages.set(key, []);
      }

      const agg = teamMap.get(key)!;
      agg.totalPoints += team.totalPoints;
      agg.killPoints += team.killPoints;
      agg.placementPoints += team.placementPoints;
      agg.manualPointsAdjustment += team.manualPointsAdjustment;

      agg.totalDamage += team.totalDamage;
      agg.totalFinishes += team.totalKills;
      agg.matchesPlayed += 1;
      teamMatchDamages.get(key)!.push(team.totalDamage);

      agg.avgSurvivalTime += team.avgSurvivalSeconds / 60;
      agg.avgPlacement += team.rank;

      agg.history.push({
        matchId: match.id,
        day: match.day,
        points: team.totalPoints,
        rank: team.rank,
      });

      const rosterMap = teamPlayersMap.get(key)!;
      if (team.players) {
        team.players.forEach((p) => {
          const safePlayerName = p.playerName || 'Unknown Player';
          const pKey = safePlayerName.toLowerCase().trim();

          if (!rosterMap.has(pKey)) {
            rosterMap.set(pKey, {
              raw: {
                ...p,
                teamName: masterName,
                history: p.history ? p.history.map((h) => ({ ...h })) : [],
                performanceTrend: p.performanceTrend ? [...p.performanceTrend] : [],
              },
              matches: 0,
              totalDmg: 0,
              totalKills: 0,
              totalAssists: 0,
              totalSurvival: 0,
              totalImpact: 0,
              totalClutch: 0,
              totalSupport: 0,
              totalSurvivalPercentile: 0,
              totalSoloCarryProxy: 0,
              totalSurvivalLead: 0,
              history: [],
            });
          }

          const pAgg = rosterMap.get(pKey)!;
          pAgg.matches += 1;
          pAgg.totalDmg += p.damage;
          pAgg.totalKills += p.kills;
          pAgg.totalAssists += p.assists;
          pAgg.totalSurvival += p.survivalTimeSeconds;
          pAgg.totalImpact += p.impactScore;
          pAgg.totalClutch += p.clutchRating || 0;
          pAgg.totalSupport += p.supportRating || 0;
          pAgg.totalSurvivalPercentile += p.survivalPercentile || 0;
          pAgg.totalSoloCarryProxy += p.soloCarryProxy || 0;
          pAgg.totalSurvivalLead += p.survivalLead || 0;
          if (p.history && p.history[0]) {
            pAgg.history.push({ ...p.history[0] });
          }
        });
      }
    });
  });

  const totalLobbyDamage = Array.from(teamMap.values()).reduce(
    (sum, t) => sum + t.totalDamage,
    0
  );

  const finalTeams = Array.from(teamMap.entries()).map(([teamKey, team]) => {
    const rosterEntries = Array.from(teamPlayersMap.get(teamKey)?.values() || []);
    const rosterCount = Math.max(1, rosterEntries.length);

    const roster: PlayerDerived[] = rosterEntries.map((pData) => {
      const sortedHistory = [...pData.history].sort((a, b) => a.day - b.day);
      const minutes = pData.totalSurvival / 60;
      const matchesPlayed = pData.matches;
      const damage = pData.totalDmg;
      const kills = pData.totalKills;
      const assists = pData.totalAssists;
      const impactScore = pData.totalImpact;

      const impacts = sortedHistory.map((h) => h.impact);
      const avgImpact = safeDivide(impactScore, matchesPlayed);
      const variance =
        impacts.reduce((s, i) => s + Math.pow(i - avgImpact, 2), 0) /
        Math.max(1, impacts.length);

      return {
        ...pData.raw,
        damage,
        kills,
        finishes: kills,
        assists,
        survivalTimeSeconds: pData.totalSurvival,
        impactScore,
        playTimeMinutes: minutes,
        damageShare: team.totalDamage > 0 ? (damage / team.totalDamage) * 100 : 0,
        history: sortedHistory,
        performanceTrend: impacts,
        matchesPlayed,
        killsPerMatch: safeDivide(kills, matchesPlayed),
        kpm: matchesPlayed > 0 ? kills / matchesPlayed : 0,
        dpk: kills > 0 ? damage / kills : damage,
        clutchRating: safeDivide(pData.totalClutch, matchesPlayed),
        supportRating: safeDivide(pData.totalSupport, matchesPlayed),
        survivalPercentile: safeDivide(pData.totalSurvivalPercentile, matchesPlayed),
        soloCarryProxy: safeDivide(pData.totalSoloCarryProxy, matchesPlayed),
        survivalLead: safeDivide(pData.totalSurvivalLead, matchesPlayed),
        avgPlacement: safeDivide(team.avgPlacement, team.matchesPlayed),
        assistsPerMinute: safeDivide(assists, minutes),
        damagePerKill: safeDivide(damage, Math.max(kills, 1)),
        killAssistCombined: kills + assists,
        avgKillsPerMatch: safeDivide(kills, matchesPlayed),
        avgDamagePerMatch: safeDivide(damage, matchesPlayed),
        avgAssistsPerMatch: safeDivide(assists, matchesPlayed),
        killToAssistRatio: safeDivide(kills, Math.max(assists, 1)),
        combatScore: impactScore,
        efficiencyScore: safeDivide(impactScore, minutes),
        aggressionIndex: safeDivide(damage + kills * 50, minutes),
        killEfficiencyRating: safeDivide(kills, Math.max(damage, 1)) * 1000,
        contributionRate: safeDivide(kills + assists + damage / 200, minutes),
        impactPerMinute: safeDivide(impactScore, minutes),
        killShare: safeDivide(kills, Math.max(team.totalFinishes, 1)),
        killAboveTeamAvg: kills - safeDivide(team.totalFinishes, rosterCount),
        damageAboveTeamAvg: damage - safeDivide(team.totalDamage, rosterCount),
        boomOrBustIndex: Math.sqrt(variance),
      };
    });

    const adjustment = registry?.adjustments[team.name] || 0;
    const manualPointsAdjustment = team.manualPointsAdjustment + adjustment;
    const totalPoints = team.totalPoints + adjustment;

    const avgSurvival =
      team.matchesPlayed > 0 ? team.avgSurvivalTime / team.matchesPlayed : 0;
    const conversion =
      team.totalFinishes > 0 ? team.totalDamage / team.totalFinishes : team.totalDamage;
    const lobbyShare = totalLobbyDamage > 0 ? (team.totalDamage / totalLobbyDamage) * 100 : 0;
    const efficiency = team.totalDamage > 0 ? (totalPoints / team.totalDamage) * 1000 : 0;

    const teamClutchScore =
      roster.reduce((sum, p) => sum + (p.clutchRating || 0), 0) /
      Math.max(1, roster.length);
    const teamSupportScore =
      roster.reduce((sum, p) => sum + (p.supportRating || 0), 0) /
      Math.max(1, roster.length);

    const totalMinutesPlayed = Math.max(1, team.avgSurvivalTime);
    const combatScore = team.totalDamage + team.totalFinishes * 50;
    const rawAggression = combatScore / totalMinutesPlayed;

    const sortedTeamHistory = [...team.history].sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      return a.matchId.localeCompare(b.matchId);
    });
    const recent = sortedTeamHistory.slice(-5);
    const rollingAvg =
      recent.reduce((s, h) => s + h.points, 0) / Math.max(1, recent.length);
    let trend: 'STABLE' | 'RISING' | 'FALLING' = 'STABLE';
    if (recent.length > 1) {
      if (recent[recent.length - 1].points > rollingAvg * 1.15) trend = 'RISING';
      else if (recent[recent.length - 1].points < rollingAvg * 0.85) trend = 'FALLING';
    }

    const flags: string[] = [];
    if (team.totalFinishes > team.matchesPlayed * 8) flags.push('AGGRESSIVE');
    if (conversion > 500) flags.push('LOW_LETHALITY');
    if (sortedTeamHistory.some((h) => h.rank === 1)) flags.push('WINNER');
    if (adjustment !== 0) flags.push('ADMIN_ADJUST');

    const pointsHistory = sortedTeamHistory.map((h) => h.points);
    const rankHistory = sortedTeamHistory.map((h) => h.rank);
    const avgPoints = safeDivide(totalPoints, team.matchesPlayed);

    return {
      ...team,
      manualPointsAdjustment,
      totalPoints,
      history: sortedTeamHistory,
      avgSurvivalTime: avgSurvival,
      conversionRate: conversion,
      lobbyShare,
      efficiencyRating: efficiency,
      teamClutchScore,
      teamSupportScore,
      aggressionIndex: rawAggression,
      damageVariance: calculateStdDev(teamMatchDamages.get(teamKey) || []),
      rollingAvgPoints: rollingAvg,
      trend,
      players: roster.sort((a, b) => b.damage - a.damage),
      flags,
      pointsPerMatch: avgPoints,
      avgPlacement: safeDivide(team.avgPlacement, team.matchesPlayed),
      placementConsistency: calculateStdDev(rankHistory),
      pointsConsistency: calculateStdDev(pointsHistory),
      boomOrBustIndex: safeDivide(
        Math.max(...pointsHistory, 0) - Math.min(...pointsHistory, 0),
        Math.max(avgPoints, 1)
      ),
      winRate: safeDivide(rankHistory.filter((r) => r === 1).length, team.matchesPlayed),
      top3Rate: safeDivide(rankHistory.filter((r) => r <= 3).length, team.matchesPlayed),
      top5Rate: safeDivide(rankHistory.filter((r) => r <= 5).length, team.matchesPlayed),
      avgKillPointsPerMatch: safeDivide(team.killPoints, team.matchesPlayed),
      avgPlacementPointsPerMatch: safeDivide(team.placementPoints, team.matchesPlayed),
    };
  });

  const maxAgg = Math.max(...finalTeams.map((t) => t.aggressionIndex)) || 1;
  finalTeams.forEach((t) => {
    t.aggressionIndex = (t.aggressionIndex / maxAgg) * 100;
  });

  finalTeams.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.placementPoints !== a.placementPoints) return b.placementPoints - a.placementPoints;
    return b.totalDamage - a.totalDamage;
  });

  finalTeams.forEach((t, i) => {
    t.rank = i + 1;
  });

  return finalTeams;
};

export const getGlobalPlayerRegistry = (teams: TeamData[]): GlobalRegistryPlayer[] => {
  const registry = new Map<string, GlobalRegistryPlayer>();

  teams.forEach((team) => {
    team.players.forEach((p) => {
      const key = p.playerName.toUpperCase().trim();

      if (!registry.has(key)) {
        registry.set(key, {
          ...p,
          history: p.history ? p.history.map((h) => ({ ...h })) : [],
          performanceTrend: p.performanceTrend ? [...p.performanceTrend] : [],
          teamName: team.name,
          teamsPlayed: [team.name],
        });
      } else {
        const entry = registry.get(key)!;
        entry.damage += p.damage;
        entry.finishes += p.finishes;
        entry.kills = entry.finishes;
        entry.assists = (entry.assists || 0) + (p.assists || 0);
        entry.matchesPlayed += p.matchesPlayed;
        entry.impactScore += p.impactScore;
        entry.playTimeMinutes += p.playTimeMinutes;
        entry.clutchRating = (entry.clutchRating || 0) + (p.clutchRating || 0);
        entry.supportRating = (entry.supportRating || 0) + (p.supportRating || 0);
        entry.survivalPercentile =
          (entry.survivalPercentile || 0) + (p.survivalPercentile || 0);
        entry.soloCarryProxy = (entry.soloCarryProxy || 0) + (p.soloCarryProxy || 0);
        entry.survivalLead = (entry.survivalLead || 0) + (p.survivalLead || 0);

        if (p.history) {
          entry.history = [...entry.history, ...p.history.map((h) => ({ ...h }))].sort(
            (a, b) => a.day - b.day
          );
        }

        if (!entry.teamsPlayed.includes(team.name)) {
          entry.teamsPlayed = [...entry.teamsPlayed, team.name];
        }
        entry.teamName = entry.teamsPlayed.join(' → ');
      }
    });
  });

  const globalPlayers = Array.from(registry.values()).map((p) => {
    const minutes = p.playTimeMinutes;
    const matches = p.matchesPlayed || 1;

    return {
      ...p,
      damagePerMinute: minutes > 0 ? p.damage / minutes : 0,
      killsPerMatch: safeDivide(p.finishes, matches),
      kpm: matches > 0 ? p.finishes / matches : 0,
      dpk: p.finishes > 0 ? p.damage / p.finishes : p.damage,
      performanceTrend: (p.history || []).map((h) => h.impact),
      zScoreDamage: 0,
      zScoreKills: 0,
      clutchRating: p.clutchRating / matches,
      supportRating: p.supportRating / matches,
      survivalPercentile: (p.survivalPercentile || 0) / matches,
      soloCarryProxy: (p.soloCarryProxy || 0) / matches,
      survivalLead: (p.survivalLead || 0) / matches,
      assistsPerMinute: safeDivide(p.assists, minutes),
      damagePerKill: safeDivide(p.damage, Math.max(p.kills, 1)),
      killAssistCombined: p.kills + p.assists,
      avgKillsPerMatch: safeDivide(p.kills, matches),
      avgDamagePerMatch: safeDivide(p.damage, matches),
      avgAssistsPerMatch: safeDivide(p.assists, matches),
      killToAssistRatio: safeDivide(p.kills, Math.max(p.assists, 1)),
      combatScore: p.impactScore,
      efficiencyScore: safeDivide(p.impactScore, minutes),
      aggressionIndex: safeDivide(p.damage + p.kills * 50, minutes),
      killEfficiencyRating: safeDivide(p.kills, Math.max(p.damage, 1)) * 1000,
      contributionRate: safeDivide(p.kills + p.assists + p.damage / 200, minutes),
      impactPerMinute: safeDivide(p.impactScore, minutes),
    };
  });

  const avgImpact =
    globalPlayers.reduce((sum, p) => sum + p.impactScore, 0) /
    Math.max(1, globalPlayers.length);
  const avgDamage =
    globalPlayers.reduce((sum, p) => sum + p.damage, 0) /
    Math.max(1, globalPlayers.length);
  const avgKills =
    globalPlayers.reduce((sum, p) => sum + p.finishes, 0) /
    Math.max(1, globalPlayers.length);

  return globalPlayers.map((p) => {
    let isOutlier = false;
    let outlierReason = '';

    if (p.impactScore > avgImpact * 2.5) {
      isOutlier = true;
      outlierReason = 'Elite Impact';
    } else if (p.damage > avgDamage * 2.5) {
      isOutlier = true;
      outlierReason = 'Heavy Damage';
    } else if (p.finishes > avgKills * 2.5) {
      isOutlier = true;
      outlierReason = 'High Lethality';
    } else if (p.matchesPlayed > 1 && p.impactScore < avgImpact * 0.2) {
      isOutlier = true;
      outlierReason = 'Underperforming';
    }

    return { ...p, isOutlier, outlierReason };
  });
};
