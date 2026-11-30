import React from 'react';
import { motion } from 'motion/react';
import { Skull } from 'lucide-react';
import { cn } from '../../lib/utils';
import { LiveTeamState } from '../../lib/useLiveMatchState';

interface SquadDeckCardProps {
  team: LiveTeamState;
  slotIndex: number;
  isSelected: boolean;
  isVictim: boolean;
  onSelect: () => void;
  onToggleVictim: () => void;
  onRename: (name: string) => void;
  onSetAlive: (playersAlive: number) => void;
}

export const SquadDeckCard: React.FC<SquadDeckCardProps> = ({
  team,
  slotIndex,
  isSelected,
  isVictim,
  onSelect,
  onToggleVictim,
  onRename,
  onSetAlive,
}) => {
  const isWiped = team.playersAlive === 0;
  const rawIndex = team.id.includes('-') ? team.id.split('-')[1] : undefined;
  const slotLabel = (rawIndex || String(slotIndex + 1)).padStart(2, '0');

  return (
    <motion.div
      layoutId={team.id}
      onClick={onSelect}
      onContextMenu={(e) => {
        e.preventDefault();
        if (isWiped || isSelected) return;
        onToggleVictim();
      }}
      className={cn(
        'relative group h-32 border transition-all cursor-pointer overflow-hidden',
        isSelected
          ? 'bg-white/10 border-white shadow-[0_0_20px_rgba(255,255,255,0.1)] z-20'
          : isVictim
          ? 'bg-red-500/10 border-red-500 z-20'
          : isWiped
          ? 'bg-black/80 border-white/5 opacity-40 grayscale'
          : 'bg-white/[0.02] border-white/10 hover:border-white/30'
      )}
    >
      <div className="absolute top-0 left-0 w-1 h-1 bg-white/20" />
      <div className="absolute top-0 right-0 w-1 h-1 bg-white/20" />
      <div className="absolute bottom-0 left-0 w-1 h-1 bg-white/20" />
      <div className="absolute bottom-0 right-0 w-1 h-1 bg-white/20" />

      <div
        className={cn(
          'absolute top-0 left-0 w-full h-0.5',
          isWiped
            ? 'bg-red-900'
            : isSelected
            ? 'bg-white'
            : isVictim
            ? 'bg-red-500'
            : 'bg-white/10'
        )}
      />

      <div className="p-3 h-full flex flex-col justify-between relative">
        <div className="flex justify-between items-start gap-2">
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-[8px] text-white/30 tracking-widest uppercase">
              SLOT: {slotLabel}
            </span>
            <input
              value={team.name}
              onChange={(e) => onRename(e.target.value)}
              className={cn(
                'bg-transparent font-black text-xs uppercase w-full focus:outline-none truncate tracking-tighter mt-1',
                isWiped ? 'text-white/20' : 'text-white'
              )}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {isWiped && <Skull className="w-3 h-3 text-red-900 shrink-0" />}
        </div>

        <div className="flex items-end justify-between">
          <div className="flex flex-col">
            <span className="text-[8px] text-white/20 uppercase mb-1">
              SQUAD ALIVE
            </span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((aliveCount) => (
                <button
                  key={`${team.id}-alive-${aliveCount}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetAlive(aliveCount);
                  }}
                  aria-label={`Set ${team.name} alive players to ${aliveCount}`}
                  className={cn(
                    'w-3 h-1.5 transition-all',
                    aliveCount <= team.playersAlive
                      ? isSelected
                        ? 'bg-white'
                        : 'bg-white/60'
                      : 'bg-white/5'
                  )}
                />
              ))}
            </div>
          </div>
          <div className="text-right">
            <span className="text-[8px] text-white/20 uppercase block">
              KILLS
            </span>
            <span
              className={cn(
                'text-2xl font-black leading-none tracking-tighter',
                isWiped ? 'text-white/10' : 'text-white'
              )}
            >
              {team.kills.toString().padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>

      {isSelected && (
        <div className="absolute top-1 right-1 px-1 bg-white text-black text-[7px] font-black tracking-widest">
          ATTACKER
        </div>
      )}
      {isVictim && (
        <div className="absolute top-1 right-1 px-1 bg-red-500 text-white text-[7px] font-black tracking-widest">
          TARGET
        </div>
      )}
    </motion.div>
  );
};
