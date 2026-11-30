import { TeamData } from '../../types';

export interface TeamPrediction {
  teamName: string;
  currentPoints: number;
  winProbability: number;
  top3Probability: number;
  projectedPoints: number;
}

export const runMonteCarloSimulation = (
  teams: TeamData[],
  matchesRemaining: number,
  iterations: number = 2000
): TeamPrediction[] => {
  if (matchesRemaining <= 0) {
    return teams.map((t) => ({
      teamName: t.name,
      currentPoints: t.totalPoints,
      winProbability: t.rank === 1 ? 100 : 0,
      top3Probability: t.rank <= 3 ? 100 : 0,
      projectedPoints: t.totalPoints,
    }));
  }

  const results: Record<
    string,
    { wins: number; top3: number; totalProjected: number }
  > = {};
  teams.forEach((t) => {
    results[t.name] = { wins: 0, top3: 0, totalProjected: 0 };
  });

  const teamStats = teams.map((t) => {
    const pointsHistory = t.history.map((h) => h.points);
    const recentWindow =
      pointsHistory.length >= 2 ? pointsHistory.slice(-5) : pointsHistory;
    const avg =
      recentWindow.length > 0
        ? recentWindow.reduce((sum, val) => sum + val, 0) / recentWindow.length
        : 5;
    const variance =
      recentWindow.length > 1
        ? recentWindow.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) /
          recentWindow.length
        : 5;
    const stdDev = Math.sqrt(variance) || 3;

    return { name: t.name, current: t.totalPoints, avg, stdDev };
  });

  for (let i = 0; i < iterations; i++) {
    const simStandings = teamStats.map((t) => {
      let simPoints = t.current;
      for (let m = 0; m < matchesRemaining; m++) {
        const u = 1 - Math.random();
        const v = Math.random();
        const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
        const matchPts = Math.max(0, t.avg + z * t.stdDev);
        simPoints += matchPts;
      }
      return { name: t.name, finalPts: simPoints };
    });

    simStandings.sort((a, b) => b.finalPts - a.finalPts);

    simStandings.forEach((s, rank) => {
      if (rank === 0) results[s.name].wins++;
      if (rank < 3) results[s.name].top3++;
      results[s.name].totalProjected += s.finalPts;
    });
  }

  return Object.keys(results)
    .map((name) => ({
      teamName: name,
      currentPoints: teamStats.find((t) => t.name === name)?.current || 0,
      winProbability: (results[name].wins / iterations) * 100,
      top3Probability: (results[name].top3 / iterations) * 100,
      projectedPoints: results[name].totalProjected / iterations,
    }))
    .sort((a, b) => b.winProbability - a.winProbability);
};

export const calculateHeadToHeadProbability = (
  teamA: TeamData,
  teamB: TeamData,
  iterations: number = 1000
): { probA: number; probB: number } => {
  const getStats = (t: TeamData) => {
    const points = t.history.map((h) => h.points);
    const mean = points.reduce((a, b) => a + b, 0) / Math.max(1, points.length);
    const variance =
      points.length > 1
        ? points.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / points.length
        : 10;
    return { mean: mean || 5, stdDev: Math.sqrt(variance) || 3 };
  };

  const statsA = getStats(teamA);
  const statsB = getStats(teamB);

  let winsA = 0;

  for (let i = 0; i < iterations; i++) {
    const u1 = 1 - Math.random();
    const v1 = Math.random();
    const z1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * v1);
    const scoreA = statsA.mean + z1 * statsA.stdDev;

    const u2 = 1 - Math.random();
    const v2 = Math.random();
    const z2 = Math.sqrt(-2.0 * Math.log(u2)) * Math.cos(2.0 * Math.PI * v2);
    const scoreB = statsB.mean + z2 * statsB.stdDev;

    if (scoreA > scoreB) winsA++;
  }

  const probA = (winsA / iterations) * 100;
  return { probA, probB: 100 - probA };
};
