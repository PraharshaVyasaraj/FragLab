
import React, { useMemo, useRef, useState } from 'react';
import { TeamData, PlayerDerived, ScoringRules } from '../types';
import { Zap, Download, Loader2, Check, ArrowRight, Layers } from 'lucide-react';
import { toPng } from 'html-to-image';

interface MVPHighlightProps {
  data: TeamData[];
  onPlayerClick?: (player: PlayerDerived, teamName: string) => void;
  scoringRules?: ScoringRules;
  onOpenStudio?: () => void;
}

const MVPHighlight: React.FC<MVPHighlightProps> = ({ data, onPlayerClick, scoringRules, onOpenStudio }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSnapshotting, setIsSnapshotting] = useState(false);
  const [snapDone, setSnapDone] = useState(false);
  const activeMetrics = scoringRules?.activeMetrics || { kills: true, assists: true, damage: true, time: true };
  const showDamage = activeMetrics.damage ?? true;

  const mvp = useMemo(() => {
    if (!data.length) return null;
    const allPlayers = data.flatMap((t) =>
      t.players.map((p) => ({ ...p, teamName: t.name }))
    );
    return allPlayers.sort((a, b) => b.impactScore - a.impactScore)[0];
  }, [data]);

  if (!mvp) return null;

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;
    setIsSnapshotting(true);
    await new Promise((r) => setTimeout(r, 100));

    try {
      const dataUrl = await toPng(containerRef.current, {
        backgroundColor: '#111114',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `mvp_${mvp.playerName}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      setSnapDone(true);
      setTimeout(() => setSnapDone(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSnapshotting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="bg-[#111114] border border-white/10 rounded-sm p-6 h-full flex flex-col justify-between"
    >
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-sm text-emerald-400">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Tournament MVP
            </h3>
            <p className="text-[11px] text-zinc-400 font-mono">
              IMPACT LEADER
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-sm transition-colors"
              title="Open MVP Slate in Studio"
            >
              <Layers className="w-4 h-4" />
            </button>
          )}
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
        className="cursor-pointer group mb-6"
        onClick={() => onPlayerClick?.(mvp, mvp.teamName)}
      >
        <p className="text-xs font-mono text-emerald-400 uppercase tracking-wider mb-1">
          {mvp.teamName}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-tight leading-none group-hover:text-emerald-400 transition-colors truncate">
          {mvp.playerName}
        </h2>
      </div>

      <div className="space-y-4 mt-auto">
        <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
          <div>
            <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
              Kills
            </div>
            <div className="font-display text-2xl font-bold text-white tabular-nums leading-none">
              {mvp.finishes}
            </div>
          </div>
          <div className="border-l border-white/10 pl-4">
            {showDamage ? (
              <>
                <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
                  Damage
                </div>
                <div className="font-display text-2xl font-bold text-white tabular-nums leading-none">
                  {mvp.damage.toLocaleString()}
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider mb-1">
                  Avg Kills
                </div>
                <div className="font-display text-2xl font-bold text-white tabular-nums leading-none">
                  {(mvp.finishes / (mvp.matchesPlayed || 1)).toFixed(1)}
                </div>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPlayerClick?.(mvp, mvp.teamName)}
          className="w-full bg-black/40 hover:bg-white/[0.04] border border-white/10 hover:border-emerald-500/40 rounded-sm px-4 py-3 flex items-center justify-between transition-colors group/impact text-left"
        >
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block mb-0.5">
              Impact Score
            </span>
            <span className="font-display text-2xl font-bold text-emerald-400 tabular-nums leading-none">
              {mvp.impactScore.toFixed(0)}
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover/impact:text-emerald-400 group-hover/impact:translate-x-0.5 transition-all" />
        </button>
      </div>
    </div>
  );
};

export default MVPHighlight;
