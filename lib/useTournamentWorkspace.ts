import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveWorkspaceView,
  BrandingConfig,
  MatchData,
  PlayerDerived,
  ScoringRules,
  TeamData,
  ViewScope,
} from '../types';
import {
  DEFAULT_SCORING_RULES,
  aggregateTournamentStats,
  recalculateMatchScores,
} from '../services/analyticsEngine';
import {
  DEFAULT_BRANDING,
  buildPublishedSnapshotJson,
  buildWorkspaceStateJson,
  downloadJsonContent,
  parseSavedStateJson,
} from './snapshotIO';
import { useFeedback } from '../components/FeedbackProvider';

export const useTournamentWorkspace = () => {
  const { showToast, confirm } = useFeedback();

  const [rawMatches, setRawMatches] = useState<MatchData[]>([]);
  const [scoringRules, setScoringRules] = useState<ScoringRules>(
    DEFAULT_SCORING_RULES
  );
  const [brandingConfig, setBrandingConfig] = useState<BrandingConfig>(() => ({
    ...DEFAULT_BRANDING,
  }));
  const [workflowStep, setWorkflowStep] = useState<'ingestion' | 'analysis'>(
    'ingestion'
  );

  const [viewScope, setViewScope] = useState<ViewScope>({ type: 'tournament' });
  const [activeView, setActiveView] = useState<ActiveWorkspaceView>({
    type: 'dashboard',
  });

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isAgencyOpen, setIsAgencyOpen] = useState(false);
  const [isNexusOpen, setIsNexusOpen] = useState(false);

  const [isSnapshotMode, setIsSnapshotMode] = useState(false);
  const [snapshotMeta, setSnapshotMeta] = useState<{
    version: string;
    timestamp: number;
    hash: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const loadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const candidate = event.state as ActiveWorkspaceView | null;
      if (candidate && typeof candidate.type === 'string') {
        setActiveView(candidate);
      } else {
        setActiveView({ type: 'dashboard' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((view: ActiveWorkspaceView) => {
    setActiveView(view);
    window.history.pushState(view, '');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsRulesOpen(false);
        setIsAgencyOpen(false);
        setIsNexusOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { displayData: currentDisplayData, filteredMatches: currentFilteredMatches } =
    useMemo(() => {
      let matchesToProcess: MatchData[] = [];
      if (viewScope.type === 'tournament') {
        matchesToProcess = rawMatches;
      } else if (viewScope.type === 'day') {
        matchesToProcess = rawMatches.filter((m) => m.day === viewScope.day);
      } else if (viewScope.type === 'match') {
        const match = rawMatches.find((m) => m.id === viewScope.matchId);
        matchesToProcess = match ? [match] : [];
      }

      const filteredMatches = recalculateMatchScores(
        matchesToProcess,
        scoringRules
      );
      const displayData = aggregateTournamentStats(filteredMatches);
      return { displayData, filteredMatches };
    }, [viewScope, rawMatches, scoringRules]);

  const structure = useMemo(() => {
    const days = Array.from<number>(
      new Set(rawMatches.map((m) => m.day))
    ).sort((a, b) => a - b);
    const matchesByDay: Record<number, MatchData[]> = {};
    days.forEach((d) => {
      matchesByDay[d] = rawMatches
        .filter((m) => m.day === d)
        .sort((a, b) => a.matchInDay - b.matchInDay);
    });
    return { days, matchesByDay };
  }, [rawMatches]);

  useEffect(() => {
    if (activeView.type === 'team') {
      const exists = currentDisplayData.some(
        (t) => t.name === activeView.teamName
      );
      if (!exists && currentDisplayData.length > 0) {
        setActiveView({ type: 'dashboard' });
      }
    } else if (activeView.type === 'player') {
      const team = currentDisplayData.find(
        (t) => t.name === activeView.teamName
      );
      if (team) {
        const playerExists = team.players.some(
          (p) => p.playerName === activeView.playerName
        );
        if (!playerExists) {
          setActiveView({ type: 'team', teamName: activeView.teamName });
        }
      } else if (currentDisplayData.length > 0) {
        setActiveView({ type: 'dashboard' });
      }
    }
  }, [currentDisplayData, activeView]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (rawMatches.length > 0 && !isSnapshotMode) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [rawMatches.length, isSnapshotMode]);

  const handleLoading = useCallback((loading: boolean, message: string) => {
    setIsLoading(loading);
    setLoadingMessage(message);
  }, []);

  const handleDataLoaded = useCallback(
    async (matches: MatchData[]) => {
      if (matches.length > 0) {
        handleLoading(true, 'Aggregating Tournament Data...');
        setRawMatches(matches);
        setWorkflowStep('analysis');
      } else {
        setWorkflowStep('analysis');
      }
      handleLoading(false, '');
    },
    [handleLoading]
  );

  const handleReset = useCallback(async () => {
    const confirmed = await confirm({
      title: 'RESET CURRENT OPERATION',
      message:
        'Are you sure you want to reset the current operation? All unsaved data and active analytics will be cleared.',
      confirmLabel: 'Reset Operation',
      tone: 'danger',
    });
    if (!confirmed) return;

    setWorkflowStep('ingestion');
    setRawMatches([]);
    setScoringRules(DEFAULT_SCORING_RULES);
    setViewScope({ type: 'tournament' });
    setActiveView({ type: 'dashboard' });
    setIsSnapshotMode(false);
    setSnapshotMeta(null);
    window.history.pushState(null, '', window.location.pathname);
    showToast('Operation cleared.', 'info');
  }, [confirm, showToast]);

  const handleTeamClick = useCallback(
    (team: TeamData) => {
      navigateTo({ type: 'team', teamName: team.name });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigateTo]
  );

  const handlePlayerClick = useCallback(
    (
      player: PlayerDerived,
      teamName?: string,
      from: 'dashboard' | 'team' = 'dashboard'
    ) => {
      const resolvedTeamName =
        teamName ||
        (activeView.type === 'team' ? activeView.teamName : player.teamName);
      navigateTo({
        type: 'player',
        playerName: player.playerName,
        teamName: resolvedTeamName,
        from,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeView, navigateTo]
  );

  const handleExportState = useCallback(() => {
    const payload = buildWorkspaceStateJson(
      rawMatches,
      scoringRules,
      brandingConfig,
      workflowStep
    );
    const orgSlug =
      brandingConfig.orgName.trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'fraglab';
    downloadJsonContent(
      payload,
      `${orgSlug.toLowerCase()}_workspace_${new Date().toISOString().split('T')[0]}.json`
    );
    showToast('Workspace state downloaded.', 'success');
  }, [brandingConfig, rawMatches, scoringRules, showToast, workflowStep]);

  const handlePublishSnapshot = useCallback(() => {
    if (!rawMatches.length) return;
    const payload = buildPublishedSnapshotJson(
      rawMatches,
      scoringRules,
      brandingConfig
    );
    downloadJsonContent(
      payload,
      `SNAPSHOT_${brandingConfig.orgName.replace(/\s+/g, '_')}_${Date.now()}.json`
    );
    showToast('Read-only snapshot published.', 'success');
  }, [brandingConfig, rawMatches, scoringRules, showToast]);

  const handleLoadState = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      const target = e.target;
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const result = parseSavedStateJson(String(event.target?.result || ''));
        if ('error' in result) {
          showToast(result.error, 'error');
          return;
        }

        if (result.kind === 'snapshot') {
          const { snapshot } = result;
          setRawMatches(snapshot.data.matches);
          setScoringRules(snapshot.config.rules);
          setBrandingConfig(snapshot.config.branding);
          setWorkflowStep('analysis');

          setIsSnapshotMode(true);
          setSnapshotMeta({
            version: snapshot.meta.version,
            timestamp: snapshot.meta.timestamp,
            hash: snapshot.meta.hash,
          });
          setViewScope({ type: 'tournament' });
          setActiveView({ type: 'dashboard' });
          showToast(
            `Snapshot loaded: ${snapshot.meta.label || 'Archive'} (Read-Only)`,
            'success'
          );
          return;
        }

        setRawMatches(result.matches);
        setScoringRules(result.rules);
        setBrandingConfig(result.branding);
        setWorkflowStep(result.workflowStep);

        setViewScope({ type: 'tournament' });
        setActiveView({ type: 'dashboard' });
        setIsSnapshotMode(false);
        setSnapshotMeta(null);

        showToast(
          `Workspace loaded (v${result.version}). ${result.matches.length} matches restored.`,
          'success'
        );
      };
      reader.readAsText(file);
      target.value = '';
    },
    [showToast]
  );

  const activeTeamData =
    activeView.type === 'team' || activeView.type === 'player'
      ? currentDisplayData.find((t) => t.name === activeView.teamName) || null
      : null;

  const activePlayerData =
    activeView.type === 'player' && activeTeamData
      ? activeTeamData.players.find(
          (p) => p.playerName === activeView.playerName
        ) || null
      : null;

  const ingestionContext = useMemo(() => {
    if (viewScope.type === 'day') return { day: viewScope.day, match: 1 };
    if (viewScope.type === 'match') {
      const parts = viewScope.matchId.match(/d(\d+)-m(\d+)/);
      if (parts) {
        return {
          day: parseInt(parts[1], 10),
          match: parseInt(parts[2], 10),
        };
      }
    }
    return {};
  }, [viewScope]);

  return {
    rawMatches,
    setRawMatches,
    scoringRules,
    setScoringRules,
    brandingConfig,
    setBrandingConfig,
    workflowStep,
    setWorkflowStep,
    viewScope,
    setViewScope,
    activeView,
    navigateTo,
    isRulesOpen,
    setIsRulesOpen,
    isAgencyOpen,
    setIsAgencyOpen,
    isNexusOpen,
    setIsNexusOpen,
    isSnapshotMode,
    snapshotMeta,
    isLoading,
    loadingMessage,
    loadInputRef,
    currentDisplayData,
    currentFilteredMatches,
    structure,
    activeTeamData,
    activePlayerData,
    ingestionContext,
    handleLoading,
    handleDataLoaded,
    handleReset,
    handleTeamClick,
    handlePlayerClick,
    handleExportState,
    handlePublishSnapshot,
    handleLoadState,
  };
};
