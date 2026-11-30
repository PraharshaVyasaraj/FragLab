import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PlayerDerived, TeamData } from '../../types';

type VisualizerEntity = PlayerDerived | TeamData;

interface RadarVisualizerProps {
  selectedEntity: VisualizerEntity | null;
  compareEntity: VisualizerEntity | null;
  entityType: 'players' | 'teams';
}

const getEntityName = (entity: VisualizerEntity | null): string => {
  if (!entity) return '';
  return 'playerName' in entity ? entity.playerName : entity.name;
};

const getTeamKillsPerMinute = (team: TeamData | null): number => {
  if (!team) return 0;
  const totalMinutes = team.avgSurvivalTime * Math.max(1, team.matchesPlayed);
  return totalMinutes > 0 ? team.totalFinishes / totalMinutes : 0;
};

export const RadarVisualizer: React.FC<RadarVisualizerProps> = ({ selectedEntity, compareEntity, entityType }) => {
  if (!selectedEntity) return null;

  let radarData: Array<{ subject: string; A: number; B: number; fullMark: number }> = [];
  if (entityType === 'players' && 'playerName' in selectedEntity) {
    const comparePlayer = compareEntity && 'playerName' in compareEntity ? compareEntity : null;
    radarData = [
      { subject: 'Lethality', A: selectedEntity.killEfficiencyRating || 0, B: comparePlayer?.killEfficiencyRating || 0, fullMark: 1000 },
      { subject: 'Survival', A: (selectedEntity.survivalPercentile || 0) * 100, B: (comparePlayer?.survivalPercentile || 0) * 100, fullMark: 100 },
      { subject: 'Carry', A: (selectedEntity.killShare || 0) * 100, B: (comparePlayer?.killShare || 0) * 100, fullMark: 100 },
      { subject: 'Aggression', A: selectedEntity.aggressionIndex || 0, B: comparePlayer?.aggressionIndex || 0, fullMark: 100 },
      { subject: 'Support', A: selectedEntity.supportRating || 0, B: comparePlayer?.supportRating || 0, fullMark: 100 },
    ];
  } else if (!('playerName' in selectedEntity)) {
    const compareTeam = compareEntity && !('playerName' in compareEntity) ? compareEntity : null;
    radarData = [
      { subject: 'Lethality', A: getTeamKillsPerMinute(selectedEntity), B: getTeamKillsPerMinute(compareTeam), fullMark: 5 },
      { subject: 'Consistency', A: 100 - (selectedEntity.placementConsistency || 0) * 5, B: 100 - (compareTeam?.placementConsistency || 0) * 5, fullMark: 100 },
      { subject: 'Conversion', A: Math.min(100, selectedEntity.conversionRate || 0), B: Math.min(100, compareTeam?.conversionRate || 0), fullMark: 100 },
      { subject: 'Aggression', A: selectedEntity.aggressionIndex || 0, B: compareTeam?.aggressionIndex || 0, fullMark: 100 },
      { subject: 'Efficiency', A: selectedEntity.efficiencyRating || 0, B: compareTeam?.efficiencyRating || 0, fullMark: 100 },
    ];
  }

  const primaryName = getEntityName(selectedEntity);
  const compareName = getEntityName(compareEntity);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
          <PolarGrid stroke="#333" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 10 }} />
          <Radar name={primaryName} dataKey="A" stroke="#00ff00" fill="#00ff00" fillOpacity={0.3} />
          {compareEntity && (
            <Radar name={compareName} dataKey="B" stroke="#ff3333" fill="#ff3333" fillOpacity={0.3} />
          )}
          <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
          {compareEntity && <Legend wrapperStyle={{ fontSize: '10px' }} />}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

interface TrendVisualizerProps {
  selectedEntity: VisualizerEntity | null;
  compareEntity: VisualizerEntity | null;
  entityType: 'players' | 'teams';
}

export const TrendVisualizer: React.FC<TrendVisualizerProps> = ({ selectedEntity, compareEntity, entityType }) => {
  if (!selectedEntity || !selectedEntity.history) return null;

  let chartData: Array<Record<string, string | number | null>> = [];
  const primaryName = getEntityName(selectedEntity);
  const compareName = getEntityName(compareEntity);

  if (entityType === 'players' && 'playerName' in selectedEntity) {
    const comparePlayer = compareEntity && 'playerName' in compareEntity ? compareEntity : null;
    const allMatches = new Set<string>();
    selectedEntity.history.forEach(h => allMatches.add(h.matchId));
    if (comparePlayer?.history) {
      comparePlayer.history.forEach(h => allMatches.add(h.matchId));
    }

    chartData = Array.from(allMatches).map((matchId, idx) => {
      const aHist = selectedEntity.history.find(h => h.matchId === matchId);
      const bHist = comparePlayer?.history?.find(h => h.matchId === matchId);
      return {
        name: `M${idx + 1}`,
        [primaryName]: aHist ? aHist.impact : null,
        ...(comparePlayer ? { [compareName]: bHist ? bHist.impact : null } : {})
      };
    });
  } else if (!('playerName' in selectedEntity)) {
    const compareTeam = compareEntity && !('playerName' in compareEntity) ? compareEntity : null;
    const allMatches = new Set<string>();
    selectedEntity.history.forEach(h => allMatches.add(h.matchId));
    if (compareTeam?.history) {
      compareTeam.history.forEach(h => allMatches.add(h.matchId));
    }

    chartData = Array.from(allMatches).map((matchId, idx) => {
      const aHist = selectedEntity.history.find(h => h.matchId === matchId);
      const bHist = compareTeam?.history?.find(h => h.matchId === matchId);
      return {
        name: `M${idx + 1}`,
        [primaryName]: aHist ? aHist.points : null,
        ...(compareTeam ? { [compareName]: bHist ? bHist.points : null } : {})
      };
    });
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis dataKey="name" stroke="#888" fontSize={10} />
          <YAxis stroke="#888" fontSize={10} />
          <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
          <Legend wrapperStyle={{ fontSize: '10px' }} />
          <Line type="monotone" dataKey={primaryName} stroke="#00ff00" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          {compareEntity && (
            <Line type="monotone" dataKey={compareName} stroke="#ff3333" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
