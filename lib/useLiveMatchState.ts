import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScoringRules, TeamData } from '../types';
import { DEFAULT_SCORING_RULES } from '../services/analyticsEngine';
import { useFeedback } from '../components/FeedbackProvider';

export interface LiveTeamState {
  id: string;
  name: string;
  kills: number;
  playersAlive: number;
  logoUrl?: string;
  tournamentPoints: number;
}

export interface LiveStandingTeam extends LiveTeamState {
  rank: number | null;
  placementPts: number;
  killPts: number;
  totalPoints: number;
  projectedTournamentTotal: number;
  status: 'ELIMINATED' | 'ALIVE';
}

export interface LiveState {
  teams: LiveTeamState[];
  eliminationStack: string[];
  matchId: string;
}

export interface CombatEvent {
  id: string;
  timestamp: number;
  attacker: string;
  victim: string;
  type: 'kill' | 'wipe';
  killsCredited: number;
}

const STORAGE_KEY = 'liveLab_state_v3';

const createDefaultTeams = (): LiveTeamState[] =>
  Array.from({ length: 16 }, (_, i) => ({
    id: `team-${i + 1}`,
    name: `OPERATOR_${(i + 1).toString().padStart(2, '0')}`,
    kills: 0,
    playersAlive: 4,
    tournamentPoints: 0,
  }));

const teamsFromTournament = (currentTeams: TeamData[]): LiveTeamState[] => {
  if (currentTeams.length === 0) return createDefaultTeams();
  return currentTeams.slice(0, 16).map((t, i) => ({
    id: `team-${i + 1}`,
    name: t.name,
    kills: 0,
    playersAlive: 4,
    logoUrl: t.logoUrl,
    tournamentPoints: t.totalPoints,
  }));
};

const isValidLiveTeam = (val: unknown): val is LiveTeamState => {
  if (typeof val !== 'object' || val === null) return false;
  const record = val as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.kills === 'number' &&
    Number.isFinite(record.kills) &&
    typeof record.playersAlive === 'number' &&
    Number.isFinite(record.playersAlive) &&
    typeof record.tournamentPoints === 'number' &&
    Number.isFinite(record.tournamentPoints)
  );
};

const loadPersistedLiveState = (currentTeams: TeamData[]): LiveState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        if (
          Array.isArray(record.teams) &&
          record.teams.length > 0 &&
          record.teams.every(isValidLiveTeam) &&
          Array.isArray(record.eliminationStack) &&
          record.eliminationStack.every((id) => typeof id === 'string') &&
          typeof record.matchId === 'string'
        ) {
          return {
            teams: record.teams,
            eliminationStack: record.eliminationStack,
            matchId: record.matchId,
          };
        }
      }
    }
  } catch (err) {
    console.error('Failed to parse persisted LiveMatchLab state:', err);
  }

  return {
    teams: teamsFromTournament(currentTeams),
    eliminationStack: [],
    matchId: `OP-SESSION-${Date.now().toString().slice(-4)}`,
  };
};

interface UseLiveMatchStateParams {
  currentTeams: TeamData[];
  scoringRules?: ScoringRules;
}

export const useLiveMatchState = ({
  currentTeams,
  scoringRules = DEFAULT_SCORING_RULES,
}: UseLiveMatchStateParams) => {
  const { showToast, confirm } = useFeedback();

  const [state, setState] = useState<LiveState>(() =>
    loadPersistedLiveState(currentTeams)
  );
  const [history, setHistory] = useState<LiveState[]>([]);
  const [combatLog, setCombatLog] = useState<CombatEvent[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [victimTeamId, setVictimTeamId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'match' | 'projected'>('match');
  const [screenFlash, setScreenFlash] = useState(false);

  const lastWPressRef = useRef<number>(0);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const triggerFlash = useCallback(() => {
    setScreenFlash(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setScreenFlash(false);
      flashTimerRef.current = null;
    }, 200);
  }, []);

  const addCombatEvent = useCallback(
    (type: 'kill' | 'wipe', attacker: string, victim: string, kills: number) => {
      const newEvent: CombatEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        attacker,
        victim,
        type,
        killsCredited: kills,
      };
      setCombatLog((prev) => [newEvent, ...prev].slice(0, 50));
    },
    []
  );

  const undo = useCallback(() => {
    setHistory((prevHistory) => {
      if (prevHistory.length === 0) return prevHistory;
      const last = prevHistory[prevHistory.length - 1];
      setState(last);
      showToast('Reverted last match action.', 'info');
      return prevHistory.slice(0, -1);
    });
  }, [showToast]);

  const renameTeam = useCallback((id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === id ? { ...t, name } : t)),
    }));
  }, []);

  const updateTeam = useCallback(
    (id: string, updates: Partial<Omit<LiveTeamState, 'id' | 'name'>>) => {
      setState((prev) => {
        const team = prev.teams.find((t) => t.id === id);
        if (!team) return prev;

        setHistory((prevHistory) => [...prevHistory.slice(-19), prev]);

        const nextStats = { ...team, ...updates };
        let nextStack = [...prev.eliminationStack];
        let wipeHappened = false;

        if (team.playersAlive > 0 && nextStats.playersAlive === 0) {
          if (!nextStack.includes(id)) {
            nextStack.push(id);
            wipeHappened = true;
          }
        } else if (team.playersAlive === 0 && nextStats.playersAlive > 0) {
          nextStack = nextStack.filter((stackId) => stackId !== id);
          showToast(`Squad restored: ${team.name}`, 'info');
        }

        if (wipeHappened) {
          addCombatEvent('wipe', 'SYSTEM', team.name, 0);
          showToast(`Squad wiped: ${team.name}`, 'warning');
          triggerFlash();
        }

        return {
          ...prev,
          teams: prev.teams.map((t) => (t.id === id ? nextStats : t)),
          eliminationStack: nextStack,
        };
      });
    },
    [addCombatEvent, showToast, triggerFlash]
  );

  const relationalKill = useCallback(
    (attackerId: string, victimId: string) => {
      if (attackerId === victimId) return;
      setState((prev) => {
        const attacker = prev.teams.find((t) => t.id === attackerId);
        const victim = prev.teams.find((t) => t.id === victimId);
        if (!attacker || !victim || victim.playersAlive === 0) return prev;

        setHistory((prevHistory) => [...prevHistory.slice(-19), prev]);

        const nextVictimAlive = victim.playersAlive - 1;
        const nextStack = [...prev.eliminationStack];
        let wipeHappened = false;

        if (nextVictimAlive === 0) {
          if (!nextStack.includes(victimId)) nextStack.push(victimId);
          wipeHappened = true;
          setVictimTeamId(null);
        }

        if (wipeHappened) {
          addCombatEvent('wipe', attacker.name, victim.name, 1);
          showToast(`${victim.name} wiped by ${attacker.name}`, 'warning');
          triggerFlash();
        } else {
          addCombatEvent('kill', attacker.name, victim.name, 1);
          showToast(`${attacker.name} eliminated 1 from ${victim.name}`, 'success');
        }

        return {
          ...prev,
          teams: prev.teams.map((t) => {
            if (t.id === attackerId) return { ...t, kills: t.kills + 1 };
            if (t.id === victimId) return { ...t, playersAlive: nextVictimAlive };
            return t;
          }),
          eliminationStack: nextStack,
        };
      });
    },
    [addCombatEvent, showToast, triggerFlash]
  );

  const syncFromTournament = useCallback(async () => {
    if (currentTeams.length === 0) {
      showToast('No tournament teams available to sync.', 'warning');
      return;
    }

    const hasLiveProgress =
      state.eliminationStack.length > 0 ||
      state.teams.some((t) => t.kills > 0 || t.playersAlive < 4);

    if (hasLiveProgress) {
      const approved = await confirm({
        title: 'SYNC TOURNAMENT TEAMS',
        message:
          'Syncing will replace the current live match squads and reset live kills and eliminations. Continue?',
        confirmLabel: 'Sync Squads',
        tone: 'danger',
      });
      if (!approved) return;
    }

    setHistory([]);
    setCombatLog([]);
    setSelectedTeamId(null);
    setVictimTeamId(null);
    setState({
      teams: teamsFromTournament(currentTeams),
      eliminationStack: [],
      matchId: `OP-SESSION-${Date.now().toString().slice(-4)}`,
    });
    showToast(`Synced ${Math.min(16, currentTeams.length)} tournament squads.`, 'success');
  }, [confirm, currentTeams, showToast, state.eliminationStack.length, state.teams]);

  const keyboardDepsRef = useRef({
    state,
    selectedTeamId,
    victimTeamId,
    undo,
    updateTeam,
    relationalKill,
    showToast,
  });

  keyboardDepsRef.current = {
    state,
    selectedTeamId,
    victimTeamId,
    undo,
    updateTeam,
    relationalKill,
    showToast,
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const {
        state: currentState,
        selectedTeamId: activeSelectedId,
        victimTeamId: activeVictimId,
        undo: triggerUndo,
        updateTeam: triggerUpdate,
        relationalKill: triggerRelationalKill,
        showToast: notify,
      } = keyboardDepsRef.current;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        triggerUndo();
        return;
      }

      if (e.key === 'Escape') {
        setSelectedTeamId(null);
        setVictimTeamId(null);
        return;
      }

      if (currentState.teams.length === 0) return;

      if (!activeSelectedId) {
        if (
          ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Tab'].includes(
            e.key
          )
        ) {
          e.preventDefault();
          setSelectedTeamId(currentState.teams[0].id);
        }
        return;
      }

      const currentIndex = currentState.teams.findIndex(
        (t) => t.id === activeSelectedId
      );
      if (currentIndex === -1) return;

      const gridCols = 4;
      const count = currentState.teams.length;

      if (!e.altKey) {
        if (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
          e.preventDefault();
          setSelectedTeamId(currentState.teams[(currentIndex + 1) % count].id);
          return;
        }
        if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
          e.preventDefault();
          setSelectedTeamId(
            currentState.teams[(currentIndex - 1 + count) % count].id
          );
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedTeamId(
            currentState.teams[(currentIndex + gridCols) % count].id
          );
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedTeamId(
            currentState.teams[(currentIndex - gridCols + count) % count].id
          );
          return;
        }
      }

      const team = currentState.teams[currentIndex];
      if (!team) return;

      if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        if (activeVictimId) {
          triggerRelationalKill(activeSelectedId, activeVictimId);
        } else {
          triggerUpdate(activeSelectedId, { kills: team.kills + 1 });
        }
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        triggerUpdate(activeSelectedId, { kills: Math.max(0, team.kills - 1) });
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        triggerUpdate(activeSelectedId, {
          playersAlive: parseInt(e.key, 10),
        });
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        triggerUpdate(activeSelectedId, { playersAlive: 4 });
      } else if (e.key.toLowerCase() === 'w') {
        e.preventDefault();
        const now = Date.now();
        if (now - lastWPressRef.current < 350) {
          triggerUpdate(activeSelectedId, { playersAlive: 0 });
          lastWPressRef.current = 0;
        } else {
          lastWPressRef.current = now;
          notify('Double-tap [W] to confirm squad wipe.', 'warning');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const standings: LiveStandingTeam[] = useMemo(() => {
    const totalTeams = state.teams.length;
    const remainingTeamsCount = Math.max(
      1,
      totalTeams - state.eliminationStack.length
    );
    const eliminationRankMap = new Map<string, number>();
    state.eliminationStack.forEach((teamId, index) => {
      eliminationRankMap.set(teamId, totalTeams - index);
    });

    const getPlacementPoints = (rankValue: number): number => {
      return (
        scoringRules.rankPoints[rankValue] ??
        scoringRules.belowThresholdPoints ??
        0
      );
    };

    return state.teams
      .map((team) => {
        const isEliminated = team.playersAlive === 0;
        const rank = isEliminated
          ? eliminationRankMap.get(team.id) ?? null
          : null;
        const placementPts = rank
          ? getPlacementPoints(rank)
          : getPlacementPoints(remainingTeamsCount);
        const killPts = team.kills * scoringRules.killMultiplier;
        const totalPoints = killPts + placementPts;
        const projectedTournamentTotal = team.tournamentPoints + totalPoints;

        return {
          ...team,
          rank,
          placementPts,
          killPts,
          totalPoints,
          projectedTournamentTotal,
          status: (isEliminated ? 'ELIMINATED' : 'ALIVE') as
            | 'ELIMINATED'
            | 'ALIVE',
        };
      })
      .sort((a, b) => {
        if (viewMode === 'projected') {
          return b.projectedTournamentTotal - a.projectedTournamentTotal;
        }
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.placementPts !== a.placementPts) {
          return b.placementPts - a.placementPts;
        }
        return b.kills - a.kills;
      });
  }, [scoringRules, state, viewMode]);

  return {
    state,
    standings,
    history,
    combatLog,
    selectedTeamId,
    setSelectedTeamId,
    victimTeamId,
    setVictimTeamId,
    viewMode,
    setViewMode,
    screenFlash,
    undo,
    renameTeam,
    updateTeam,
    syncFromTournament,
  };
};
