
import React, { useState, useRef } from 'react';
import { PlayerDerived, TeamData, ScoringRules } from '../types';
import { generatePlayerProfileJSON, generatePlayerHistoryCSV } from '../services/exportEngine';
import { ArrowLeft, Crosshair, Skull, ShieldAlert, Zap, BarChart2, TrendingUp, Activity, History, Download, FileJson, FileSpreadsheet, Loader2, Check, Trophy, Gamepad2, Layers } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell, ReferenceLine, AreaChart, Area, ComposedChart, Line, Brush } from 'recharts';
import { toPng } from 'html-to-image';

interface PlayerProfileProps {
  player: PlayerDerived;
  team: TeamData;
  onBack: () => void;
  scoringRules?: ScoringRules;
  onOpenStudio?: () => void;
}

const PlayerProfile: React.FC<PlayerProfileProps> = ({ player, team, onBack, scoringRules, onOpenStudio }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isSnapshotting, setIsSnapshotting] = useState(false);
  const [snapDone, setSnapDone] = useState(false);
  const activeMetrics = scoringRules?.activeMetrics || { kills: true, assists: true, damage: true, time: true };
  const showDamage = activeMetrics.damage ?? true;
  const showTime = activeMetrics.time ?? true;

  const rosterCount = Math.max(1, team.players.length);
  const avgDmg = team.totalDamage / rosterCount;
  const avgKills = team.totalFinishes / rosterCount;
  const avgKillsPerMatch = avgKills / Math.max(1, team.matchesPlayed);
  const avgTime = team.avgSurvivalTime;
  const teamAvgImpact = Math.max(1, team.totalPoints / rosterCount);
  const playerAvgKills = player.finishes / Math.max(1, player.matchesPlayed);
  const playerAvgSurvival = player.playTimeMinutes / Math.max(1, player.matchesPlayed);

  const wins = player.history?.filter(h => {
      const matchRes = team.history.find(th => th.matchId === h.matchId);
      return matchRes?.rank === 1;
  }).length || 0;
  const winRate = player.matchesPlayed > 0 ? (wins / player.matchesPlayed) * 100 : 0;

  const radarData = !showDamage ? [
    { subject: 'Finishes', A: (player.finishes / Math.max(1, avgKills)) * 100, fullMark: 150 },
    { subject: 'Survival', A: (playerAvgSurvival / Math.max(1, avgTime)) * 100, fullMark: 150 },
    { subject: 'Impact', A: Math.min(150, (player.impactScore / teamAvgImpact) * 100), fullMark: 150 },
    { subject: 'Share', A: player.killShare * 100 * 2.5, fullMark: 150 },
    { subject: 'Wins', A: winRate * 1.5, fullMark: 150 },
  ] : [
    { subject: 'Damage', A: (player.damage / Math.max(1, avgDmg)) * 100, fullMark: 150 },
    { subject: 'Kills', A: (player.finishes / Math.max(1, avgKills)) * 100, fullMark: 150 },
    { subject: 'Survival', A: (playerAvgSurvival / Math.max(1, avgTime)) * 100, fullMark: 150 },
    { subject: 'Impact', A: Math.min(150, (player.impactScore / teamAvgImpact) * 100), fullMark: 150 },
    { subject: 'Share', A: player.damageShare * 2, fullMark: 150 },
  ];

  const hasHistory = player.history && player.history.length > 1;
  const recentHistory = player.history ? player.history.slice(-5).reverse() : [];

  const deviationData = player.history?.map(h => {
      const parts = h.matchId.match(/d(\d+)-m(\d+)/);
      const label = parts ? `M${parts[2]}` : h.matchId;
      return {
          match: label,
          zDmg: h.zScoreDamage || 0,
          zKills: h.zScoreKills || 0,
          rawDmg: h.damage,
          rawKills: h.finishes,
          fullMatchId: h.matchId
      };
  }) || [];

  interface TrendTooltipEntry {
    name?: string;
    value?: number;
    color?: string;
    payload: {
      fullMatchId?: string;
      matchId?: string;
      zDmg?: number;
      zKills?: number;
      rawDmg?: number;
      rawKills?: number;
    };
  }

  const CustomTrendTooltip = ({ active, payload, label }: { active?: boolean; payload?: TrendTooltipEntry[]; label?: string }) => {
      if (active && payload && payload.length) {
          const entryPayload = payload[0].payload;
          const isDeviation = entryPayload.zDmg !== undefined;
          
          return (
              <div className="bg-tactical-black p-3 border border-tactical-gray rounded-sm shadow-xl z-50 min-w-[160px]">
                  <p className="text-white font-bold text-[10px] font-mono mb-2 border-b border-gray-700 pb-1 uppercase tracking-wider">
                      {entryPayload.fullMatchId || entryPayload.matchId || label}
                  </p>
                  <div className="space-y-2">
                      {isDeviation ? (
                          <>
                            {showDamage && (
                              <div>
                                  <div className="flex items-center gap-2 text-[9px] font-mono text-tactical-light uppercase">
                                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                      Damage Deviation
                                  </div>
                                  <div className="flex justify-between items-baseline pl-3">
                                      <span className="text-white font-bold text-xs">{(entryPayload.zDmg ?? 0).toFixed(2)}σ</span>
                                      <span className="text-tactical-gray text-[9px]">{(entryPayload.rawDmg ?? 0).toLocaleString()} raw</span>
                                  </div>
                              </div>
                            )}
                            <div>
                                <div className="flex items-center gap-2 text-[9px] font-mono text-tactical-light uppercase">
                                    <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                                    Kills Deviation
                                </div>
                                <div className="flex justify-between items-baseline pl-3">
                                    <span className="text-white font-bold text-xs">{(entryPayload.zKills ?? 0).toFixed(2)}σ</span>
                                    <span className="text-tactical-gray text-[9px]">{entryPayload.rawKills ?? 0} raw</span>
                                </div>
                            </div>
                          </>
                      ) : (
                          <>
                            {payload.map((entry, index) => (
                                <div key={index} className="flex justify-between items-center gap-4">
                                    <div className="flex items-center gap-2 text-[9px] font-mono text-tactical-light uppercase">
                                        <div className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: entry.color}}></div>
                                        {entry.name}
                                    </div>
                                    <span className="text-white font-bold text-xs">{(entry.value ?? 0).toLocaleString()}</span>
                                </div>
                            ))}
                          </>
                      )}
                  </div>
              </div>
          );
      }
      return null;
  };

  const handleExportJSON = () => {
      const json = generatePlayerProfileJSON(player, team.name);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${player.playerName}_Profile_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setIsExportMenuOpen(false);
  };

  const handleExportCSV = () => {
      const csv = generatePlayerHistoryCSV(player);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${player.playerName}_History_${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setIsExportMenuOpen(false);
  };

  const handleDownload = async () => {
      if (!containerRef.current) return;
      setIsSnapshotting(true);
      try {
          const dataUrl = await toPng(containerRef.current, { backgroundColor: '#0E0E0E', pixelRatio: 2 });
          const link = document.createElement('a');
          link.download = `player_profile_${player.playerName}_${Date.now()}.png`;
          link.href = dataUrl;
          link.click();
          setSnapDone(true);
          setTimeout(() => setSnapDone(false), 2000);
      } catch (e) {
          console.error(e);
      } finally {
          setIsSnapshotting(false);
      }
  };

  return (
    <div ref={containerRef} className="animate-in slide-in-from-right-8 duration-500 max-w-7xl mx-auto pb-12 bg-tactical-black p-4 sm:p-6 rounded-lg">
      <div className="flex flex-col gap-4 mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-bold font-mono text-tactical-light hover:text-white uppercase tracking-widest self-start transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Squad View
        </button>
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
            <h2 className="text-3xl md:text-5xl font-serif font-bold text-white uppercase tracking-tight break-words">
                {player.playerName}
            </h2>
            <div className="flex items-center gap-3 text-sm font-mono text-tactical-light mt-2">
                <span className="text-white font-bold">{team.name}</span>
                <span className="w-px h-3 bg-tactical-gray"></span>
                <span className={`px-2 py-0.5 rounded-sm text-[10px] uppercase font-bold border ${
                    player.carryClass === 'SYSTEM_COLLAPSE' ? 'border-tactical-red text-tactical-red bg-tactical-red/10' :
                    player.carryClass === 'HARD_CARRY' ? 'border-white text-white bg-white/10' :
                    'border-tactical-gray text-tactical-light'
                }`}>
                    {player.carryClass.replace('_', ' ')}
                </span>
            </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {onOpenStudio && (
                    <button
                        type="button"
                        onClick={onOpenStudio}
                        className="flex items-center gap-2 px-4 py-2 bg-white text-black font-bold uppercase text-xs tracking-wider hover:bg-zinc-200 rounded-sm transition-colors"
                    >
                        <Layers className="w-4 h-4" /> Studio
                    </button>
                )}
                <button 
                    onClick={handleDownload}
                    disabled={isSnapshotting}
                    className="flex items-center gap-2 px-4 py-2 bg-tactical-dark border border-tactical-gray text-white font-bold uppercase text-xs tracking-wider hover:bg-white/10 rounded-sm transition-colors"
                >
                    {isSnapshotting ? <Loader2 className="w-4 h-4 animate-spin"/> : snapDone ? <Check className="w-4 h-4 text-green-500"/> : <Download className="w-4 h-4" />} PNG
                </button>
                
                <div className="relative">
                    <button 
                        onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                        className="flex items-center gap-2 px-4 py-2 bg-black border border-tactical-gray text-tactical-light font-bold uppercase text-xs tracking-wider hover:text-white hover:border-white rounded-sm transition-colors"
                    >
                        <Download className="w-4 h-4" /> Data
                    </button>
                    
                    {isExportMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-48 bg-tactical-black border border-tactical-gray rounded-sm shadow-xl z-50 p-1 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-100">
                            <button onClick={handleExportJSON} className="flex items-center gap-3 px-3 py-2 text-xs font-mono text-tactical-light hover:text-white hover:bg-white/10 text-left w-full rounded-sm transition-colors">
                                <FileJson className="w-3 h-3 text-yellow-500" /> Full Profile (JSON)
                            </button>
                            <button onClick={handleExportCSV} className="flex items-center gap-3 px-3 py-2 text-xs font-mono text-tactical-light hover:text-white hover:bg-white/10 text-left w-full rounded-sm transition-colors">
                                <FileSpreadsheet className="w-3 h-3 text-green-500" /> Match History (CSV)
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                {showDamage ? (
                    <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                        <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Crosshair className="w-3 h-3"/> Damage Output</div>
                        <div className="text-2xl font-bold text-white">{player.damage.toLocaleString()}</div>
                        <div className={`text-[10px] mt-1 ${player.damage > avgDmg ? 'text-tactical-green' : 'text-tactical-red'}`}>
                            {player.damage > avgDmg ? '+' : ''}{((player.damage - avgDmg)).toFixed(0)} vs Avg
                        </div>
                    </div>
                ) : (
                    <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                        <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Crosshair className="w-3 h-3"/> Avg Kills</div>
                        <div className="text-2xl font-bold text-white">{playerAvgKills.toFixed(2)}</div>
                        <div className={`text-[10px] mt-1 ${playerAvgKills >= avgKillsPerMatch ? 'text-tactical-green' : 'text-tactical-red'}`}>
                            {playerAvgKills >= avgKillsPerMatch ? '+' : ''}{(playerAvgKills - avgKillsPerMatch).toFixed(2)} vs Squad Avg
                        </div>
                    </div>
                )}
                <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                    <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Skull className="w-3 h-3"/> Confirmed Kills</div>
                    <div className="text-2xl font-bold text-white">{player.finishes}</div>
                    <div className="text-[10px] mt-1 text-tactical-gray">
                        {player.kpm.toFixed(2)} KPM
                    </div>
                </div>
                <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                    <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Gamepad2 className="w-3 h-3"/> Matches</div>
                    <div className="text-2xl font-bold text-white">{player.matchesPlayed}</div>
                    <div className="text-[10px] mt-1 text-tactical-gray">Participation</div>
                </div>
                <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                    <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Trophy className="w-3 h-3"/> Win Rate</div>
                    <div className="text-2xl font-bold text-white">{winRate.toFixed(0)}%</div>
                    <div className="text-[10px] mt-1 text-tactical-gray">{wins} Wins</div>
                </div>
                {showTime ? (
                    <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                        <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Activity className="w-3 h-3"/> Survival Time</div>
                        <div className="text-2xl font-bold text-white">{playerAvgSurvival.toFixed(1)}m</div>
                        <div className="text-[10px] mt-1 text-tactical-gray">Average survival</div>
                    </div>
                ) : (
                    <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                        <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Activity className="w-3 h-3"/> Kill Share</div>
                        <div className="text-2xl font-bold text-white">{((player.finishes / Math.max(1, team.totalFinishes)) * 100).toFixed(0)}%</div>
                        <div className="text-[10px] mt-1 text-tactical-gray">Of Team Total</div>
                    </div>
                )}
                <div className="bg-tactical-dark p-4 border border-tactical-gray rounded-sm">
                    <div className="text-tactical-light text-[10px] uppercase font-mono mb-1 flex items-center gap-1"><Zap className="w-3 h-3"/> Impact Score</div>
                    <div className="text-2xl font-bold text-white">{player.impactScore.toFixed(0)}</div>
                    <div className="text-[10px] mt-1 text-tactical-gray">Weighted performance</div>
                </div>
            </div>

            {!showDamage ? (
               <div className="bg-tactical-dark border border-tactical-gray rounded-sm p-5 flex flex-col justify-center relative h-[300px]">
                  <div className="absolute top-4 left-4 text-xs font-mono text-tactical-light uppercase">
                     Performance Highlights
                  </div>
                  <div className="space-y-4 pt-6 font-mono text-xs text-tactical-light">
                    <div className="flex justify-between border-b border-tactical-gray/30 pb-2">
                       <span>TOURNAMENT KILLS</span>
                       <span className="text-white font-bold">{player.finishes}</span>
                    </div>
                    <div className="flex justify-between border-b border-tactical-gray/30 pb-2">
                       <span>AVG KILLS / MATCH</span>
                       <span className="text-white font-bold">{playerAvgKills.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-b border-tactical-gray/30 pb-2">
                       <span>SQUAD KILL SHARE</span>
                       <span className="text-white font-bold">{((player.finishes / Math.max(1, team.totalFinishes)) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between border-b border-tactical-gray/30 pb-2">
                       <span>ASSISTS</span>
                       <span className="text-white font-bold">{player.assists}</span>
                    </div>
                    <div className="flex justify-between">
                       <span>SQUAD ENGAGEMENT</span>
                       <span className="text-tactical-green font-bold uppercase">
                          {playerAvgKills >= 2 ? 'PRIMARY ENGAGER' : 'SUPPORT SPECIALIST'}
                       </span>
                    </div>
                  </div>
               </div>
            ) : (
               <div className="bg-tactical-dark border border-tactical-gray rounded-sm p-4 flex flex-col items-center justify-center relative h-[300px]">
                    <div className="absolute top-4 left-4 text-xs font-mono text-tactical-light uppercase">
                       vs Team Average
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                       <RadarChart cx="50%" cy="55%" outerRadius="65%" data={radarData}>
                       <PolarGrid stroke="#2A2A2A" />
                       <PolarAngleAxis dataKey="subject" tick={{ fill: '#7A7A7A', fontSize: 10, fontFamily: 'monospace' }} />
                       <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                       <Radar
                           name={player.playerName}
                           dataKey="A"
                           stroke="#fff"
                           strokeWidth={2}
                           fill="#fff"
                           fillOpacity={0.1}
                       />
                       <Tooltip contentStyle={{backgroundColor: '#0E0E0E', borderColor: '#333'}} />
                       </RadarChart>
                   </ResponsiveContainer>
                    {player.isOutlier && (
                        <div className="absolute bottom-4 flex items-center gap-2 bg-tactical-red/10 border border-tactical-red/30 px-3 py-1.5 rounded-full">
                            <ShieldAlert className="w-3 h-3 text-tactical-red" />
                            <span className="text-[10px] text-tactical-red font-bold uppercase">{player.outlierReason || 'Anomaly'}</span>
                        </div>
                    )}
               </div>
            )}
        </div>

        <div className="lg:col-span-2 space-y-4">
            
            <div className="bg-tactical-dark border border-tactical-gray rounded-sm p-5 h-[320px] flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" /> Performance Deviation (Trend)
                </h3>
                <div className="flex-1 w-full">
                    {hasHistory ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={deviationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis dataKey="match" stroke="#555" tick={{fill: '#777', fontSize: 10}} />
                                <YAxis stroke="#555" tick={{fill: '#777', fontSize: 10}} domain={[-3, 3]} />
                                <Tooltip content={<CustomTrendTooltip />} />
                                <ReferenceLine y={0} stroke="#777" strokeDasharray="3 3" />
                                <Bar dataKey={!showDamage ? "zKills" : "zDmg"} name={!showDamage ? "Kills σ" : "Damage σ"} barSize={20}>
                                    {deviationData.map((entry, index) => {
                                        const val = !showDamage ? entry.zKills : entry.zDmg;
                                        return (
                                            <Cell key={`cell-${index}`} fill={val >= 0 ? '#10b981' : '#ef4444'} fillOpacity={0.8} />
                                        );
                                    })}
                                </Bar>
                                {showDamage && <Line type="monotone" dataKey="zKills" name="Kills σ" stroke="#fff" strokeWidth={2} dot={{fill: '#000', strokeWidth: 2}} />}
                                {deviationData.length > 8 && (
                                    <Brush 
                                        dataKey="match" 
                                        height={20} 
                                        stroke="#444" 
                                        fill="#0E0E0E" 
                                        travellerWidth={10}
                                    />
                                )}
                            </ComposedChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center opacity-50">
                            <Activity className="w-8 h-8 text-tactical-light mb-2" />
                            <p className="text-xs font-mono text-tactical-light uppercase">Insufficient Data for Deviation Analysis</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-tactical-dark border border-tactical-gray rounded-sm p-5 h-[280px] flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-tactical-red" /> {showDamage ? 'Output Volume' : 'Kills Operations'}
                </h3>
                <div className="flex-1 w-full">
                    {hasHistory ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={player.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorDmg" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={!showDamage ? "#00FF00" : "#ef4444"} stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor={!showDamage ? "#00FF00" : "#ef4444"} stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false} />
                                <XAxis 
                                    dataKey="matchId" 
                                    stroke="#555" 
                                    tick={{fill: '#777', fontSize: 10}} 
                                    tickFormatter={(val) => {
                                        const parts = val.match(/d(\d+)-m(\d+)/);
                                        return parts ? `M${parts[2]}` : val;
                                    }}
                                />
                                <YAxis yAxisId="left" stroke={!showDamage ? "#00FF00" : "#ef4444"} tick={{fill: !showDamage ? "#00FF00" : '#ef4444', fontSize: 10}} />
                                <YAxis yAxisId="right" orientation="right" stroke="#fff" tick={{fill: '#fff', fontSize: 10}} />
                                <Tooltip content={<CustomTrendTooltip />} />
                                <Area yAxisId="left" type="monotone" dataKey={!showDamage ? "finishes" : "damage"} stroke={!showDamage ? "#00FF00" : "#ef4444"} fillOpacity={1} fill="url(#colorDmg)" name={!showDamage ? "Kills" : "Damage"} />
                                <Line yAxisId="right" type="monotone" dataKey="impact" stroke="#fff" strokeWidth={2} dot={{fill: '#000', strokeWidth: 2}} name="Impact Score" />
                            </ComposedChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center opacity-50">
                            <Activity className="w-8 h-8 text-tactical-light mb-2" />
                            <p className="text-xs font-mono text-tactical-light uppercase">Insufficient Data for Volume Analysis</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>

      <div className="mt-8">
          <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
             <History className="w-4 h-4 text-tactical-light" /> Recent Operations
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {recentHistory.map((h, i) => (
                  <div key={i} className="bg-tactical-dark border border-tactical-gray p-3 rounded-sm hover:border-tactical-light transition-colors group">
                      <div className="flex justify-between items-center mb-2">
                          <span className="text-[10px] font-mono text-tactical-light uppercase">{h.matchId.replace('d', 'Day ').replace('-m', ' Match ')}</span>
                          <span className="text-[10px] font-bold text-white bg-white/10 px-1.5 rounded">{h.impact.toFixed(0)}</span>
                      </div>
                      <div className="space-y-1">
                          <div className="flex justify-between text-xs font-mono">
                              <span className="text-tactical-gray">Kills</span>
                              <span className="text-white group-hover:text-tactical-red font-bold">{h.finishes}</span>
                          </div>
                          {showDamage && (
                              <div className="flex justify-between text-xs font-mono">
                                  <span className="text-tactical-gray">Dmg</span>
                                  <span className="text-white">{h.damage}</span>
                              </div>
                          )}
                          {showDamage ? (
                                (h.zScoreDamage !== undefined) && (
                                    <div className="flex justify-between text-[10px] font-mono border-t border-tactical-gray/30 pt-1 mt-1">
                                        <span className="text-tactical-gray">Dev.</span>
                                        <span className={h.zScoreDamage >= 0 ? 'text-tactical-green' : 'text-tactical-red'}>{h.zScoreDamage > 0 ? '+' : ''}{h.zScoreDamage.toFixed(2)}σ</span>
                                    </div>
                                )
                          ) : (
                                (h.zScoreKills !== undefined) && (
                                    <div className="flex justify-between text-[10px] font-mono border-t border-tactical-gray/30 pt-1 mt-1">
                                        <span className="text-tactical-gray">Dev.</span>
                                        <span className={h.zScoreKills >= 0 ? 'text-tactical-green' : 'text-tactical-red'}>{h.zScoreKills > 0 ? '+' : ''}{h.zScoreKills.toFixed(2)}σ</span>
                                    </div>
                                )
                          )}
                      </div>
                  </div>
              ))}
              {recentHistory.length === 0 && (
                  <div className="col-span-5 text-center p-4 text-xs text-tactical-gray font-mono uppercase border border-dashed border-tactical-gray rounded-sm">
                      No Recent Match Data
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default PlayerProfile;
