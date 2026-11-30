import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Database,
  FileSpreadsheet,
  FolderOpen,
  Grid,
  Play,
  Trophy,
  Upload,
} from 'lucide-react';

interface WorkspaceLaunchpadProps {
  orgName: string;
  onLoadDemo: () => void;
  onJumpToInput: (tab: 'grid' | 'master_csv' | 'sheets') => void;
  onLoadWorkspace: () => void;
}

export const WorkspaceLaunchpad: React.FC<WorkspaceLaunchpadProps> = ({
  orgName,
  onLoadDemo,
  onJumpToInput,
  onLoadWorkspace,
}) => {
  return (
    <section className="w-full max-w-5xl mx-auto mb-10">
      <div className="bg-[#111114] border border-white/10 rounded-sm p-6 sm:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-tactical-light">
              <span className="text-white font-medium">{orgName}</span>
              <span aria-hidden="true">·</span>
              <span>Battle Royale Telemetry &amp; Analytics</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
              Turn raw match lobbies into standings, analytics, and tournament reports.
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
              Paste from Google Sheets, upload CSV or Excel workbooks, or score directly
              in the Tactical Grid. Explore Monte Carlo win odds, player carry metrics,
              and multi-sheet exports locally in your browser.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-5 py-3 bg-tactical-red hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Load Demo Tournament
            </button>
            <button
              type="button"
              onClick={onLoadWorkspace}
              className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-zinc-300" />
              Load Workspace (.JSON)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
          <button
            type="button"
            onClick={() => onJumpToInput('grid')}
            className="group text-left p-4 bg-black/40 hover:bg-white/[0.04] border border-white/10 hover:border-white/25 rounded-sm transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Grid className="w-4 h-4 text-tactical-green" />
                <span>01. Tactical Grid</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Score matches row-by-row with slot mapping, bulk edits, and live recalculation.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onJumpToInput('master_csv')}
            className="group text-left p-4 bg-black/40 hover:bg-white/[0.04] border border-white/10 hover:border-white/25 rounded-sm transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Upload className="w-4 h-4 text-amber-400" />
                <span>02. CSV &amp; Excel Import</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Upload multi-day .csv or .xlsx workbooks with automatic header detection and preview.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onJumpToInput('sheets')}
            className="group text-left p-4 bg-black/40 hover:bg-white/[0.04] border border-white/10 hover:border-white/25 rounded-sm transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>03. Google Sheets Sync</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Fetch directly from a public Sheet link or copy-paste cells straight from your sheet.
            </p>
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <Trophy className="w-3.5 h-3.5 text-zinc-500" />
            <span>Standings &amp; Match Splits</span>
          </div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5 text-zinc-500" />
            <span>Player Carry Metrics &amp; Monte Carlo Odds</span>
          </div>
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-zinc-500" />
            <span>CSV, Excel &amp; Workspace JSON Exports</span>
          </div>
        </div>
      </div>
    </section>
  );
};
