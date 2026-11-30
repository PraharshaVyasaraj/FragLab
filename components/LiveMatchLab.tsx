import React, { useRef } from 'react';
import { toPng } from 'html-to-image';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Crosshair,
  Download,
  Radio,
  RefreshCw,
  RotateCcw,
  Target,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { BrandingConfig, ScoringRules, TeamData } from '../types';
import { useLiveMatchState } from '../lib/useLiveMatchState';
import { useFeedback } from './FeedbackProvider';
import { SquadDeckCard } from './live/SquadDeckCard';
import { LiveStandingsPanel } from './live/LiveStandingsPanel';

interface LiveMatchLabProps {
  branding?: BrandingConfig;
  currentTeams?: TeamData[];
  scoringRules?: ScoringRules;
}

const LiveMatchLab: React.FC<LiveMatchLabProps> = ({
  branding,
  currentTeams = [],
  scoringRules,
}) => {
  const accentColor = branding?.accentColor || '#fbbf24';
  const { showToast } = useFeedback();
  const exportRef = useRef<HTMLDivElement>(null);

  const {
    state,
    standings,
    history,
    combatLog,
    selectedTeamId,
    setSelectedTeamId,
    victimTeamId,
    setVictimTeamId,
    viewMode,
    setViewMode,
    screenFlash,
    undo,
    renameTeam,
    updateTeam,
    syncFromTournament,
  } = useLiveMatchState({ currentTeams, scoringRules });

  const exportImage = async () => {
    if (!exportRef.current) return;
    try {
      const dataUrl = await toPng(exportRef.current, { pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `FRAGLAB_INTEL_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      showToast('Live match snapshot exported.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to export live match graphic.', 'error');
    }
  };

  const activeTeamsCount = state.teams.filter((t) => t.playersAlive > 0).length;
  const totalKills = state.teams.reduce((acc, t) => acc + t.kills, 0);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-mono flex flex-col overflow-hidden selection:bg-white selection:text-black">
      <AnimatePresence>
        {screenFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] bg-red-500/20 pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(${accentColor} 1px, transparent 1px), linear-gradient(90deg, ${accentColor} 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050505_90%)]" />
      </div>

      <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-black/80 backdrop-blur-md relative z-50">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-red-500" />
            <div>
              <h1 className="font-black text-xl tracking-tighter text-white uppercase flex items-center gap-2">
                FRAGLAB <span className="text-white/30 font-light">|</span>{' '}
                <span style={{ color: accentColor }}>LIVE MATCH LAB</span>
              </h1>
              <div className="flex items-center gap-2 text-[8px] text-white/40 tracking-[0.3em] uppercase">
                <Activity className="w-2.5 h-2.5" />
                SESSION // {state.matchId}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {currentTeams.length > 0 && (
            <button
              type="button"
              onClick={syncFromTournament}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] font-black uppercase tracking-widest text-white/80 hover:text-white transition-colors"
              title="Sync squads and baseline points from current tournament standings"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Tournament Teams
            </button>
          )}

          <div className="flex bg-white/5 p-1 rounded border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('match')}
              className={cn(
                'px-4 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all',
                viewMode === 'match'
                  ? 'bg-white text-black'
                  : 'text-white/40 hover:text-white'
              )}
            >
              MATCH INTEL
            </button>
            <button
              type="button"
              onClick={() => setViewMode('projected')}
              className={cn(
                'px-4 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all',
                viewMode === 'projected'
                  ? 'bg-white text-black'
                  : 'text-white/40 hover:text-white'
              )}
            >
              PROJECTED RANK
            </button>
          </div>

          <div className="flex items-center gap-2 border-l border-white/10 pl-4">
            <button
              type="button"
              onClick={undo}
              disabled={history.length === 0}
              className="p-2 hover:bg-white/5 rounded transition-colors disabled:opacity-20"
              title="Undo Last Match Action (Ctrl+Z)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={exportImage}
              className="flex items-center gap-2 bg-white text-black px-5 py-2 rounded text-[10px] font-black uppercase hover:bg-white/80 transition-colors tracking-widest"
            >
              <Download className="w-4 h-4" /> EXPORT INTEL
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative z-10">
        <div className="w-[65%] p-6 flex flex-col overflow-y-auto custom-scrollbar border-r border-white/5 bg-black/40 relative">
          <div className="grid grid-cols-4 gap-4 relative z-10">
            {state.teams.map((team, idx) => (
              <SquadDeckCard
                key={team.id}
                team={team}
                slotIndex={idx}
                isSelected={team.id === selectedTeamId}
                isVictim={team.id === victimTeamId}
                onSelect={() => setSelectedTeamId(team.id)}
                onToggleVictim={() =>
                  setVictimTeamId((prev) => (prev === team.id ? null : team.id))
                }
                onRename={(name) => renameTeam(team.id, name)}
                onSetAlive={(playersAlive) =>
                  updateTeam(team.id, { playersAlive })
                }
              />
            ))}
          </div>
        </div>

        <LiveStandingsPanel
          standings={standings}
          combatLog={combatLog}
          viewMode={viewMode}
          accentColor={accentColor}
        />
      </main>

      <footer className="h-10 border-t border-white/10 bg-black flex items-center justify-between px-6 relative z-50">
        <div className="flex items-center gap-6 text-[8px] text-white/40 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <Target className="w-3 h-3" />
            ACTIVE SQUADS: {activeTeamsCount} / {state.teams.length}
          </div>
          <div className="flex items-center gap-2">
            <Crosshair className="w-3 h-3" />
            TOTAL KILLS: {totalKills}
          </div>
        </div>
        <div className="flex items-center gap-4 text-[8px] text-white/30 uppercase tracking-widest">
          <span>[Q] ADD KILL</span>
          <span>[E] REMOVE KILL</span>
          <span>[1-4] SET ALIVE</span>
          <span>[W] WIPE SQUAD</span>
          <span>[CTRL+Z] UNDO</span>
        </div>
      </footer>

      <div className="fixed -left-[9999px] top-0">
        <div
          ref={exportRef}
          className="w-[1200px] bg-[#050505] p-12 border-4 border-white/10"
        >
          <div className="flex justify-between items-end mb-12 border-b-2 border-white/20 pb-8">
            <div>
              <h1 className="text-6xl font-black tracking-tighter uppercase">
                LIVE INTEL REPORT
              </h1>
              <p className="text-xl text-white/40 tracking-[0.5em] mt-2 uppercase">
                SESSION: {state.matchId}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/40 uppercase tracking-widest">
                TIMESTAMP
              </p>
              <p className="text-2xl font-bold">{new Date().toLocaleString()}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-12">
            <div className="space-y-4">
              <h2 className="text-2xl font-black tracking-widest uppercase mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-white" />
                TOP PERFORMANCE
              </h2>
              {standings.slice(0, 8).map((team, idx) => (
                <div
                  key={team.id}
                  className="flex items-center justify-between p-4 bg-white/5 border-l-4 border-white/20"
                >
                  <div className="flex items-center gap-6">
                    <span className="text-4xl font-black text-white/10">
                      {(idx + 1).toString().padStart(2, '0')}
                    </span>
                    <span className="text-2xl font-black uppercase">
                      {team.name}
                    </span>
                  </div>
                  <div className="flex gap-12">
                    <div className="text-right">
                      <p className="text-xs text-white/40 uppercase">KILLS</p>
                      <p className="text-3xl font-black">{team.kills}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-white/40 uppercase">POINTS</p>
                      <p
                        className="text-3xl font-black"
                        style={{ color: accentColor }}
                      >
                        {team.totalPoints}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-black tracking-widest uppercase mb-6 flex items-center gap-3">
                  <div className="w-2 h-8 bg-red-500" />
                  RECENT COMBAT
                </h2>
                <div className="space-y-2">
                  {combatLog.slice(0, 10).map((event) => (
                    <div
                      key={event.id}
                      className="text-lg flex items-center gap-4 border-b border-white/5 pb-2"
                    >
                      <span className="text-white font-black uppercase">
                        {event.attacker}
                      </span>
                      <span className="text-white/20">→</span>
                      <span className="text-white/60 font-black uppercase">
                        {event.victim}
                      </span>
                      <span className="ml-auto text-xs bg-white/10 px-2 py-1 text-white/60 uppercase">
                        {event.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-8 bg-white/5 border border-white/10">
                <p className="text-xs text-white/40 uppercase tracking-[0.3em] mb-4">
                  MATCH SUMMARY
                </p>
                <div className="grid grid-cols-2 gap-8 text-sm">
                  <div>
                    <p className="text-white/20">TOTAL KILLS</p>
                    <p className="text-2xl font-bold">{totalKills}</p>
                  </div>
                  <div>
                    <p className="text-white/20">ACTIVE SQUADS</p>
                    <p className="text-2xl font-bold">{activeTeamsCount}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-white/10 text-center">
            <p className="text-xs text-white/20 tracking-[1em] uppercase">
              FRAGLAB ANALYTICS // LIVE MATCH REPORT
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMatchLab;
