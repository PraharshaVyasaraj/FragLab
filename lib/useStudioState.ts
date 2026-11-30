import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BrandingConfig,
  PlayerDerived,
  StudioAspectRatio,
  StudioBlendMode,
  StudioBrandkitId,
  StudioLaunchContext,
  StudioSplitMode,
  StudioStandingsLayout,
  StudioTemplateId,
  TeamData,
} from '../types';
import { BRANDKITS, BrandkitDefinition } from './studioBrandkits';

export interface StudioVisibility {
  showTeamLogos: boolean;
  showPlayerPhotos: boolean;
  showWwcd: boolean;
  showDamage: boolean;
  showSponsors: boolean;
}

export interface StudioConfig {
  kitId: StudioBrandkitId;
  templateId: StudioTemplateId;
  aspectRatio: StudioAspectRatio;
  splitMode: StudioSplitMode;
  standingsLayout: StudioStandingsLayout;
  scrimOpacity: number;
  textureIntensity: number;
  blendIntensity: number;
  saturation: number;
  toneBrightness: number;
  blendMode: StudioBlendMode;
  useAgencyAccent: boolean;
  customAccentHex: string;
  customBackdropUrl: string | null;
  titleOverride: string;
  subtitleOverride: string;
  focusTeamA: string;
  focusTeamB: string;
  focusPlayer: string;
  visibility: StudioVisibility;
}

const STORAGE_KEY = 'fraglab_studio_prefs_v2';

interface PersistedStudioPrefs {
  kitId: StudioBrandkitId;
  aspectRatio: StudioAspectRatio;
  standingsLayout: StudioStandingsLayout;
  scrimOpacity: number;
  textureIntensity: number;
  blendIntensity: number;
  saturation: number;
  toneBrightness: number;
  blendMode: StudioBlendMode;
  useAgencyAccent: boolean;
  visibility: StudioVisibility;
}

const DEFAULT_VISIBILITY: StudioVisibility = {
  showTeamLogos: true,
  showPlayerPhotos: true,
  showWwcd: true,
  showDamage: true,
  showSponsors: true,
};

const loadPersistedPrefs = (): Partial<PersistedStudioPrefs> => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedStudioPrefs>;
  } catch {
    return {};
  }
};

const buildInitialConfig = (
  branding: BrandingConfig,
  teams: TeamData[],
  launchContext?: StudioLaunchContext
): StudioConfig => {
  const saved = loadPersistedPrefs();
  const kitId: StudioBrandkitId =
    saved.kitId && BRANDKITS[saved.kitId] ? saved.kitId : 'neo-tokyo';
  const kit = BRANDKITS[kitId];
  const defaultTeamA = launchContext?.focusTeamA || teams[0]?.name || '';
  const defaultTeamB =
    launchContext?.focusTeamB ||
    teams.find((t) => t.name !== defaultTeamA)?.name ||
    teams[1]?.name ||
    defaultTeamA;

  const teamAObj = teams.find((t) => t.name === defaultTeamA) || teams[0];
  const defaultPlayer =
    launchContext?.focusPlayer ||
    teamAObj?.players[0]?.playerName ||
    '';

  return {
    kitId,
    templateId: launchContext?.initialTemplate || 'standings',
    aspectRatio: saved.aspectRatio || '16:9',
    splitMode: 'all',
    standingsLayout: saved.standingsLayout || 'auto',
    scrimOpacity: saved.scrimOpacity ?? kit.defaultScrimOpacity,
    textureIntensity: saved.textureIntensity ?? kit.defaultTextureIntensity,
    blendIntensity: saved.blendIntensity ?? kit.defaultBlendIntensity,
    saturation: saved.saturation ?? kit.defaultSaturation,
    toneBrightness: saved.toneBrightness ?? kit.defaultTone,
    blendMode: saved.blendMode || kit.defaultBlendMode,
    useAgencyAccent: saved.useAgencyAccent ?? false,
    customAccentHex: branding.accentColor || kit.palette.primary,
    customBackdropUrl: branding.customBackground || null,
    titleOverride: '',
    subtitleOverride: '',
    focusTeamA: defaultTeamA,
    focusTeamB: defaultTeamB,
    focusPlayer: defaultPlayer,
    visibility: {
      ...DEFAULT_VISIBILITY,
      ...(saved.visibility || {}),
    },
  };
};

export const useStudioState = (
  teams: TeamData[],
  branding: BrandingConfig,
  launchContext?: StudioLaunchContext
) => {
  const [config, setConfig] = useState<StudioConfig>(() =>
    buildInitialConfig(branding, teams, launchContext)
  );

  useEffect(() => {
    if (!launchContext) return;
    setConfig((prev) => {
      const nextTemplate = launchContext.initialTemplate || prev.templateId;
      const nextTeamA =
        launchContext.focusTeamA || prev.focusTeamA || teams[0]?.name || '';
      const nextTeamB =
        launchContext.focusTeamB ||
        prev.focusTeamB ||
        teams.find((t) => t.name !== nextTeamA)?.name ||
        teams[1]?.name ||
        nextTeamA;
      const nextPlayer =
        launchContext.focusPlayer || prev.focusPlayer || '';
      return {
        ...prev,
        templateId: nextTemplate,
        focusTeamA: nextTeamA,
        focusTeamB: nextTeamB,
        focusPlayer: nextPlayer,
      };
    });
  }, [
    launchContext?.initialTemplate,
    launchContext?.focusTeamA,
    launchContext?.focusTeamB,
    launchContext?.focusPlayer,
    teams,
  ]);

  useEffect(() => {
    if (teams.length === 0) return;
    setConfig((prev) => {
      const hasA = teams.some((t) => t.name === prev.focusTeamA);
      const teamAName = hasA ? prev.focusTeamA : teams[0].name;

      const hasB = teams.some(
        (t) => t.name === prev.focusTeamB && t.name !== teamAName
      );
      const teamBName = hasB
        ? prev.focusTeamB
        : teams.find((t) => t.name !== teamAName)?.name || teams[0].name;

      const allPlayers = teams.flatMap((t) =>
        t.players.map((p) => ({ name: p.playerName, team: t.name }))
      );
      const hasPlayer = allPlayers.some((p) => p.name === prev.focusPlayer);
      const teamAObj = teams.find((t) => t.name === teamAName);
      const playerName = hasPlayer
        ? prev.focusPlayer
        : teamAObj?.players[0]?.playerName || allPlayers[0]?.name || '';

      if (
        teamAName === prev.focusTeamA &&
        teamBName === prev.focusTeamB &&
        playerName === prev.focusPlayer
      ) {
        return prev;
      }

      return {
        ...prev,
        focusTeamA: teamAName,
        focusTeamB: teamBName,
        focusPlayer: playerName,
      };
    });
  }, [teams]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const toPersist: PersistedStudioPrefs = {
      kitId: config.kitId,
      aspectRatio: config.aspectRatio,
      standingsLayout: config.standingsLayout,
      scrimOpacity: config.scrimOpacity,
      textureIntensity: config.textureIntensity,
      blendIntensity: config.blendIntensity,
      saturation: config.saturation,
      toneBrightness: config.toneBrightness,
      blendMode: config.blendMode,
      useAgencyAccent: config.useAgencyAccent,
      visibility: config.visibility,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore quota issues in restricted environments
    }
  }, [
    config.kitId,
    config.aspectRatio,
    config.standingsLayout,
    config.scrimOpacity,
    config.textureIntensity,
    config.blendIntensity,
    config.saturation,
    config.toneBrightness,
    config.blendMode,
    config.useAgencyAccent,
    config.visibility,
  ]);

  const activeKit: BrandkitDefinition = BRANDKITS[config.kitId];

  const resolvedAccent = useMemo(() => {
    if (config.useAgencyAccent) {
      const hex = config.customAccentHex || branding.accentColor;
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
    }
    return activeKit.palette.primary;
  }, [
    config.useAgencyAccent,
    config.customAccentHex,
    branding.accentColor,
    activeKit,
  ]);

  const selectBrandkit = useCallback((kitId: StudioBrandkitId) => {
    const kit = BRANDKITS[kitId];
    setConfig((prev) => ({
      ...prev,
      kitId,
      scrimOpacity: kit.defaultScrimOpacity,
      textureIntensity: kit.defaultTextureIntensity,
      blendIntensity: kit.defaultBlendIntensity,
      saturation: kit.defaultSaturation,
      toneBrightness: kit.defaultTone,
      blendMode: kit.defaultBlendMode,
    }));
  }, []);

  const resetActiveKitDefaults = useCallback(() => {
    setConfig((prev) => {
      const kit = BRANDKITS[prev.kitId];
      return {
        ...prev,
        scrimOpacity: kit.defaultScrimOpacity,
        textureIntensity: kit.defaultTextureIntensity,
        blendIntensity: kit.defaultBlendIntensity,
        saturation: kit.defaultSaturation,
        toneBrightness: kit.defaultTone,
        blendMode: kit.defaultBlendMode,
        useAgencyAccent: false,
        customBackdropUrl: null,
        titleOverride: '',
        subtitleOverride: '',
        visibility: { ...DEFAULT_VISIBILITY },
      };
    });
  }, []);

  const updateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateVisibility = useCallback((patch: Partial<StudioVisibility>) => {
    setConfig((prev) => ({
      ...prev,
      visibility: { ...prev.visibility, ...patch },
    }));
  }, []);

  const allPlayers = useMemo(() => {
    return teams
      .flatMap((t) =>
        t.players.map((p) => ({
          ...p,
          teamName: t.name,
          teamRank: t.rank,
        }))
      )
      .sort((a, b) => b.impactScore - a.impactScore);
  }, [teams]);

  const selectedTeamA = useMemo(
    () => teams.find((t) => t.name === config.focusTeamA) || teams[0] || null,
    [teams, config.focusTeamA]
  );

  const selectedTeamB = useMemo(
    () =>
      teams.find((t) => t.name === config.focusTeamB) ||
      teams.find((t) => t.name !== selectedTeamA?.name) ||
      teams[1] ||
      teams[0] ||
      null,
    [teams, config.focusTeamB, selectedTeamA]
  );

  const selectedPlayerEntry: { player: PlayerDerived; team: TeamData } | null =
    useMemo(() => {
      for (const team of teams) {
        const match = team.players.find(
          (p) => p.playerName === config.focusPlayer
        );
        if (match) return { player: match, team };
      }
      if (teams[0] && teams[0].players[0]) {
        return { player: teams[0].players[0], team: teams[0] };
      }
      return null;
    }, [teams, config.focusPlayer]);

  return {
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
  };
};
