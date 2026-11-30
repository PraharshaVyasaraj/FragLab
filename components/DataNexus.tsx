import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TeamData, MatchData, BrandingConfig } from '../types';
import {
  generateMasterExcel,
  generateRawCSV,
  generateClipboardBridge,
  generateJSON,
  generateAuditCSV,
  generateStandingsCSV,
  generateFullAnalyticsSuiteCSV,
  generateAdvancedAnalyticsCSV,
  generateAdvancedAnalyticsClipboard,
} from '../services/exportEngine';
import {
  Database,
  FileText,
  Clipboard,
  X,
  CheckCircle2,
  Download,
  Table,
  Settings2,
  ShieldCheck,
  FileJson,
  ScrollText,
  ListOrdered,
  ChevronDown,
} from 'lucide-react';
import { useFeedback } from './FeedbackProvider';

const METRIC_OPTIONS = [
  { id: 'impactScore', label: 'Impact Score', cat: 'Lethality' },
  { id: 'kpm', label: 'Kills Per Match', cat: 'Lethality' },
  { id: 'killEfficiencyRating', label: 'Kill Efficiency', cat: 'Lethality' },
  { id: 'killShare', label: 'Kill Share %', cat: 'Lethality' },
  { id: 'clutchRating', label: 'Clutch Rating', cat: 'Survival' },
  { id: 'survivalPercentile', label: 'Survival %', cat: 'Survival' },
  { id: 'survivalLead', label: 'Survival Lead', cat: 'Survival' },
  { id: 'avgPlacement', label: 'Avg Placement', cat: 'Survival' },
  { id: 'damageShare', label: 'Damage Share %', cat: 'Efficiency' },
  { id: 'damagePerMinute', label: 'Damage Per Minute', cat: 'Efficiency' },
  { id: 'efficiencyScore', label: 'Efficiency Score', cat: 'Efficiency' },
  { id: 'contributionRate', label: 'Contribution Rate', cat: 'Efficiency' },
  { id: 'soloCarryProxy', label: 'Solo Carry Proxy', cat: 'Dynamics' },
  { id: 'aggressionIndex', label: 'Aggression Index', cat: 'Dynamics' },
  { id: 'boomOrBustIndex', label: 'Boom/Bust Index', cat: 'Dynamics' },
  { id: 'combatScore', label: 'Combat Score', cat: 'Dynamics' },
];

interface DataNexusProps {
  isOpen: boolean;
  onClose: () => void;
  data: TeamData[];
  matches: MatchData[];
  branding: BrandingConfig;
  scopeLabel?: string;
}

const buildDefaultFilename = (orgName: string, scopeLabel?: string) => {
  const orgSlug =
    orgName.trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'FragLab';
  const scopeSlug = scopeLabel
    ? `_${scopeLabel.trim().replace(/[^a-zA-Z0-9_-]+/g, '_')}`
    : '';
  return `${orgSlug}${scopeSlug}_${new Date().toISOString().split('T')[0]}`;
};

const DataNexus: React.FC<DataNexusProps> = ({
  isOpen,
  onClose,
  data,
  matches,
  branding,
  scopeLabel = 'Full Tournament',
}) => {
  const { showToast } = useFeedback();
  const hasCustomFilenameRef = useRef(false);

  const [config, setConfig] = useState({
    includeZScores: true,
    includeOutliers: true,
    includeHistory: true,
    includeAdvanced: true,
    metricSlots: ['impactScore', 'clutchRating', 'damageShare', 'soloCarryProxy'],
    filename: buildDefaultFilename(branding.orgName, scopeLabel),
  });

  const [status, setStatus] = useState<'idle' | 'success' | 'copy_success'>('idle');

  useEffect(() => {
    if (isOpen && !hasCustomFilenameRef.current) {
      setConfig((prev) => ({
        ...prev,
        filename: buildDefaultFilename(branding.orgName, scopeLabel),
      }));
    }
  }, [isOpen, branding.orgName, scopeLabel]);

  const playerCount = useMemo(
    () => data.reduce((sum, team) => sum + team.players.length, 0),
    [data]
  );

  if (!isOpen) return null;

  const hasData = data.length > 0 && matches.length > 0;
  const safeFilename =
    config.filename.trim() || buildDefaultFilename(branding.orgName, scopeLabel);

  const triggerBlobDownload = (
    content: string,
    mimeType: string,
    filename: string
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const markSuccess = (kind: 'success' | 'copy_success') => {
    setStatus(kind);
    window.setTimeout(() => setStatus('idle'), 1800);
  };

  const guardHasData = () => {
    if (!hasData) {
      showToast('No match telemetry in the active scope to export.', 'warning');
      return false;
    }
    return true;
  };

  const handleExcel = () => {
    if (!guardHasData()) return;
    generateMasterExcel(data, matches, branding, {
      ...config,
      filename: safeFilename,
    });
    markSuccess('success');
  };

  const handleCSV = () => {
    if (!guardHasData()) return;
    const csvContent = generateRawCSV(matches, config);
    triggerBlobDownload(
      csvContent,
      'text/csv;charset=utf-8;',
      `${safeFilename}_Raw.csv`
    );
    markSuccess('success');
  };

  const handleAuditLog = () => {
    if (!guardHasData()) return;
    const csvContent = generateAuditCSV(matches);
    triggerBlobDownload(
      csvContent,
      'text/csv;charset=utf-8;',
      `${safeFilename}_AUDIT_GRID.csv`
    );
    markSuccess('success');
  };

  const handleStandingsCSV = () => {
    if (!guardHasData()) return;
    const csvContent = generateStandingsCSV(data);
    triggerBlobDownload(
      csvContent,
      'text/csv;charset=utf-8;',
      `${safeFilename}_Standings.csv`
    );
    markSuccess('success');
  };

  const handleJSON = () => {
    if (!guardHasData()) return;
    const jsonContent = generateJSON(data, matches, branding, config);
    triggerBlobDownload(
      jsonContent,
      'application/json;charset=utf-8;',
      `${safeFilename}_Full.json`
    );
    markSuccess('success');
  };

  const handleClipboard = async () => {
    if (!guardHasData()) return;
    try {
      const text = generateClipboardBridge(matches);
      await navigator.clipboard.writeText(text);
      markSuccess('copy_success');
    } catch {
      showToast(
        'Clipboard access was blocked by the browser. Use Atomic CSV instead.',
        'warning'
      );
    }
  };

  const handleFullAnalyticsCSV = () => {
    if (!guardHasData()) return;
    const csvContent = generateFullAnalyticsSuiteCSV(data, config);
    triggerBlobDownload(
      csvContent,
      'text/csv;charset=utf-8;',
      `${safeFilename}_Full_Analytics.csv`
    );
    markSuccess('success');
  };

  const handleMatrixCSV = () => {
    if (!guardHasData()) return;
    const csvContent = generateAdvancedAnalyticsCSV(data, config.metricSlots);
    triggerBlobDownload(
      csvContent,
      'text/csv;charset=utf-8;',
      `${safeFilename}_Matrix.csv`
    );
    markSuccess('success');
  };

  const handleAdvancedClipboard = async () => {
    if (!guardHasData()) return;
    try {
      const text = generateAdvancedAnalyticsClipboard(data, config.metricSlots);
      await navigator.clipboard.writeText(text);
      markSuccess('copy_success');
    } catch {
      showToast(
        'Clipboard access was blocked. Use Matrix CSV download instead.',
        'warning'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-tactical-black border border-tactical-gray w-full max-w-5xl rounded-sm shadow-2xl relative flex flex-col md:flex-row overflow-hidden max-h-[90vh] md:h-[640px]">
        <div className="w-full md:w-1/3 bg-tactical-dark border-b md:border-b-0 md:border-r border-tactical-gray p-6 flex flex-col overflow-y-auto">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2 text-tactical-red">
              <Database className="w-5 h-5" />
              <span className="font-bold text-xs tracking-widest uppercase">
                Data Nexus
              </span>
            </div>
            <h2 className="text-3xl font-black text-white font-serif uppercase leading-none">
              Export
              <br />
              Control
            </h2>
            <p className="text-[11px] font-mono text-tactical-light mt-3 tabular-nums">
              {scopeLabel} · {data.length} Teams · {matches.length} Matches ·{' '}
              {playerCount} Players
            </p>
          </div>

          <div className="space-y-5 flex-1">
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase text-tactical-light font-bold">
                Filename Identifier
              </label>
              <input
                value={config.filename}
                onChange={(e) => {
                  hasCustomFilenameRef.current = true;
                  setConfig({ ...config, filename: e.target.value });
                }}
                className="w-full bg-black border border-tactical-gray p-2 text-xs text-white font-mono focus:border-white outline-none rounded-sm"
              />
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase text-tactical-light font-bold flex items-center gap-2">
                <Settings2 className="w-3 h-3" /> Matrix Slots (Custom Metrics)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {config.metricSlots.map((slot, idx) => (
                  <div key={idx} className="relative group">
                    <select
                      value={slot}
                      onChange={(e) => {
                        const newSlots = [...config.metricSlots];
                        newSlots[idx] = e.target.value;
                        setConfig({ ...config, metricSlots: newSlots });
                      }}
                      className="w-full bg-black border border-tactical-gray p-2 pr-8 text-[10px] text-white font-mono appearance-none focus:border-cyan-500 outline-none rounded-sm cursor-pointer"
                    >
                      {METRIC_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-tactical-light absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-cyan-500 transition-colors" />
                    <div className="absolute -top-1.5 left-2 px-1 bg-tactical-dark text-[8px] text-tactical-light uppercase font-bold">
                      Slot {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase text-tactical-light font-bold flex items-center gap-2">
                <ShieldCheck className="w-3 h-3" /> Global Toggles
              </label>
              <label className="flex items-center justify-between p-2 bg-black/40 rounded-sm border border-white/5 cursor-pointer">
                <span className="text-xs text-white">Calculated Z-Scores</span>
                <input
                  type="checkbox"
                  checked={config.includeZScores}
                  onChange={(e) =>
                    setConfig({ ...config, includeZScores: e.target.checked })
                  }
                  className="accent-tactical-red"
                />
              </label>
              <label className="flex items-center justify-between p-2 bg-black/40 rounded-sm border border-white/5 cursor-pointer">
                <span className="text-xs text-white">Identify Outliers</span>
                <input
                  type="checkbox"
                  checked={config.includeOutliers}
                  onChange={(e) =>
                    setConfig({ ...config, includeOutliers: e.target.checked })
                  }
                  className="accent-tactical-red"
                />
              </label>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-tactical-gray/30 text-[10px] text-tactical-light font-mono flex items-center gap-2">
            <ShieldCheck
              className={`w-3 h-3 ${hasData ? 'text-green-500' : 'text-tactical-red'}`}
            />
            <span>
              {hasData ? 'Ready for Extraction' : 'No Telemetry in Scope'}
            </span>
          </div>
        </div>

        <div className="flex-1 p-6 md:p-8 bg-[#0E0E0E] relative overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Export Control"
            className="absolute top-6 right-6 text-tactical-light hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
            <button
              type="button"
              onClick={handleExcel}
              disabled={!hasData}
              className="col-span-1 md:col-span-2 group flex items-center gap-5 p-5 border border-tactical-gray hover:border-green-500 hover:bg-green-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3.5 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-green-500 group-hover:text-green-500 transition-colors">
                <Table className="w-7 h-7 text-white group-hover:text-green-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white uppercase group-hover:text-green-500 transition-colors">
                  Master Workbook (.XLSX)
                </h3>
                <p className="text-xs text-tactical-light font-mono mt-1">
                  Multi-sheet workbook (Standings, Match Logs, Telemetry, Analytics)
                  — re-importable
                </p>
              </div>
              <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                <Download className="w-5 h-5 text-green-500" />
              </div>
            </button>

            <button
              type="button"
              onClick={handleCSV}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-blue-500 hover:bg-blue-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-blue-500 group-hover:text-blue-500 transition-colors">
                <FileText className="w-5 h-5 text-white group-hover:text-blue-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-blue-500 transition-colors">
                  Atomic CSV
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Raw Telemetry (Re-importable)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleStandingsCSV}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-orange-500 hover:bg-orange-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-orange-500 group-hover:text-orange-500 transition-colors">
                <ListOrdered className="w-5 h-5 text-white group-hover:text-orange-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-orange-500 transition-colors">
                  Standings CSV
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Leaderboard Summary
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleAuditLog}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-red-500 hover:bg-red-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-red-500 group-hover:text-red-500 transition-colors">
                <ScrollText className="w-5 h-5 text-white group-hover:text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-red-500 transition-colors">
                  Audit Log CSV
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Grid Verification (Re-importable)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleJSON}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-purple-500 hover:bg-purple-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-purple-500 group-hover:text-purple-500 transition-colors">
                <FileJson className="w-5 h-5 text-white group-hover:text-purple-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-purple-500 transition-colors">
                  Structured JSON
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Standings &amp; Match Summary
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleClipboard}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-yellow-500 hover:bg-yellow-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-yellow-500 group-hover:text-yellow-500 transition-colors">
                <Clipboard className="w-5 h-5 text-white group-hover:text-yellow-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-yellow-500 transition-colors">
                  Spreadsheet Bridge
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Copy TSV for Google Sheets
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleFullAnalyticsCSV}
              disabled={!hasData}
              className="group flex items-center gap-4 p-4 border border-tactical-gray hover:border-cyan-500 hover:bg-cyan-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
            >
              <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-cyan-500 group-hover:text-cyan-500 transition-colors">
                <Database className="w-5 h-5 text-white group-hover:text-cyan-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase group-hover:text-cyan-500 transition-colors">
                  Full Analytics CSV
                </h3>
                <p className="text-[10px] text-tactical-light font-mono mt-1">
                  Complete Player Metrics Suite
                </p>
              </div>
            </button>

            <div className="col-span-1 md:col-span-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleAdvancedClipboard}
                disabled={!hasData}
                className="flex-1 group flex items-center gap-4 p-5 border border-tactical-gray hover:border-pink-500 hover:bg-pink-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
              >
                <div className="p-3 bg-tactical-dark border border-tactical-gray rounded-sm group-hover:border-pink-500 group-hover:text-pink-500 transition-colors">
                  <Clipboard className="w-6 h-6 text-white group-hover:text-pink-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase group-hover:text-pink-500 transition-colors">
                    Copy 4-Metric Matrix
                  </h3>
                  <p className="text-[11px] text-tactical-light font-mono mt-1">
                    Copy selected Matrix Slots to clipboard for Sheets/Excel
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleMatrixCSV}
                disabled={!hasData}
                className="sm:w-52 group flex items-center justify-center gap-2 p-5 border border-tactical-gray hover:border-pink-500 hover:bg-pink-500/5 disabled:opacity-40 transition-all rounded-sm text-left"
              >
                <Download className="w-4 h-4 text-white group-hover:text-pink-500" />
                <span className="text-xs font-bold text-white uppercase group-hover:text-pink-500 transition-colors">
                  Matrix CSV
                </span>
              </button>
            </div>
          </div>
        </div>

        {(status === 'success' || status === 'copy_success') && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center animate-in fade-in duration-200 z-50">
            <div className="bg-tactical-dark border border-green-500 p-8 rounded-sm flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center text-green-500">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white uppercase">
                  Operation Complete
                </h3>
                <p className="text-sm font-mono text-tactical-light mt-2">
                  {status === 'copy_success'
                    ? 'Data copied to clipboard.'
                    : 'File downloaded successfully.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DataNexus;
