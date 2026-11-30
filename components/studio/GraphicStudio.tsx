import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  Package,
  Play,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BrandingConfig,
  ScoringRules,
  StudioLaunchContext,
  StudioSplitMode,
  StudioTemplateId,
  TeamData,
  ViewScope,
} from '../../types';
import {
  ASPECT_RATIO_SPECS,
  BRANDKIT_LIST,
} from '../../lib/studioBrandkits';
import { useStudioState } from '../../lib/useStudioState';
import { useStudioExport } from '../../lib/useStudioExport';
import { StudioControlRail } from './StudioControlRail';
import { StudioArtboard } from './StudioArtboard';

interface GraphicStudioProps {
  teams: TeamData[];
  branding: BrandingConfig;
  scoringRules: ScoringRules;
  viewScope: ViewScope;
  days: number[];
  onScopeChange: (scope: ViewScope) => void;
  launchContext?: StudioLaunchContext;
  onOpenAgencySettings: () => void;
  onEditSource: () => void;
  onLoadDemo: () => void;
}

export const GraphicStudio: React.FC<GraphicStudioProps> = ({
  teams,
  branding,
  scoringRules,
  viewScope,
  days,
  onScopeChange,
  launchContext,
  onOpenAgencySettings,
  onEditSource,
  onLoadDemo,
}) => {
  const artboardRef = useRef<HTMLDivElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState<number>(0.45);
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [copiedRecently, setCopiedRecently] = useState(false);

  const {
    config,
    activeKit,
    resolvedAccent,
    allPlayers,
    selectedTeamA,
    selectedTeamB,
    selectedPlayerEntry,
    selectBrandkit,
    resetActiveKitDefaults,
    updateConfig,
    updateVisibility,
  } = useStudioState(teams, branding, launchContext);

  const spec = ASPECT_RATIO_SPECS[config.aspectRatio];

  const scopeLabel =
    viewScope.type === 'tournament'
      ? 'Full Tournament'
      : viewScope.type === 'day'
      ? `Day ${viewScope.day}`
      : `Match ${viewScope.matchId.toUpperCase()}`;

  const handleTempSwitch = useCallback(
    (templateId: StudioTemplateId, splitMode: StudioSplitMode) => {
      updateConfig({ templateId, splitMode });
    },
    [updateConfig]
  );

  const {
    exportingAction,
    downloadPng,
    copyImageToClipboard,
    downloadPdf,
    exportPack,
  } = useStudioExport({
    artboardRef,
    aspectRatio: config.aspectRatio,
    kitId: config.kitId,
    templateId: config.templateId,
    orgName: branding.orgName,
    scopeSlug: scopeLabel,
    teamCount: teams.length,
    currentSplit: config.splitMode,
    onTempSwitch: handleTempSwitch,
  });

  // Measure live stage well and auto-fit artboard cleanly
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const recalc = () => {
      const rect = el.getBoundingClientRect();
      const padX = 48;
      const padY = 84;
      const availW = Math.max(240, rect.width - padX);
      const availH = Math.max(240, rect.height - padY);
      const nextFit = Math.min(availW / spec.width, availH / spec.height, 1);
      setFitScale(nextFit);
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => observer.disconnect();
  }, [spec.width, spec.height]);

  const effectiveScale = Math.max(0.15, Math.min(1.25, fitScale * zoomMultiplier));

  const handleCopy = async () => {
    await copyImageToClipboard();
    setCopiedRecently(true);
    setTimeout(() => setCopiedRecently(false), 1800);
  };

  if (teams.length === 0) {
    return (
      <div className="bg-[#111114] border border-white/10 rounded-sm p-10 text-center max-w-xl mx-auto my-12">
        <div className="w-11 h-11 mx-auto mb-4 rounded-sm bg-white/5 border border-white/10 flex items-center justify-center text-zinc-300">
          <Layers className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-white">
          No Match Telemetry In This Scope
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          Import match data or switch to a populated day to generate Standings,
          MVP, Faceoff, and Spotlight graphics in the Studio.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onEditSource}
            className="flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-semibold rounded-sm hover:bg-zinc-200 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> Edit Source
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-zinc-200 text-xs font-semibold rounded-sm hover:bg-white/10 transition-colors"
          >
            <Play className="w-3.5 h-3.5" /> Load Demo
          </button>
        </div>
      </div>
    );
  }

  const isBusy = exportingAction !== null;

  return (
    <div className="space-y-4">
      {/* Top Studio Bar */}
      <div className="bg-[#111114] border border-white/10 rounded-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Quick Brandkit Switcher + Scope */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-sm">
            {BRANDKIT_LIST.map((kit) => {
              const active = config.kitId === kit.id;
              return (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => selectBrandkit(kit.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: kit.palette.primary }}
                  />
                  <span>{kit.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden xl:flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-sm">
            <button
              type="button"
              onClick={() => onScopeChange({ type: 'tournament' })}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                viewScope.type === 'tournament'
                  ? 'bg-zinc-200 text-black font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              All
            </button>
            {days.map((d) => (
              <button
                key={`studio-day-${d}`}
                type="button"
                onClick={() => onScopeChange({ type: 'day', day: d })}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  viewScope.type === 'day' && viewScope.day === d
                    ? 'bg-tactical-red text-white font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Day {d}
              </button>
            ))}
          </div>
        </div>

        {/* Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-sm bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {exportingAction === 'copy' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : copiedRecently ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>Copy Image</span>
          </button>

          <button
            type="button"
            onClick={downloadPng}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-sm bg-tactical-red hover:bg-red-600 text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {exportingAction === 'png' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={downloadPdf}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {exportingAction === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={exportPack}
            disabled={isBusy}
            title="Download Standings + MVP PNG Pack for the current scope"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {exportingAction === 'pack' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Package className="w-3.5 h-3.5" />
            )}
            <span>Export Pack</span>
          </button>
        </div>
      </div>

      {/* Main Split Workbench */}
      <div className="flex flex-col lg:flex-row gap-4 items-stretch min-h-[680px]">
        <StudioControlRail
          config={config}
          activeKit={activeKit}
          branding={branding}
          teams={teams}
          allPlayers={allPlayers}
          onSelectBrandkit={selectBrandkit}
          onUpdateConfig={updateConfig}
          onUpdateVisibility={updateVisibility}
          onResetKit={resetActiveKitDefaults}
          onOpenAgencySettings={onOpenAgencySettings}
        />

        {/* Auto-Scaled Preview Well */}
        <div
          ref={stageContainerRef}
          className="flex-1 min-w-0 min-h-[540px] lg:min-h-[680px] bg-[#0B0B0E] border border-white/10 rounded-sm relative overflow-hidden flex items-center justify-center p-6 pb-16"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Scaled Wrapper */}
          <div
            className="relative shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            style={{
              width: spec.width * effectiveScale,
              height: spec.height * effectiveScale,
            }}
          >
            <div
              style={{
                width: spec.width,
                height: spec.height,
                transform: `scale(${effectiveScale})`,
                transformOrigin: 'top left',
              }}
            >
              <StudioArtboard
                artboardRef={artboardRef}
                config={config}
                kit={activeKit}
                accentColor={resolvedAccent}
                teams={teams}
                selectedTeamA={selectedTeamA}
                selectedTeamB={selectedTeamB}
                selectedPlayerEntry={selectedPlayerEntry}
                branding={branding}
                scoringRules={scoringRules}
                scopeLabel={scopeLabel}
              />
            </div>
          </div>

          {/* Floating Bottom Stage Readout & Zoom Controls */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#111114]/95 border border-white/15 rounded-sm px-3 py-1.5 flex items-center gap-3 text-[11px] font-mono text-zinc-300 tabular-nums">
            <span>
              {spec.width} × {spec.height}
            </span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>{spec.label}</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setZoomMultiplier((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))
                }
                aria-label="Zoom out"
                className="p-1 text-zinc-400 hover:text-white transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-white">
                {Math.round(effectiveScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoomMultiplier((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))
                }
                aria-label="Zoom in"
                className="p-1 text-zinc-400 hover:text-white transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomMultiplier(1)}
                aria-label="Fit to viewport"
                title="Fit to viewport"
                className="p-1 text-zinc-400 hover:text-white transition-colors"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
