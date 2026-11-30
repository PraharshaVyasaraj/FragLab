import React from 'react';
import { motion } from 'motion/react';
import { Terminal, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CombatEvent, LiveStandingTeam } from '../../lib/useLiveMatchState';

interface LiveStandingsPanelProps {
  standings: LiveStandingTeam[];
  combatLog: CombatEvent[];
  viewMode: 'match' | 'projected';
  accentColor: string;
}

export const LiveStandingsPanel: React.FC<LiveStandingsPanelProps> = ({
  standings,
  combatLog,
  viewMode,
  accentColor,
}) => {
  return (
    <div className="w-[35%] flex flex-col bg-black/60 backdrop-blur-xl border-l border-white/10">
      <div className="flex-1 flex flex-col p-6 overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-white/40" />
            <h2 className="text-xs font-black tracking-[0.3em] uppercase text-white/60">
              LIVE STANDINGS
            </h2>
          </div>
          <div className="text-[8px] text-white/20 uppercase tracking-widest">
            SORT: {viewMode === 'projected' ? 'PROJECTED_TOTAL' : 'MATCH_SCORE'}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          <div className="space-y-1">
            {standings.map((team, idx) => (
              <motion.div
                key={team.id}
                layout
                className={cn(
                  'flex items-center justify-between p-2 text-[10px] border-l-2 transition-all',
                  team.status === 'ELIMINATED'
                    ? 'bg-red-500/5 border-red-900/50 opacity-50'
                    : 'bg-white/[0.03] border-white/20'
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="w-4 text-white/20 font-black">
                    {(idx + 1).toString().padStart(2, '0')}
                  </span>
                  <span className="font-black uppercase tracking-tighter truncate w-32">
                    {team.name}
                  </span>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-end">
                    <span className="text-[7px] text-white/20">KILLS</span>
                    <span className="font-bold">{team.kills}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[7px] text-white/20">PTS</span>
                    <span className="font-bold" style={{ color: accentColor }}>
                      {team.totalPoints}
                    </span>
                  </div>
                  {viewMode === 'projected' && (
                    <div className="flex flex-col items-end border-l border-white/10 pl-4">
                      <span className="text-[7px] text-white/20">PROJECTED</span>
                      <span className="font-black text-white">
                        {team.projectedTournamentTotal}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-52 border-t border-white/10 p-6 bg-black/40">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-3 h-3 text-white/40" />
          <h2 className="text-[9px] font-black tracking-[0.3em] uppercase text-white/40">
            COMBAT FEED
          </h2>
        </div>
        <div className="space-y-1 overflow-y-auto h-32 custom-scrollbar pr-2">
          {combatLog.length === 0 && (
            <div className="text-[8px] text-white/10 uppercase italic">
              Waiting for combat events...
            </div>
          )}
          {combatLog.map((event) => (
            <div
              key={event.id}
              className="text-[9px] flex items-center gap-2 border-b border-white/5 pb-1"
            >
              <span className="text-white/20">
                [
                {new Date(event.timestamp).toLocaleTimeString([], {
                  hour12: false,
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
                ]
              </span>
              <span className="text-white font-bold uppercase">
                {event.attacker}
              </span>
              <span className="text-white/30">→</span>
              <span
                className={cn(
                  'font-bold uppercase',
                  event.type === 'wipe' ? 'text-red-500' : 'text-white/60'
                )}
              >
                {event.victim}
              </span>
              <span className="ml-auto text-[8px] bg-white/5 px-1 text-white/40 uppercase">
                {event.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
