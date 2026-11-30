
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { PlayerDerived, ScoringRules, TeamData } from '../types';
import { Trophy, Crosshair, LayoutGrid, Table as TableIcon, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Minus, Copy, MessageSquare, Check, Download, Loader2, Layers } from 'lucide-react';
import { toPng } from 'html-to-image';
import { useFeedback } from './FeedbackProvider';

interface PointsTableProps {
  data: TeamData[];
  onTeamClick?: (team: TeamData) => void;
  onPlayerClick?: (player: PlayerDerived) => void;
  scoringRules?: ScoringRules;
  onOpenStudio?: () => void;
}

const TrendIcon = ({ trend }: { trend: TeamData['trend'] }) => {
    if (trend === 'RISING') return <TrendingUp className="w-4 h-4 text-tactical-green" />;
    if (trend === 'FALLING') return <TrendingDown className="w-4 h-4 text-tactical-red" />;
    return <Minus className="w-4 h-4 text-tactical-gray" />;
};

const SquadCard: React.FC<{ 
  team: TeamData; 
  displayRank: number; 
  onTeamClick?: (t: TeamData) => void; 
  onPlayerClick?: (p: PlayerDerived) => void;
  scoringRules?: ScoringRules;
}> = ({ team, displayRank, onTeamClick, onPlayerClick, scoringRules }) => {
  const activeMetrics = scoringRules?.activeMetrics || { kills: true, assists: true, damage: true, time: true };
  const showDamage = activeMetrics.damage ?? true;
  
  return (
    <div className={`bg-[#111114] rounded-sm border mb-4 overflow-hidden transition-colors hover:border-white/25 ${displayRank === 1 ? 'border-white/30' : 'border-white/10'}`}>
      <div className={`px-4 sm:px-6 py-3 sm:py-4 flex flex-col md:flex-row items-center gap-4 sm:gap-6 ${displayRank === 1 ? 'bg-white/[0.03]' : ''}`}>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-sm font-display text-base sm:text-lg font-bold tabular-nums ${displayRank === 1 ? 'bg-white text-black' : 'bg-white/5 text-zinc-300'}`}>
            #{displayRank}
          </div>
          <div 
            onClick={() => onTeamClick?.(team)} 
            className="cursor-pointer group"
          >
            <h3 className="font-bold text-white text-base sm:text-lg flex items-center gap-2.5 group-hover:text-tactical-red transition-colors">
              {team.name}
              <span className="inline-flex items-center" title={`Recent Trend: ${team.trend}`}>
                 <TrendIcon trend={team.trend} />
              </span>
            </h3>
            {team.flags.length > 0 && (
              <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                {team.flags.join(' · ')}
              </p>
            )}
            <div className="flex gap-3 text-xs font-mono text-zinc-400 mt-1.5 tabular-nums">
              <span className="flex items-center gap-1 text-white">
                <Crosshair className="w-3 h-3" /> {team.killPoints} KP
              </span>
              <span className="flex items-center gap-1">
                <Trophy className="w-3 h-3" /> {team.placementPoints} PP
              </span>
              <span>
                L5 Avg: {team.rollingAvgPoints?.toFixed(1) || 0}
              </span>
            </div>
          </div>
        </div>

        {showDamage && (
          <div className="flex-1 w-full md:w-auto grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 px-0 sm:px-4 border-l-0 sm:border-l sm:border-r border-tactical-gray/30 my-2 sm:mx-4">
            <div className="flex flex-col justify-center gap-1">
              <div className="flex justify-between text-[10px] uppercase font-bold text-tactical-light tracking-wider">
                  <span>Aggression</span>
                  <span className="text-white">{team.aggressionIndex?.toFixed(0) || 0}</span>
              </div>
              <div className="h-1.5 bg-black rounded-full overflow-hidden flex">
                  <div 
                      className="h-full bg-tactical-red transition-all duration-500" 
                      style={{ width: `${Math.min(100, team.aggressionIndex || 0)}%` }} 
                  />
              </div>
            </div>
            <div className="flex flex-col justify-center gap-1">
              <div className="flex justify-between text-[10px] uppercase font-bold text-tactical-light tracking-wider">
                  <span>Efficiency</span>
                  <span className="text-white">{team.efficiencyRating?.toFixed(0) || 0}</span>
              </div>
              <div className="h-1.5 bg-black rounded-full overflow-hidden flex">
                  <div 
                      className="h-full bg-tactical-green transition-all duration-500" 
                      style={{ width: `${Math.min(100, (team.efficiencyRating || 0) / 30 * 100)}%` }} 
                  />
              </div>
            </div>
          </div>
        )}

        <div className="text-right min-w-[60px] sm:min-w-[80px] w-full sm:w-auto flex sm:flex-col justify-between sm:justify-center items-center sm:items-end border-t sm:border-t-0 border-tactical-gray/30 pt-2 sm:pt-0">
          <span className="text-[10px] text-tactical-light uppercase tracking-widest sm:hidden">Total Points</span>
          <div>
            <span className="block text-xl sm:text-2xl font-bold font-mono text-white">{team.totalPoints}</span>
            <span className="hidden sm:block text-[10px] text-tactical-light uppercase tracking-widest text-right">PTS</span>
          </div>
        </div>
      </div>

      <div className="border-t border-tactical-gray/50 p-4 bg-black/20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {team.players.map((player, idx) => (
            <PlayerStats key={`${team.name}-${player.playerName}-${idx}`} player={player} onClick={() => onPlayerClick?.(player)} scoringRules={scoringRules} />
          ))}
        </div>
      </div>
    </div>
  );
};

const PlayerStats: React.FC<{ player: PlayerDerived; onClick?: () => void; scoringRules?: ScoringRules }> = ({ player, onClick, scoringRules }) => {
  const activeMetrics = scoringRules?.activeMetrics || { kills: true, assists: true, damage: true, time: true };
  const showDamage = activeMetrics.damage ?? true;

  let borderClass = 'border-tactical-gray';
  let badgeClass = '';
  let badgeText = '';

  if (player.carryClass === 'SYSTEM_COLLAPSE') {
      borderClass = 'border-tactical-red';
      badgeClass = 'bg-tactical-red text-white';
      badgeText = 'CRITICAL';
  } else if (player.carryClass === 'HARD_CARRY') {
      borderClass = 'border-white';
      badgeClass = 'bg-white text-black';
      badgeText = 'HARD CARRY';
  } else if (player.carryClass === 'PRIMARY') {
      borderClass = 'border-tactical-light';
  }

  const zVal = player.zScoreDamage;
  const zColor = zVal > 1.5 ? 'text-tactical-green' : zVal < -1 ? 'text-tactical-red' : 'text-tactical-light';

  return (
    <div 
        onClick={onClick}
        className={`p-3 rounded-sm border text-sm relative group transition-all bg-black ${borderClass} ${player.isOutlier ? 'opacity-50' : ''} cursor-pointer hover:bg-white/5`}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="font-bold text-tactical-light truncate pr-2 group-hover:text-white transition-colors">{player.playerName}</span>
        {badgeText && (
            <span className={`absolute -top-2 -right-1 text-[9px] px-1.5 py-0.5 rounded-sm shadow-sm font-bold tracking-tighter ${badgeClass}`}>
                {badgeText}
            </span>
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-xs font-mono text-tactical-light">
          {showDamage && (
            <div className="flex items-center justify-between">
                <span>DMG</span>
                <span className={`font-bold ${player.damage > 1500 ? 'text-white' : ''}`}>{player.damage.toLocaleString()}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
              <span>KILLS</span>
              <span className={player.finishes > 3 ? 'text-white font-bold' : ''}>{player.finishes}</span>
          </div>
          {showDamage && (
            <>
              <div className="flex items-center justify-between mt-1 pt-1 border-t border-tactical-gray/30">
                  <span className="text-[10px] opacity-70">Z-SCR</span>
                  <span className={`text-[10px] font-bold ${zColor}`}>{zVal > 0 ? '+' : ''}{zVal.toFixed(2)}σ</span>
              </div>
              <div className="flex items-center justify-between mt-1 pt-1 border-t border-tactical-gray/30">
                  <span className="text-[10px] opacity-70">SHARE</span>
                  <span className="text-[10px]">{player.damageShare.toFixed(0)}%</span>
              </div>
            </>
          )}
      </div>
    </div>
  );
};

type SortKey = keyof TeamData | 'wwcd' | 'avgPts' | 'avgDmg' | 'displayRank' | 'rollingAvgPoints' | 'efficiencyRating';
type SortDirection = 'asc' | 'desc';

interface TableRowData extends TeamData {
  displayRank: number;
}

const StandingsTable: React.FC<{ 
  data: TableRowData[]; 
  onTeamClick?: (t: TeamData) => void;
  scoringRules?: ScoringRules;
}> = ({ data, onTeamClick, scoringRules }) => {
  const activeMetrics = scoringRules?.activeMetrics || { kills: true, assists: true, damage: true, time: true };
  const showDamage = activeMetrics.damage ?? true;
  
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'displayRank', direction: 'asc' });

  const getWWCD = (team: TeamData) => team.history?.filter(h => h.rank === 1).length || 0;

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortConfig.key) {
        case 'wwcd':
          aValue = getWWCD(a);
          bValue = getWWCD(b);
          break;
        case 'avgPts':
          aValue = a.totalPoints / (a.matchesPlayed || 1);
          bValue = b.totalPoints / (b.matchesPlayed || 1);
          break;
        case 'avgDmg':
          aValue = a.totalDamage / (a.matchesPlayed || 1);
          bValue = b.totalDamage / (b.matchesPlayed || 1);
          break;
        default: {
          const rawA = a[sortConfig.key as keyof TableRowData];
          const rawB = b[sortConfig.key as keyof TableRowData];
          aValue = typeof rawA === 'string' || typeof rawA === 'number' ? rawA : 0;
          bValue = typeof rawB === 'string' || typeof rawB === 'number' ? rawB : 0;
        }
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  const handleSort = (key: SortKey) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortConfig.key !== col) return <ChevronDown className="w-3 h-3 opacity-20 group-hover:opacity-50" />;
    return sortConfig.direction === 'asc' 
      ? <ChevronUp className="w-3 h-3 text-tactical-red" /> 
      : <ChevronDown className="w-3 h-3 text-tactical-red" />;
  };

  const HeaderCell = ({ label, sortKey, align = 'center', className = '' }: { label: string, sortKey: SortKey, align?: 'left'|'center'|'right', className?: string }) => (
    <th 
      className={`px-4 py-3 cursor-pointer group hover:bg-white/5 transition-colors uppercase font-bold text-[10px] tracking-wider text-tactical-light ${className}`}
      onClick={() => handleSort(sortKey)}
    >
      <div className={`flex items-center gap-1 ${align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}`}>
        {label} <SortIcon col={sortKey} />
      </div>
    </th>
  );

  return (
    <div className="relative">
      <div className="overflow-x-auto bg-[#111114] border border-white/10 rounded-sm">
        <table className="w-full text-sm">
          <thead className="bg-black/60 border-b border-white/10">
            <tr>
              <HeaderCell label="Rank" sortKey="displayRank" align="left" className="w-16" />
              <HeaderCell label="Team" sortKey="name" align="left" />
              <HeaderCell label="Trend" sortKey="trend" />
              <HeaderCell label="M" sortKey="matchesPlayed" />
              <HeaderCell label="WWCD" sortKey="wwcd" />
              <HeaderCell label="Avg Pts (L5)" sortKey="rollingAvgPoints" className="hidden lg:table-cell" />
              <HeaderCell label="Place Pts" sortKey="placementPoints" />
              <HeaderCell label="Kill Pts" sortKey="killPoints" />
              <HeaderCell label="Total Pts" sortKey="totalPoints" className="text-white bg-white/[0.04]" />
              {showDamage && <HeaderCell label="Avg Dmg" sortKey="avgDmg" className="hidden md:table-cell" />}
              {showDamage && <HeaderCell label="Eff. Rating" sortKey="efficiencyRating" className="hidden sm:table-cell" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 tabular-nums">
            {sortedData.map((team, tIdx) => {
               const wwcd = getWWCD(team);
               return (
                <tr 
                  key={`${team.name}-${tIdx}`} 
                  className="hover:bg-white/[0.04] transition-colors font-mono cursor-pointer"
                  onClick={() => onTeamClick?.(team)}
                >
                  <td className="px-4 py-3 text-white font-bold">
                    <div className={`w-8 h-8 flex items-center justify-center rounded-sm text-xs ${team.displayRank <= 3 ? 'bg-tactical-red text-white' : 'bg-white/5 text-zinc-400'}`}>
                      #{team.displayRank}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                      <div className="font-sans font-semibold text-white flex items-center gap-2">
                          {team.name}
                      </div>
                  </td>
                  <td className="px-4 py-3 text-center"><div className="flex justify-center"><TrendIcon trend={team.trend} /></div></td>
                  <td className="px-4 py-3 text-center text-zinc-300">{team.matchesPlayed}</td>
                  <td className="px-4 py-3 text-center text-white font-bold">{wwcd > 0 ? wwcd : '-'}</td>
                  <td className="px-4 py-3 text-center text-zinc-400 hidden lg:table-cell">{team.rollingAvgPoints?.toFixed(1) || '-'}</td>
                  <td className="px-4 py-3 text-center text-zinc-300 font-semibold">{team.placementPoints}</td>
                  <td className="px-4 py-3 text-center text-zinc-300">{team.killPoints}</td>
                  <td className="px-4 py-3 text-center text-white font-bold text-base bg-white/[0.03]">{team.totalPoints}</td>
                  {showDamage && <td className="px-4 py-3 text-center text-zinc-400 hidden md:table-cell">{(team.totalDamage / (team.matchesPlayed || 1)).toFixed(0)}</td>}
                  {showDamage && <td className="px-4 py-3 text-center text-zinc-400 hidden sm:table-cell">{team.efficiencyRating?.toFixed(0) || '-'}</td>}
                </tr>
               );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};


const PointsTable: React.FC<PointsTableProps> = ({ data, onTeamClick, onPlayerClick, scoringRules, onOpenStudio }) => {
  const { showToast } = useFeedback();
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setViewMode('cards');
    }
  }, []);
  const tableRef = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'discord' | 'whatsapp' | 'snapshot'>('idle');
  const [isSnapshotting, setIsSnapshotting] = useState(false);

  const processedData: TableRowData[] = useMemo(() => (data || []).map((team, index) => ({
    ...team,
    displayRank: index + 1
  })), [data]);

  if (!data || data.length === 0) return null;

  const handleDiscordCopy = async () => {
    const header = `RANK   TEAM                PTS    PLACE  KILLS   WWCD`;
    const rows = processedData.map(t => {
        const rank = `#${t.displayRank}`.padEnd(7);
        const team = t.name.length > 18 ? t.name.substring(0, 16) + '..' : t.name.padEnd(20);
        const pts = t.totalPoints.toString().padEnd(7);
        const place = t.placementPoints.toString().padEnd(7);
        const kills = t.totalFinishes.toString().padEnd(8);
        const wwcd = t.history?.filter(h => h.rank === 1).length.toString() || '0';
        return `${rank}${team}${pts}${place}${kills}${wwcd}`;
    });
    const content = `\`\`\`\n${header}\n${rows.join('\n')}\n\`\`\``;

    try {
      await navigator.clipboard.writeText(content);
      setCopyStatus('discord');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      showToast('Clipboard write permission denied.', 'error');
    }
  };

  const handleWhatsAppCopy = async () => {
    const rows = processedData.slice(0, 15).map(t => {
        const emoji = t.displayRank === 1 ? '🥇' : t.displayRank === 2 ? '🥈' : t.displayRank === 3 ? '🥉' : `#${t.displayRank}`;
        const wwcd = t.history?.filter(h => h.rank === 1).length || 0;
        const wwcdStr = wwcd > 0 ? ` [${wwcd} WWCD]` : '';
        return `*${emoji} ${t.name}* - ${t.totalPoints} pts (${t.placementPoints} Place, ${t.totalFinishes} Kills)${wwcdStr}`;
    });
    const content = `*TOURNAMENT STANDINGS*\n\n${rows.join('\n')}\n\n_Generated by FragLab_`;

    try {
      await navigator.clipboard.writeText(content);
      setCopyStatus('whatsapp');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      showToast('Clipboard write permission denied.', 'error');
    }
  };

  const handleDirectDownload = async () => {
      if (!tableRef.current) return;
      setIsSnapshotting(true);
      try {
          const dataUrl = await toPng(tableRef.current, { backgroundColor: '#09090b', pixelRatio: 2 });
          const link = document.createElement('a');
          link.download = `standings_${Date.now()}.png`;
          link.href = dataUrl;
          link.click();
          setCopyStatus('snapshot');
          setTimeout(() => setCopyStatus('idle'), 2000);
      } catch (e) {
          console.error(e);
      } finally {
          setIsSnapshotting(false);
      }
  };

  return (
    <div className="space-y-6 bg-[#111114]/60 border border-white/10 p-4 sm:p-6 rounded-sm">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 tracking-tight">
             <Trophy className="w-4 h-4 text-amber-400" /> Tournament Standings
          </h2>
          <p className="text-xs font-mono text-zinc-400 mt-1 tabular-nums">
            {data.length} Squads · Cumulative Aggregation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
             <div className="flex items-center bg-black/50 border border-tactical-gray/50 rounded-sm p-1">
                 <button 
                    onClick={handleDiscordCopy}
                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase hover:bg-white/10 rounded-sm transition-colors text-indigo-400"
                    title="Copy for Discord (Code Block)"
                 >
                    {copyStatus === 'discord' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Discord
                 </button>
                 <div className="w-px h-3 bg-tactical-gray mx-1"></div>
                 <button 
                    onClick={handleWhatsAppCopy}
                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase hover:bg-white/10 rounded-sm transition-colors text-green-400"
                    title="Copy for WhatsApp (Formatted)"
                 >
                    {copyStatus === 'whatsapp' ? <Check className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />} WA
                 </button>
                 <div className="w-px h-3 bg-tactical-gray mx-1"></div>
                 <button 
                    onClick={handleDirectDownload}
                    disabled={isSnapshotting}
                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase hover:bg-white/10 rounded-sm transition-colors text-white"
                    title="Download PNG Snapshot"
                 >
                    {isSnapshotting ? <Loader2 className="w-3 h-3 animate-spin"/> : copyStatus === 'snapshot' ? <Check className="w-3 h-3 text-green-500" /> : <Download className="w-3 h-3" />}
                 </button>
                 {onOpenStudio && (
                   <>
                     <div className="w-px h-3 bg-tactical-gray mx-1"></div>
                     <button
                       type="button"
                       onClick={onOpenStudio}
                       className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase hover:bg-white/10 rounded-sm transition-colors text-zinc-200"
                       title="Open Standings in Graphic Studio"
                     >
                       <Layers className="w-3 h-3" /> Studio
                     </button>
                   </>
                 )}
             </div>

            <div className="flex bg-black p-1 rounded-sm border border-tactical-gray">
                <button 
                    onClick={() => setViewMode('table')}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase rounded-sm transition-all ${viewMode === 'table' ? 'bg-tactical-white text-black shadow-sm' : 'text-tactical-light hover:text-white'}`}
                >
                    <TableIcon className="w-3 h-3" /> Table View
                </button>
                <button 
                    onClick={() => setViewMode('cards')}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase rounded-sm transition-all ${viewMode === 'cards' ? 'bg-tactical-white text-black shadow-sm' : 'text-tactical-light hover:text-white'}`}
                >
                    <LayoutGrid className="w-3 h-3" /> Detailed Cards
                </button>
            </div>
        </div>
      </div>
      
      <div id="points-table" className="animate-in fade-in duration-500 p-2 bg-tactical-black" ref={tableRef}>
        {viewMode === 'table' ? (
           <StandingsTable data={processedData} onTeamClick={onTeamClick} scoringRules={scoringRules} />
        ) : (
          <div className="space-y-4">
            {processedData.map((team, tIdx) => (
              <SquadCard 
                key={`${team.name}-${tIdx}`} 
                team={team} 
                displayRank={team.displayRank} 
                onTeamClick={onTeamClick}
                onPlayerClick={onPlayerClick}
                scoringRules={scoringRules}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(PointsTable);
