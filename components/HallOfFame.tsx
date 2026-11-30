
import React, { useMemo, useRef, useState } from 'react';
import { TeamData, PlayerDerived } from '../types';
import { getGlobalPlayerRegistry } from '../services/analyticsEngine';
import { Crown, Skull, HeartPulse, Zap, Sword, Download, Loader2, Check } from 'lucide-react';
import { toPng } from 'html-to-image';

interface HallOfFameProps {
  data: TeamData[];
  onPlayerClick?: (player: PlayerDerived, teamName: string) => void;
}

type AwardColor = 'red' | 'white' | 'green' | 'yellow';

const AWARD_COLOR_STYLES: Record<AwardColor, {
  borderHover: string;
  titleText: string;
  iconWrap: string;
}> = {
  red: {
    borderHover: 'hover:border-red-500/40',
    titleText: 'text-red-400',
    iconWrap: 'bg-red-500/10 text-red-400',
  },
  white: {
    borderHover: 'hover:border-white/30',
    titleText: 'text-white',
    iconWrap: 'bg-white/10 text-white',
  },
  green: {
    borderHover: 'hover:border-emerald-500/40',
    titleText: 'text-emerald-400',
    iconWrap: 'bg-emerald-500/10 text-emerald-400',
  },
  yellow: {
    borderHover: 'hover:border-amber-500/40',
    titleText: 'text-amber-400',
    iconWrap: 'bg-amber-500/10 text-amber-400',
  },
};

const AwardCard: React.FC<{ 
  title: string, 
  subtitle: string, 
  player: PlayerDerived, 
  teamName: string, 
  icon: React.ReactNode, 
  color: AwardColor,
  statLabel: string,
  statValue: string | number,
  onClick?: () => void
}> = ({ title, subtitle, player, teamName, icon, color, statLabel, statValue, onClick }) => {
  const styles = AWARD_COLOR_STYLES[color];
  return (
    <div 
      onClick={onClick}
      className={`bg-[#111114] border border-white/10 rounded-sm p-4 ${styles.borderHover} transition-colors cursor-pointer`}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className={`text-xs font-semibold uppercase tracking-wider ${styles.titleText}`}>{title}</h4>
          <p className="text-[11px] text-zinc-400">{subtitle}</p>
        </div>
        <div className={`p-2 rounded-sm ${styles.iconWrap}`}>
          {icon}
        </div>
      </div>
      
      <div>
        <div className="text-lg font-bold text-white truncate">{player.playerName}</div>
        <div className="text-xs text-zinc-400 font-mono mb-3 truncate" title={teamName}>{teamName}</div>
        
        <div className="flex items-center justify-between pt-2.5 border-t border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">{statLabel}</span>
          <span className="text-sm font-mono font-bold text-white tabular-nums">{statValue}</span>
        </div>
      </div>
    </div>
  );
};

const getAvgSurvivalMinutes = (player: PlayerDerived) =>
  player.playTimeMinutes / Math.max(1, player.matchesPlayed);

const HallOfFame: React.FC<HallOfFameProps> = ({ data, onPlayerClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSnapshotting, setIsSnapshotting] = useState(false);
  const [snapDone, setSnapDone] = useState(false);

  const awards = useMemo(() => {
    if (!data.length) return null;
    
    const allPlayers = getGlobalPlayerRegistry(data);

    const warlord = [...allPlayers].sort((a, b) => b.finishes - a.finishes)[0];
    const heavy = [...allPlayers].sort((a, b) => b.damage - a.damage)[0];
    const survivor = [...allPlayers].sort((a, b) => getAvgSurvivalMinutes(b) - getAvgSurvivalMinutes(a))[0];
    const carry = [...allPlayers].sort((a, b) => b.damageShare - a.damageShare)[0];

    return { warlord, heavy, survivor, carry };
  }, [data]);

  const handleDownload = async () => {
      if (!containerRef.current) return;
      setIsSnapshotting(true);
      try {
          const dataUrl = await toPng(containerRef.current, { backgroundColor: '#09090b', pixelRatio: 2 });
          const link = document.createElement('a');
          link.download = `fraglab_hall_of_fame_${Date.now()}.png`;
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

  if (!awards) return null;

  return (
    <div className="mb-8">
       <div className="flex items-center justify-between mb-4">
           <div className="flex items-center gap-2.5">
               <Crown className="w-4 h-4 text-amber-400" />
               <h3 className="font-display text-base font-bold text-white tracking-tight">Hall of Fame</h3>
           </div>
           <div className="flex items-center gap-1">
                <button 
                    type="button"
                    onClick={handleDownload}
                    disabled={isSnapshotting}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-sm transition-colors"
                    title="Download PNG"
                >
                    {isSnapshotting ? <Loader2 className="w-4 h-4 animate-spin"/> : snapDone ? <Check className="w-4 h-4 text-emerald-400"/> : <Download className="w-4 h-4" />}
                </button>
           </div>
       </div>
       
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" ref={containerRef}>
          {awards.warlord && (
             <AwardCard 
               title="The Warlord"
               subtitle="Highest Kill Count"
               player={awards.warlord}
               teamName={awards.warlord.teamName}
               icon={<Skull className="w-4 h-4" />}
               color="red"
               statLabel="CONFIRMED KILLS"
               statValue={awards.warlord.finishes}
               onClick={() => onPlayerClick?.(awards.warlord, awards.warlord.teamName.split('→').pop()?.trim() || awards.warlord.teamName)}
             />
          )}
          {awards.heavy && (
             <AwardCard 
               title="The Heavy"
               subtitle="Maximum Damage Output"
               player={awards.heavy}
               teamName={awards.heavy.teamName}
               icon={<Sword className="w-4 h-4" />}
               color="white"
               statLabel="TOTAL DAMAGE"
               statValue={awards.heavy.damage.toLocaleString()}
               onClick={() => onPlayerClick?.(awards.heavy, awards.heavy.teamName.split('→').pop()?.trim() || awards.heavy.teamName)}
             />
          )}
           {awards.survivor && (
             <AwardCard 
               title="The Survivor"
               subtitle="Longevity Expert"
               player={awards.survivor}
               teamName={awards.survivor.teamName}
               icon={<HeartPulse className="w-4 h-4" />}
               color="green"
               statLabel="AVG SURVIVAL"
               statValue={`${getAvgSurvivalMinutes(awards.survivor).toFixed(1)}m`}
               onClick={() => onPlayerClick?.(awards.survivor, awards.survivor.teamName.split('→').pop()?.trim() || awards.survivor.teamName)}
             />
          )}
          {awards.carry && (
             <AwardCard 
               title="The Backpack"
               subtitle="Team Damage Share"
               player={awards.carry}
               teamName={awards.carry.teamName}
               icon={<Zap className="w-4 h-4" />}
               color="yellow"
               statLabel="DAMAGE SHARE"
               statValue={`${awards.carry.damageShare.toFixed(1)}%`}
               onClick={() => onPlayerClick?.(awards.carry, awards.carry.teamName.split('→').pop()?.trim() || awards.carry.teamName)}
             />
          )}
       </div>
    </div>
  );
};

export default HallOfFame;
