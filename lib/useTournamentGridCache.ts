import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MatchData, TeamMatchStats } from '../types';
import {
  buildSlotDetailsMap,
  createEmptyGridRows,
  getMatchId,
  teamsToGridRows,
  BatchParseResult,
} from './ingestionParsers';
import { GridRow } from './useTacticalGrid';

export interface InputCacheEntry {
  csvText: string;
  gridRows: GridRow[];
  slotListText: string;
}

interface UseTournamentGridCacheProps {
  initialData?: MatchData[];
  initialDay?: number;
  initialMatch?: number;
  readOnly?: boolean;
}

export function useTournamentGridCache({
  initialData,
  initialDay,
  initialMatch,
  readOnly = false,
}: UseTournamentGridCacheProps) {
  const [inputCache, setInputCache] = useState<Record<string, InputCacheEntry>>({});
  const [tournamentData, setTournamentData] = useState<
    Record<number, Record<number, TeamMatchStats[]>>
  >({
    1: { 1: [] },
  });
  const [activeDay, setActiveDay] = useState<number>(1);
  const [activeMatch, setActiveMatch] = useState<number>(1);
  const hasHydratedInitialSelectionRef = useRef(false);

  const currentMatchId = getMatchId(activeDay, activeMatch);

  useEffect(() => {
    if (!initialData || initialData.length === 0) return;

    const newData: Record<number, Record<number, TeamMatchStats[]>> = {};
    const rowsByMatchId: Record<string, GridRow[]> = {};
    let maxDay = 1;
    let lastMatch = 1;

    initialData.forEach((match) => {
      if (!newData[match.day]) newData[match.day] = {};
      newData[match.day][match.matchInDay] = match.teams;

      const matchId = getMatchId(match.day, match.matchInDay);
      rowsByMatchId[matchId] = teamsToGridRows(match.teams, 10);

      if (match.day > maxDay) {
        maxDay = match.day;
        lastMatch = match.matchInDay;
      } else if (match.day === maxDay && match.matchInDay > lastMatch) {
        lastMatch = match.matchInDay;
      }
    });

    setTournamentData(newData);
    setInputCache((prev) => {
      const next: Record<string, InputCacheEntry> = { ...prev };
      Object.entries(rowsByMatchId).forEach(([matchId, gridRows]) => {
        const existing = prev[matchId];
        next[matchId] = {
          csvText: existing?.csvText || '',
          slotListText: existing?.slotListText || '',
          gridRows,
        };
      });
      return next;
    });

    if (initialDay !== undefined && initialMatch !== undefined) {
      setActiveDay(initialDay);
      setActiveMatch(initialMatch);
      hasHydratedInitialSelectionRef.current = true;
    } else if (!hasHydratedInitialSelectionRef.current) {
      setActiveDay(maxDay);
      setActiveMatch(lastMatch);
      hasHydratedInitialSelectionRef.current = true;
    }
  }, [initialData, initialDay, initialMatch]);

  const updateCache = useCallback(
    <K extends keyof InputCacheEntry>(type: K, value: InputCacheEntry[K]) => {
      if (readOnly) return;
      setInputCache((prev) => {
        const existing = prev[currentMatchId] || {
          csvText: '',
          gridRows: createEmptyGridRows(25),
          slotListText: '',
        };
        return {
          ...prev,
          [currentMatchId]: {
            ...existing,
            [type]: value,
          },
        };
      });
    },
    [currentMatchId, readOnly]
  );

  const currentCsvText = inputCache[currentMatchId]?.csvText || '';
  const currentGridRows = useMemo(
    () => inputCache[currentMatchId]?.gridRows || createEmptyGridRows(25),
    [inputCache, currentMatchId]
  );
  const currentSlotListText = inputCache[currentMatchId]?.slotListText || '';

  const currentSlotDetailsMap = useMemo(
    () => buildSlotDetailsMap(currentSlotListText),
    [currentSlotListText]
  );

  const currentSlotMap = useMemo(() => {
    const map: Record<number, string> = {};
    Object.entries(currentSlotDetailsMap).forEach(([slotStr, detail]) => {
      map[parseInt(slotStr, 10)] = detail.teamName;
    });
    return map;
  }, [currentSlotDetailsMap]);

  const days = useMemo(
    () => Object.keys(tournamentData).map(Number).sort((a, b) => a - b),
    [tournamentData]
  );

  const matchesInActiveDay = useMemo(
    () =>
      Object.keys(tournamentData[activeDay] || {})
        .map(Number)
        .sort((a, b) => a - b),
    [tournamentData, activeDay]
  );

  const totalMatches = useMemo(
    () =>
      days.reduce(
        (acc, d) => acc + Object.keys(tournamentData[d] || {}).length,
        0
      ),
    [days, tournamentData]
  );

  const selectDay = useCallback(
    (day: number) => {
      const matchesInDay = Object.keys(tournamentData[day] || {})
        .map(Number)
        .sort((a, b) => a - b);
      setActiveDay(day);
      setActiveMatch(matchesInDay[0] || 1);
    },
    [tournamentData]
  );

  const addDay = useCallback(() => {
    if (readOnly) return;
    const newDay = days.length > 0 ? Math.max(...days) + 1 : 1;
    setTournamentData((prev) => ({ ...prev, [newDay]: { 1: [] } }));
    setActiveDay(newDay);
    setActiveMatch(1);
  }, [days, readOnly]);

  const deleteDay = useCallback(
    (dayToDelete: number) => {
      if (readOnly || days.length <= 1) return;

      const remainingDays = days.filter((d) => d !== dayToDelete);
      const nextDay =
        activeDay === dayToDelete
          ? remainingDays[remainingDays.length - 1]
          : activeDay;

      setTournamentData((prev) => {
        const next = { ...prev };
        delete next[dayToDelete];
        if (activeDay === dayToDelete) {
          const nextMatches = Object.keys(next[nextDay] || {})
            .map(Number)
            .sort((a, b) => a - b);
          setActiveDay(nextDay);
          setActiveMatch(nextMatches[0] || 1);
        }
        return next;
      });
    },
    [activeDay, days, readOnly]
  );

  const addMatchToDay = useCallback(
    (day: number) => {
      if (readOnly) return;
      const existingMatches = Object.keys(tournamentData[day] || {}).map(Number);
      const newMatch =
        existingMatches.length > 0 ? Math.max(...existingMatches) + 1 : 1;
      setTournamentData((prev) => ({
        ...prev,
        [day]: { ...(prev[day] || {}), [newMatch]: [] },
      }));
      setActiveMatch(newMatch);
    },
    [readOnly, tournamentData]
  );

  const deleteMatch = useCallback(
    (day: number, matchToDelete: number) => {
      if (readOnly) return;
      const existingMatches = Object.keys(tournamentData[day] || {})
        .map(Number)
        .sort((a, b) => a - b);
      if (existingMatches.length <= 1) return;

      const remainingMatches = existingMatches.filter((m) => m !== matchToDelete);
      setTournamentData((prev) => {
        const dayData = { ...(prev[day] || {}) };
        delete dayData[matchToDelete];
        return { ...prev, [day]: dayData };
      });
      if (activeMatch === matchToDelete) {
        setActiveMatch(remainingMatches[remainingMatches.length - 1] || 1);
      }
    },
    [activeMatch, readOnly, tournamentData]
  );

  const updateMatchData = useCallback(
    (day: number, match: number, newData: TeamMatchStats[]) => {
      if (readOnly) return;
      setTournamentData((prev) => ({
        ...prev,
        [day]: { ...(prev[day] || {}), [match]: newData },
      }));
    },
    [readOnly]
  );

  const mergeBatchResult = useCallback(
    (result: BatchParseResult) => {
      if (readOnly) return;

      setTournamentData((prev) => {
        const updated = { ...prev };
        Object.entries(result.matchesByDay).forEach(([dayStr, dayMatches]) => {
          const dayNum = parseInt(dayStr, 10);
          updated[dayNum] = { ...(updated[dayNum] || {}), ...dayMatches };
        });
        return updated;
      });

      setInputCache((prev) => {
        const nextCache = { ...prev };
        Object.entries(result.gridRowsByMatchId).forEach(([mId, gridRows]) => {
          nextCache[mId] = {
            ...(nextCache[mId] || { csvText: '', slotListText: '' }),
            gridRows,
          };
        });
        return nextCache;
      });

      if (result.firstDay > 0) {
        setActiveDay(result.firstDay);
        setActiveMatch(result.firstMatch);
      }
    },
    [readOnly]
  );

  const applyStandardizedTeamNames = useCallback(
    (
      nameMap: Record<string, string>,
      scope: 'current' | 'global',
      pushCurrentHistory: (rows: GridRow[]) => void
    ) => {
      if (readOnly) return;

      const normalizedMap: Record<string, string> = {};
      Object.entries(nameMap).forEach(([rawKey, targetVal]) => {
        const cleanKey = rawKey.trim();
        const cleanTarget = targetVal.trim();
        if (cleanKey && cleanTarget) {
          normalizedMap[cleanKey] = cleanTarget;
        }
      });

      if (scope === 'current') {
        pushCurrentHistory(currentGridRows);
        const newRows = currentGridRows.map((row) => {
          const trimmedTeam = row.team?.trim();
          if (trimmedTeam && normalizedMap[trimmedTeam]) {
            return { ...row, team: normalizedMap[trimmedTeam] };
          }
          return row;
        });
        updateCache('gridRows', newRows);
        return;
      }

      setTournamentData((prev) => {
        const next: Record<number, Record<number, TeamMatchStats[]>> = {};
        Object.entries(prev).forEach(([dStr, matchesObj]) => {
          const dayNum = parseInt(dStr, 10);
          next[dayNum] = {};
          Object.entries(matchesObj).forEach(([mStr, teams]) => {
            const matchNum = parseInt(mStr, 10);
            next[dayNum][matchNum] = teams.map((team) => {
              const trimmedTeam = team.teamName.trim();
              const mapped = normalizedMap[trimmedTeam];
              if (!mapped) return team;
              return {
                ...team,
                teamName: mapped,
                players: team.players.map((p) => ({ ...p, teamName: mapped })),
              };
            });
          });
        });
        return next;
      });

      setInputCache((prev) => {
        const next: Record<string, InputCacheEntry> = {};
        Object.entries(prev).forEach(([key, entry]) => {
          next[key] = {
            ...entry,
            gridRows: entry.gridRows.map((row) => {
              const trimmedTeam = row.team?.trim();
              if (trimmedTeam && normalizedMap[trimmedTeam]) {
                return { ...row, team: normalizedMap[trimmedTeam] };
              }
              return row;
            }),
          };
        });
        return next;
      });
    },
    [currentGridRows, readOnly, updateCache]
  );

  const flattenTournamentMatches = useCallback((): MatchData[] => {
    const flatMatches: MatchData[] = [];
    days.forEach((d) => {
      Object.keys(tournamentData[d] || {})
        .map(Number)
        .sort((a, b) => a - b)
        .forEach((m) => {
          const teams = tournamentData[d][m];
          if (teams && teams.length > 0) {
            flatMatches.push({
              id: getMatchId(d, m),
              day: d,
              matchInDay: m,
              label: `Day ${d} - Match ${m}`,
              teams,
              status: 'completed',
            });
          }
        });
    });
    return flatMatches;
  }, [days, tournamentData]);

  return {
    inputCache,
    tournamentData,
    activeDay,
    activeMatch,
    setActiveMatch,
    currentMatchId,
    currentCsvText,
    currentGridRows,
    currentSlotListText,
    currentSlotDetailsMap,
    currentSlotMap,
    days,
    matchesInActiveDay,
    totalMatches,
    selectDay,
    addDay,
    deleteDay,
    addMatchToDay,
    deleteMatch,
    updateMatchData,
    updateCache,
    mergeBatchResult,
    applyStandardizedTeamNames,
    flattenTournamentMatches,
  };
}
