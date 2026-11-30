import React, { useState } from 'react';
import {
  BrandingConfig,
  PlayerDerived,
  ScoringRules,
  TeamData,
} from '../../types';
import {
  ASPECT_RATIO_SPECS,
  BrandkitDefinition,
  getBlendLightingGradient,
  getSurfaceClipPath,
  hexToRgba,
  TEXTURE_PATTERNS,
} from '../../lib/studioBrandkits';
import {
  StudioConfig,
} from '../../lib/useStudioState';
import { KitGraphicStage } from './KitGraphicStage';
import { StandingsTemplate } from './templates/StandingsTemplate';
import { MvpTemplate } from './templates/MvpTemplate';
import { FaceoffTemplate } from './templates/FaceoffTemplate';
import {
  PlayerSpotlightTemplate,
  TeamSpotlightTemplate,
} from './templates/SpotlightTemplates';

interface StudioArtboardProps {
  artboardRef: React.RefObject<HTMLDivElement | null>;
  config: StudioConfig;
  kit: BrandkitDefinition;
  accentColor: string;
  teams: TeamData[];
  selectedTeamA: TeamData | null;
  selectedTeamB: TeamData | null;
  selectedPlayerEntry: { player: PlayerDerived; team: TeamData } | null;
  branding: BrandingConfig;
  scoringRules: ScoringRules;
  scopeLabel: string;
}

const DEFAULT_TITLES: Record<StudioConfig['templateId'], string> = {
  standings: 'OVERALL STANDINGS',
  mvp: 'TOURNAMENT MVP & TOP FRAGGERS',
  faceoff: 'HEAD-TO-HEAD FACEOFF',
  'team-spotlight': 'SQUAD SPOTLIGHT',
  'player-spotlight': 'PLAYER SPOTLIGHT',
};

const SPLIT_LABELS: Record<StudioConfig['splitMode'], string> = {
  all: 'FULL LOBBY',
  '1-8': 'RANKS 01 – 08',
  '9-16': 'RANKS 09 – 16',
  'top-12': 'TOP 12',
};

export const StudioArtboard: React.FC<StudioArtboardProps> = ({
  artboardRef,
  config,
  kit,
  accentColor,
  teams,
  selectedTeamA,
  selectedTeamB,
  selectedPlayerEntry,
  branding,
  scoringRules,
  scopeLabel,
}) => {
  const [bgFailed, setBgFailed] = useState(false);
  const spec = ASPECT_RATIO_SPECS[config.aspectRatio];
  const texture = TEXTURE_PATTERNS[kit.textureKind];
  const customImageSrc = config.customBackdropUrl;

  const activeDamageRule = scoringRules.activeMetrics?.damage ?? true;
  const effectiveShowDamage = config.visibility.showDamage && activeDamageRule;

  const defaultHeading =
    config.templateId === 'standings' && branding.tournamentName
      ? branding.tournamentName
      : DEFAULT_TITLES[config.templateId];

  const resolvedTitle = config.titleOverride.trim() || defaultHeading;

  const defaultSubtitleParts = [
    branding.tournamentStage || scopeLabel,
    config.templateId === 'standings' && config.splitMode !== 'all'
      ? SPLIT_LABELS[config.splitMode]
      : null,
  ].filter(Boolean);

  const resolvedSubtitle =
    config.subtitleOverride.trim() || defaultSubtitleParts.join(' · ');

  const sponsors = (branding.sponsorLogos || []).filter(Boolean);
  const isWide = config.aspectRatio === '16:9';
  const padX = isWide ? 72 : 54;
  const padY = isWide ? 52 : config.aspectRatio === '9:16' ? 68 : 48;

  const commonTemplateProps = {
    teams,
    branding,
    kit,
    accentColor,
    aspectRatio: config.aspectRatio,
    showTeamLogos: config.visibility.showTeamLogos,
    showPlayerPhotos: config.visibility.showPlayerPhotos,
    showWwcd: config.visibility.showWwcd,
    showDamage: effectiveShowDamage,
  };

  return (
    <div
      ref={artboardRef}
      className={`relative overflow-hidden select-none flex flex-col ${kit.bodyFontClass}`}
      style={{
        width: spec.width,
        height: spec.height,
        backgroundColor: kit.palette.canvas,
        backgroundImage: kit.palette.fallbackGradient,
        color: kit.palette.ink,
        filter: `saturate(${config.saturation}%) brightness(${config.toneBrightness}%)`,
      }}
    >
      {/* LAYER 1: Optional User-Uploaded Image (only if explicitly uploaded) */}
      {customImageSrc && !bgFailed && (
        <img
          src={customImageSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}

      {/* LAYER 2: Graphic Shapes, Geometric Angles, Reticles & Color Fields */}
      <KitGraphicStage
        kit={kit}
        accentColor={accentColor}
        width={spec.width}
        height={spec.height}
        intensity={config.scrimOpacity}
      />

      {/* LAYER 3: Optional Image Scrim when Custom Image is active */}
      {customImageSrc && !bgFailed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: hexToRgba(
              kit.palette.canvas,
              Math.max(0.2, Math.min(0.92, config.scrimOpacity / 100))
            ),
          }}
        />
      )}

      {/* LAYER 4: Atmospheric Lighting Mix-Blend Layer */}
      {config.blendIntensity > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: getBlendLightingGradient(
              kit.id,
              accentColor,
              kit.palette.secondary
            ),
            mixBlendMode: config.blendMode,
            opacity: config.blendIntensity / 100,
          }}
        />
      )}

      {/* LAYER 5: Procedural Inline SVG Texture Layer */}
      {config.textureIntensity > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: texture.backgroundImage,
            backgroundSize: texture.backgroundSize,
            backgroundRepeat: 'repeat',
            opacity: config.textureIntensity / 100,
          }}
        />
      )}

      {/* Unified Chroma Family Tri-Band Top Bar & Bottom Rule */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-2.5 flex pointer-events-none"
      >
        <div style={{ width: '62%', backgroundColor: accentColor }} />
        <div style={{ width: '24%', backgroundColor: kit.palette.secondary }} />
        <div style={{ width: '14%', backgroundColor: kit.palette.tertiary }} />
      </div>
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-1.5 pointer-events-none"
        style={{ backgroundColor: kit.palette.ink }}
      />

      {/* LAYER 5: Content Container (Header Chrome + Template Body + Footer) */}
      <div
        className="relative z-10 flex flex-col flex-1 min-h-0"
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: padY - 8,
        }}
      >
        {/* Kit Chrome Header */}
        <header
          className="shrink-0 flex items-end justify-between gap-8 pb-6 mb-7"
          style={{
            borderBottom:
              kit.surfaceStyle === 'editorial-hairline'
                ? `1px solid ${hexToRgba(accentColor, 0.45)}`
                : kit.surfaceStyle === 'broadcast-bar'
                ? `3px solid ${accentColor}`
                : `2px solid ${hexToRgba(accentColor, 0.55)}`,
          }}
        >
          <div className="min-w-0 flex-1">
            {/* Top Kicker Line */}
            <div className="flex items-center gap-4 mb-2.5">
              {branding.logoUrl && (
                <img
                  src={branding.logoUrl}
                  alt={branding.orgName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-auto max-w-[140px] object-contain"
                />
              )}
              <span
                className="font-mono text-[15px] font-bold uppercase tracking-[0.2em]"
                style={{ color: accentColor }}
              >
                {branding.orgName || 'FRAGLAB'}
              </span>
              <span
                aria-hidden="true"
                className="text-[15px]"
                style={{ color: kit.palette.mutedInk }}
              >
                /
              </span>
              <span
                className="font-mono text-[15px] font-semibold uppercase tracking-[0.14em] truncate"
                style={{ color: kit.palette.mutedInk }}
              >
                {resolvedSubtitle}
              </span>
            </div>

            {/* Display Title */}
            <h1
              className={`${kit.displayFontClass} ${kit.titleTracking} font-bold uppercase leading-[0.95] truncate`}
              style={{
                fontSize: isWide ? 66 : config.aspectRatio === '1:1' ? 50 : 56,
                color: kit.palette.ink,
              }}
            >
              {resolvedTitle}
            </h1>
          </div>

          {/* Right Header Lockup (Publisher Logo + Scope Pill-Free Callout) */}
          <div className="shrink-0 flex items-center gap-5">
            {branding.publisherLogoUrl && (
              <img
                src={branding.publisherLogoUrl}
                alt="Tournament Emblem"
                referrerPolicy="no-referrer"
                className="h-14 w-auto max-w-[160px] object-contain"
              />
            )}
            <div
              className="px-5 py-3 text-right tabular-nums"
              style={{
                backgroundColor:
                  kit.surfaceStyle === 'editorial-hairline'
                    ? 'transparent'
                    : kit.palette.surface,
                border:
                  kit.surfaceStyle === 'chamfer' ||
                  kit.surfaceStyle === 'arena-brutalist'
                    ? `2px solid ${kit.palette.ink}`
                    : `1.5px solid ${hexToRgba(accentColor, 0.55)}`,
                boxShadow:
                  kit.surfaceStyle === 'chamfer' ||
                  kit.surfaceStyle === 'arena-brutalist'
                    ? `4px 4px 0px ${kit.palette.ink}`
                    : undefined,
                clipPath: getSurfaceClipPath(kit.surfaceStyle, 'sm'),
              }}
            >
              <div
                className="font-mono text-[12px] font-bold uppercase tracking-[0.18em]"
                style={{ color: kit.palette.mutedInk }}
              >
                SCOPE
              </div>
              <div
                className="font-mono text-[20px] font-bold uppercase mt-0.5"
                style={{ color: kit.palette.ink }}
              >
                {scopeLabel}
              </div>
            </div>
          </div>
        </header>

        {/* Active Template Content */}
        <div className="flex-1 flex flex-col min-h-0">
          {config.templateId === 'standings' && (
            <StandingsTemplate
              {...commonTemplateProps}
              splitMode={config.splitMode}
              standingsLayout={config.standingsLayout}
            />
          )}

          {config.templateId === 'mvp' && (
            <MvpTemplate {...commonTemplateProps} />
          )}

          {config.templateId === 'faceoff' && (
            <FaceoffTemplate
              {...commonTemplateProps}
              teamA={selectedTeamA}
              teamB={selectedTeamB}
            />
          )}

          {config.templateId === 'team-spotlight' && (
            <TeamSpotlightTemplate
              {...commonTemplateProps}
              team={selectedTeamA}
            />
          )}

          {config.templateId === 'player-spotlight' && (
            <PlayerSpotlightTemplate
              {...commonTemplateProps}
              player={selectedPlayerEntry?.player || null}
              team={selectedPlayerEntry?.team || null}
            />
          )}
        </div>

        {/* LAYER 6: Publisher & Sponsor Footer */}
        {config.visibility.showSponsors && (
          <footer
            className="shrink-0 mt-7 pt-4 flex items-center justify-between gap-6"
            style={{
              borderTop: `1px solid ${kit.palette.border}`,
            }}
          >
            <div className="flex items-center gap-3 font-mono text-[14px] uppercase tracking-widest">
              <span style={{ color: kit.palette.ink }} className="font-bold">
                {branding.orgName || 'FRAGLAB'}
              </span>
              <span aria-hidden="true" style={{ color: kit.palette.mutedInk }}>
                ·
              </span>
              <span style={{ color: kit.palette.mutedInk }}>
                {teams.length} SQUADS
              </span>
              <span aria-hidden="true" style={{ color: kit.palette.mutedInk }}>
                ·
              </span>
              <span style={{ color: accentColor }}>{kit.name}</span>
            </div>

            {sponsors.length > 0 ? (
              <div className="flex items-center gap-6">
                <span
                  className="font-mono text-[12px] uppercase tracking-[0.18em]"
                  style={{ color: kit.palette.mutedInk }}
                >
                  PARTNERS
                </span>
                {sponsors.map((src, idx) => (
                  <img
                    key={`sponsor-${idx}`}
                    src={src}
                    alt={`Partner ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-9 w-auto max-w-[120px] object-contain opacity-90"
                  />
                ))}
              </div>
            ) : (
              <div
                className="font-mono text-[13px] uppercase tracking-[0.18em]"
                style={{ color: kit.palette.mutedInk }}
              >
                OFFICIAL TELEMETRY GRAPHIC
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  );
};
