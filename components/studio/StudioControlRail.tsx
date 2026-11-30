import React, { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  BrandingConfig,
  PlayerDerived,
  StudioAspectRatio,
  StudioBlendMode,
  StudioBrandkitId,
  StudioSplitMode,
  StudioStandingsLayout,
  StudioTemplateId,
  TeamData,
} from '../../types';
import {
  ASPECT_RATIO_LIST,
  BRANDKIT_LIST,
  BrandkitDefinition,
  TEXTURE_PATTERNS,
} from '../../lib/studioBrandkits';
import { StudioConfig, StudioVisibility } from '../../lib/useStudioState';
import { compressImage } from '../../lib/imageUtils';
import { useFeedback } from '../FeedbackProvider';
import { KitGraphicStage } from './KitGraphicStage';

interface StudioControlRailProps {
  config: StudioConfig;
  activeKit: BrandkitDefinition;
  branding: BrandingConfig;
  teams: TeamData[];
  allPlayers: Array<PlayerDerived & { teamName: string; teamRank: number }>;
  onSelectBrandkit: (id: StudioBrandkitId) => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onUpdateVisibility: (patch: Partial<StudioVisibility>) => void;
  onResetKit: () => void;
  onOpenAgencySettings: () => void;
}

type RailTab = 'template' | 'kit' | 'fx' | 'copy';

const TEMPLATE_OPTIONS: Array<{
  id: StudioTemplateId;
  label: string;
  desc: string;
}> = [
  { id: 'standings', label: 'Overall Standings', desc: 'Full lobby or 1–8 / 9–16 split' },
  { id: 'mvp', label: 'MVP & Top Fraggers', desc: 'Impact leader + top 5 ladder' },
  { id: 'faceoff', label: 'Head-to-Head Faceoff', desc: 'Two-team matchup & forecast' },
  { id: 'team-spotlight', label: 'Team Roster Poster', desc: 'Squad summary + 4 players' },
  { id: 'player-spotlight', label: 'Player Spotlight', desc: 'Individual combat poster' },
];

const SPLIT_OPTIONS: Array<{ id: StudioSplitMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: '1-8', label: '1–8' },
  { id: '9-16', label: '9–16' },
  { id: 'top-12', label: 'Top 12' },
];

const STANDINGS_LAYOUT_OPTIONS: Array<{
  id: StudioStandingsLayout;
  label: string;
}> = [
  { id: 'auto', label: 'Auto' },
  { id: 'hero', label: 'Hero #1' },
  { id: 'podium', label: 'Top 3' },
  { id: 'ladder', label: 'Ladder' },
];

const BLEND_MODES: Array<{ id: StudioBlendMode; label: string }> = [
  { id: 'multiply', label: 'Multiply' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'screen', label: 'Screen' },
  { id: 'soft-light', label: 'Soft Light' },
  { id: 'normal', label: 'Normal' },
];

const QUICK_ACCENTS = [
  '#FF2E00',
  '#FFDE00',
  '#0047FF',
  '#00B86B',
  '#FF7A00',
  '#E61624',
  '#00A3C4',
  '#0D0D0D',
];

export const StudioControlRail: React.FC<StudioControlRailProps> = ({
  config,
  activeKit,
  branding,
  teams,
  allPlayers,
  onSelectBrandkit,
  onUpdateConfig,
  onUpdateVisibility,
  onResetKit,
  onOpenAgencySettings,
}) => {
  const { showToast } = useFeedback();
  const [activeTab, setActiveTab] = useState<RailTab>('template');
  const bgUploadRef = useRef<HTMLInputElement>(null);

  const handleBackdropUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const target = e.target;
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1920, 1080, 0.85);
      onUpdateConfig({ customBackdropUrl: compressed });
      showToast('Custom Studio backdrop applied.', 'success');
    } catch (err) {
      console.error('Backdrop upload failed:', err);
      showToast('Could not process uploaded background image.', 'error');
    } finally {
      target.value = '';
    }
  };

  const tabs: Array<{ id: RailTab; label: string; icon: React.ReactNode }> = [
    { id: 'template', label: 'Layout', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'kit', label: 'Brandkit', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'fx', label: 'FX & BG', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'copy', label: 'Copy', icon: <Type className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="w-full lg:w-[304px] shrink-0 bg-[#111114] border border-white/10 rounded-sm flex flex-col overflow-hidden">
      {/* Rail Tabs */}
      <div className="grid grid-cols-4 border-b border-white/10 bg-black/40 p-1 gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-semibold rounded-sm transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="p-4 space-y-5 overflow-y-auto flex-1 max-h-[calc(100vh-220px)]">
        {/* TAB 1: LAYOUT & DATA */}
        {activeTab === 'template' && (
          <>
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-zinc-300">
                Graphic Template
              </h3>
              <div className="space-y-1.5">
                {TEMPLATE_OPTIONS.map((tpl) => {
                  const active = config.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onUpdateConfig({ templateId: tpl.id })}
                      className={`w-full text-left px-3 py-2.5 rounded-sm border transition-colors ${
                        active
                          ? 'bg-white text-black border-white'
                          : 'bg-black/40 text-zinc-200 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">
                        {tpl.label}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-zinc-700' : 'text-zinc-400'
                        }`}
                      >
                        {tpl.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Aspect Ratio */}
            <section className="space-y-2 pt-3 border-t border-white/10">
              <h3 className="text-xs font-semibold text-zinc-300">
                Aspect Ratio
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {ASPECT_RATIO_LIST.map((ratio) => {
                  const active = config.aspectRatio === ratio.id;
                  return (
                    <button
                      key={ratio.id}
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          aspectRatio: ratio.id as StudioAspectRatio,
                        })
                      }
                      className={`px-3 py-2 rounded-sm border text-left transition-colors ${
                        active
                          ? 'bg-tactical-red text-white border-tactical-red'
                          : 'bg-black/40 text-zinc-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold tabular-nums">
                        {ratio.label}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? 'text-white/85' : 'text-zinc-400'
                        }`}
                      >
                        {ratio.useCase}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Standings Split Pagination & Composition */}
            {config.templateId === 'standings' && (
              <>
                <section className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-zinc-300">
                      Rank Split
                    </h3>
                    <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                      {teams.length} teams
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 bg-black/50 p-1 rounded-sm border border-white/10">
                    {SPLIT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateConfig({ splitMode: opt.id })}
                        className={`py-1.5 text-[11px] font-mono font-semibold rounded-sm transition-colors whitespace-nowrap ${
                          config.splitMode === opt.id
                            ? 'bg-white text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2 pt-3 border-t border-white/10">
                  <h3 className="text-xs font-semibold text-zinc-300">
                    Table Composition
                  </h3>
                  <div className="grid grid-cols-4 gap-1 bg-black/50 p-1 rounded-sm border border-white/10">
                    {STANDINGS_LAYOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig({ standingsLayout: opt.id })
                        }
                        className={`py-1.5 text-[11px] font-mono font-semibold rounded-sm transition-colors whitespace-nowrap ${
                          config.standingsLayout === opt.id
                            ? 'bg-white text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* Faceoff Team Selectors */}
            {config.templateId === 'faceoff' && (
              <section className="space-y-3 pt-3 border-t border-white/10">
                <h3 className="text-xs font-semibold text-zinc-300">
                  Matchup Teams
                </h3>
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-zinc-400">Team A</span>
                    <select
                      value={config.focusTeamA}
                      onChange={(e) =>
                        onUpdateConfig({ focusTeamA: e.target.value })
                      }
                      className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                    >
                      {teams.map((t) => (
                        <option key={`a-${t.name}`} value={t.name}>
                          #{t.rank} {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-zinc-400">Team B</span>
                    <select
                      value={config.focusTeamB}
                      onChange={(e) =>
                        onUpdateConfig({ focusTeamB: e.target.value })
                      }
                      className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                    >
                      {teams.map((t) => (
                        <option key={`b-${t.name}`} value={t.name}>
                          #{t.rank} {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>
            )}

            {/* Team Spotlight Picker */}
            {config.templateId === 'team-spotlight' && (
              <section className="space-y-2 pt-3 border-t border-white/10">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-300">
                    Featured Squad
                  </span>
                  <select
                    value={config.focusTeamA}
                    onChange={(e) =>
                      onUpdateConfig({ focusTeamA: e.target.value })
                    }
                    className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                  >
                    {teams.map((t) => (
                      <option key={`spot-${t.name}`} value={t.name}>
                        #{t.rank} {t.name} ({t.totalPoints} pts)
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            )}

            {/* Player Spotlight Picker */}
            {config.templateId === 'player-spotlight' && (
              <section className="space-y-2 pt-3 border-t border-white/10">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-300">
                    Featured Player
                  </span>
                  <select
                    value={config.focusPlayer}
                    onChange={(e) =>
                      onUpdateConfig({ focusPlayer: e.target.value })
                    }
                    className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                  >
                    {allPlayers.map((p, idx) => (
                      <option
                        key={`p-${p.teamName}-${p.playerName}-${idx}`}
                        value={p.playerName}
                      >
                        {p.playerName} · {p.teamName} ({p.finishes} K)
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            )}
          </>
        )}

        {/* TAB 2: BRANDKIT & ACCENT */}
        {activeTab === 'kit' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-300">
                  Chroma Family Editions
                </h3>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  4 Colorways
                </span>
              </div>
              <div className="space-y-2">
                {BRANDKIT_LIST.map((kit) => {
                  const active = config.kitId === kit.id;
                  const tex = TEXTURE_PATTERNS[kit.textureKind];
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      onClick={() => onSelectBrandkit(kit.id)}
                      className={`w-full text-left rounded-sm border overflow-hidden transition-colors ${
                        active
                          ? 'border-white bg-white/[0.06]'
                          : 'border-white/10 bg-black/40 hover:border-white/25'
                      }`}
                    >
                      <div
                        className="h-14 w-full relative overflow-hidden"
                        style={{
                          backgroundColor: kit.palette.canvas,
                          backgroundImage: kit.palette.fallbackGradient,
                        }}
                      >
                        <KitGraphicStage
                          kit={kit}
                          accentColor={kit.palette.primary}
                          width={320}
                          height={80}
                          intensity={95}
                        />
                        <div
                          className="absolute inset-0 pointer-events-none opacity-45"
                          style={{
                            backgroundImage: tex.backgroundImage,
                            backgroundSize: tex.backgroundSize,
                          }}
                        />
                      </div>
                      <div
                        className="px-3 py-2 flex items-center justify-between gap-2 border-t"
                        style={{
                          backgroundColor: kit.palette.surface,
                          borderColor: kit.palette.border,
                        }}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-bold leading-tight truncate"
                            style={{ color: kit.palette.ink }}
                          >
                            {kit.name}
                          </div>
                          <div
                            className="text-[10px] mt-0.5 truncate"
                            style={{ color: kit.palette.mutedInk }}
                          >
                            {kit.subtitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="w-3 h-3 rounded-full border border-black/25"
                            style={{ backgroundColor: kit.palette.canvas }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-black/25"
                            style={{ backgroundColor: kit.palette.primary }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-black/25"
                            style={{ backgroundColor: kit.palette.secondary }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Accent Color Override */}
            <section className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300">
                  Override Kit Accent
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      useAgencyAccent: !config.useAgencyAccent,
                    })
                  }
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm border transition-colors ${
                    config.useAgencyAccent
                      ? 'bg-white text-black border-white'
                      : 'bg-black/40 text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  {config.useAgencyAccent ? 'Custom On' : 'Kit Default'}
                </button>
              </div>

              {config.useAgencyAccent && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ACCENTS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onUpdateConfig({ customAccentHex: hex })
                        }
                        aria-label={`Set accent color ${hex}`}
                        className={`w-6 h-6 rounded-sm border transition-transform hover:scale-110 ${
                          config.customAccentHex.toUpperCase() ===
                          hex.toUpperCase()
                            ? 'border-white ring-1 ring-white'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-black border border-white/15 rounded-sm px-2 flex-1">
                      <span className="text-xs font-mono text-zinc-500">#</span>
                      <input
                        value={config.customAccentHex.replace('#', '')}
                        onChange={(e) => {
                          const hex = e.target.value
                            .replace(/[^0-9a-fA-F]/g, '')
                            .slice(0, 6);
                          onUpdateConfig({ customAccentHex: `#${hex}` });
                        }}
                        className="bg-transparent text-xs font-mono text-white w-full py-1.5 px-1 outline-none uppercase"
                        maxLength={6}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          customAccentHex:
                            branding.accentColor || activeKit.palette.primary,
                        })
                      }
                      className="px-2.5 py-1.5 text-[11px] font-medium bg-white/5 hover:bg-white/10 border border-white/10 rounded-sm text-zinc-300 whitespace-nowrap"
                    >
                      Use Org
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 3: BACKDROP, TEXTURES & BLENDS */}
        {activeTab === 'fx' && (
          <>
            <section className="space-y-4">
              {/* Vector Shapes & Graphic Elements */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Shapes & Graphic Elements
                  </span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {config.scrimOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.scrimOpacity}
                  onChange={(e) =>
                    onUpdateConfig({ scrimOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              {/* Texture / Grain Intensity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Texture & Grain
                  </span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {config.textureIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.textureIntensity}
                  onChange={(e) =>
                    onUpdateConfig({
                      textureIntensity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              {/* Lighting Blend Power */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Lighting Blend Power
                  </span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {config.blendIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.blendIntensity}
                  onChange={(e) =>
                    onUpdateConfig({ blendIntensity: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              {/* 3D Color Saturation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Color Saturation
                  </span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {config.saturation}%
                  </span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={145}
                  value={config.saturation}
                  onChange={(e) =>
                    onUpdateConfig({ saturation: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              {/* 3D Tone / Brightness */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Tone & Brightness
                  </span>
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {config.toneBrightness}%
                  </span>
                </div>
                <input
                  type="range"
                  min={85}
                  max={118}
                  value={config.toneBrightness}
                  onChange={(e) =>
                    onUpdateConfig({ toneBrightness: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>
            </section>

            {/* Blend Mode Selector */}
            <section className="space-y-2 pt-3 border-t border-white/10">
              <h3 className="text-xs font-semibold text-zinc-300">
                Lighting Blend Mode
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {BLEND_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdateConfig({ blendMode: mode.id })}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-sm border transition-colors whitespace-nowrap ${
                      config.blendMode === mode.id
                        ? 'bg-white text-black border-white'
                        : 'bg-black/40 text-zinc-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Custom Backdrop Upload */}
            <section className="space-y-2.5 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-300">
                  Custom Backdrop Image
                </h3>
                {config.customBackdropUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({ customBackdropUrl: null })
                    }
                    className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>

              <input
                ref={bgUploadRef}
                type="file"
                accept="image/*"
                onChange={handleBackdropUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => bgUploadRef.current?.click()}
                className="w-full p-3 rounded-sm border border-dashed border-white/20 hover:border-white/40 bg-black/40 hover:bg-white/[0.03] transition-colors flex items-center justify-center gap-2 text-xs text-zinc-300"
              >
                {config.customBackdropUrl ? (
                  <>
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                    <span>Replace Custom Backdrop</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-zinc-400" />
                    <span>Upload Backdrop (PNG / JPG)</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-zinc-500">
                Optional: layer a custom image behind the {activeKit.name} graphic
                shapes, textures, and color blends.
              </p>
            </section>
          </>
        )}

        {/* TAB 4: HEADER COPY & VISIBILITY */}
        {activeTab === 'copy' && (
          <>
            <section className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-300">
                  Headline Override
                </span>
                <input
                  value={config.titleOverride}
                  onChange={(e) =>
                    onUpdateConfig({ titleOverride: e.target.value })
                  }
                  placeholder={branding.tournamentName || 'OVERALL STANDINGS'}
                  className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-300">
                  Stage / Scrim Slot
                </span>
                <input
                  value={config.subtitleOverride}
                  onChange={(e) =>
                    onUpdateConfig({ subtitleOverride: e.target.value })
                  }
                  placeholder="e.g. T1 SCRIMS · 9PM–10PM"
                  className="w-full bg-black border border-white/15 rounded-sm px-2.5 py-2 text-xs text-white focus:border-white outline-none"
                />
              </label>
            </section>

            <section className="space-y-2 pt-3 border-t border-white/10">
              <h3 className="text-xs font-semibold text-zinc-300">
                Visible Elements
              </h3>
              {(
                [
                  ['showTeamLogos', 'Team Logos & Crests'],
                  ['showPlayerPhotos', 'Player Portraits'],
                  ['showWwcd', 'WWCD Column / Wins'],
                  ['showDamage', 'Damage Metrics'],
                  ['showSponsors', 'Sponsor & Org Footer'],
                ] as Array<[keyof StudioVisibility, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-1.5 px-2.5 rounded-sm bg-black/35 border border-white/5 hover:border-white/15 cursor-pointer"
                >
                  <span className="text-xs text-zinc-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={config.visibility[key]}
                    onChange={(e) =>
                      onUpdateVisibility({ [key]: e.target.checked })
                    }
                    className="accent-white w-3.5 h-3.5 cursor-pointer"
                  />
                </label>
              ))}
            </section>

            <section className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={onOpenAgencySettings}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-sm bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Manage Org, Team & Player Assets</span>
              </button>
            </section>
          </>
        )}
      </div>

      {/* Rail Footer */}
      <div className="p-3 border-t border-white/10 bg-black/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 truncate">
          <Sparkles className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
          <span className="truncate">{activeKit.name}</span>
        </div>
        <button
          type="button"
          onClick={onResetKit}
          className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-sm transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" /> Reset Kit
        </button>
      </div>
    </aside>
  );
};
