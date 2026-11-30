import React, { useRef, useState } from 'react';
import { TeamData } from '../types';
import { Trophy, Download, Loader2, Check } from 'lucide-react';
import { toPng } from 'html-to-image';

interface WinnerShowcaseProps {
  data: TeamData[];
  onTeamClick?: (team: TeamData) => void;
}

const WinnerShowcase: React.FC<WinnerShowcaseProps> = ({ data, onTeamClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSnapshotting, setIsSnapshotting] = useState(false);
  const [snapDone, setSnapDone] = useState(false);

  const winner = data.find(t => t.rank === 1);
  
  if (!winner) return null;

  const wwcd = winner.history?.filter(h => h.rank === 1).length || 0;

  const handleDownload = async () => {
      if (!containerRef.current) return;
      setIsSnapshotting(true);
      // Allow snapshot animation class removal to commit before PNG capture
      await new Promise(r => setTimeout(r, 100));
      
      try {
          const dataUrl = await toPng(containerRef.current, { backgroundColor: '#0E0E0E', pixelRatio: 2 });
          const link = document.createElement('a');
          link.download = `winner_${winner.name}_${Date.now()}.png`;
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
    <div
      ref={containerRef}
      className={`bg-[#111114] border border-white/10 rounded-sm p-6 relative overflow-hidden h-full flex flex-col justify-between ${
        isSnapshotting ? '' : 'animate-in fade-in duration-300'
      }`}
    >
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 rounded-sm text-amber-400 border border-amber-500/20">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Current Leader
            </h3>
            <p className="text-[11px] text-zinc-400 font-mono">RANK #1 SQUAD</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleDownload}
            disabled={isSnapshotting}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-sm transition-colors"
            title="Download PNG"
          >
            {isSnapshotting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : snapDone ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Download className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      <div
        className="cursor-pointer group"
        onClick={() => onTeamClick?.(winner)}
      >
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white uppercase tracking-tight leading-none mb-2 group-hover:text-amber-400 transition-colors">
          {winner.name}
        </h1>
        {winner.flags.length > 0 && (
          <p className="text-xs font-mono text-zinc-400 mb-6">
            {winner.flags.join(' · ')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6 border-t border-white/10 pt-5 mt-auto">
        <div>
          <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
            Total Pts
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white leading-none tabular-nums">
            {winner.totalPoints}
          </div>
        </div>
        <div className="border-l border-white/10 pl-6">
          <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
            Kills
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white leading-none tabular-nums">
            {winner.totalFinishes}
          </div>
        </div>
        <div className="border-l border-white/10 pl-6">
          <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
            WWCD
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-amber-400 leading-none tabular-nums">
            {wwcd}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WinnerShowcase;
