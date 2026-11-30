import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FileStack,
  Grid,
  Layers,
  Lock,
  PlayCircle,
  Plus,
  Sword,
  Table as TableIcon,
  X,
} from 'lucide-react';
import {
  MatchData,
  PlayerAtomic,
  ScoringRules,
  TeamMatchStats,
} from '../types';
import {
  applySlotMapping,
  calculateMatchStats,
  DEFAULT_SCORING_RULES,
} from '../services/analyticsEngine';
import {
  buildTemplateDownload,
  createEmptyGridRows,
  extractNumber,
  formatWithTag,
  getMatchId,
  parseBatchMasterDelimited,
  parseGoogleSheetsDelimited,
  parseSingleMatchDelimited,
  parseTimeStringToSeconds,
  teamsToGridRows,
} from '../lib/ingestionParsers';
import {
  createEmptyGridRow,
  createGridRowId,
  GridField,
  GridRow,
  useTacticalGrid,
} from '../lib/useTacticalGrid';
import { useTournamentGridCache } from '../lib/useTournamentGridCache';
import { useFeedback } from './FeedbackProvider';
import { TacticalGridPanel } from './ingestion/TacticalGridPanel';
import {
  MasterCsvPanel,
  SheetsImportPanel,
  SingleCsvPanel,
} from './ingestion/BatchImportPanels';
import { StandardizeTeamsModal } from './ingestion/StandardizeTeamsModal';
import { SlotMapModal } from './ingestion/SlotMapModal';

export { parseTimeStringToSeconds, extractNumber };

interface DataInputProps {
  initialData?: MatchData[];
  onDataLoaded: (matches: MatchData[]) => void;
  onLoading: (isLoading: boolean, message: string) => void;
  initialDay?: number;
  initialMatch?: number;
  readOnly?: boolean;
  scoringRules?: ScoringRules;
  requestedTab?: {
    tab: 'csv' | 'master_csv' | 'grid' | 'sheets';
    nonce: number;
  };
}

const DataInput: React.FC<DataInputProps> = ({
  initialData,
  onDataLoaded,
  onLoading,
  initialDay,
  initialMatch,
  readOnly = false,
  scoringRules,
  requestedTab,
}) => {
  const { showToast, confirm } = useFeedback();

  const [activeInputType, setActiveInputType] = useState<
    'csv' | 'master_csv' | 'grid' | 'sheets'
  >('grid');

  useEffect(() => {
    if (requestedTab) {
      setActiveInputType(requestedTab.tab);
    }
  }, [requestedTab]);
  const [masterCsvText, setMasterCsvText] = useState('');
  const [sheetsText, setSheetsText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const [bulkField, setBulkField] = useState<GridField>('kills');
  const [bulkValue, setBulkValue] = useState('');

  const [isSlotMapOpen, setIsSlotMapOpen] = useState(false);
  const [isStandardizeOpen, setIsStandardizeOpen] = useState(false);
  const [standardizeScope, setStandardizeScope] = useState<'current' | 'global'>(
    'current'
  );
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const {
    inputCache,
    tournamentData,
    activeDay,
    activeMatch,
    setActiveMatch,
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
  } = useTournamentGridCache({
    initialData,
    initialDay,
    initialMatch,
    readOnly,
  });

  const activeMetrics = useMemo(() => {
    return (
      scoringRules?.activeMetrics || {
        kills: true,
        assists: true,
        damage: true,
        time: true,
      }
    );
  }, [scoringRules]);

  const showAssists = activeMetrics.assists ?? true;
  const showDamage = activeMetrics.damage ?? true;
  const showTime = activeMetrics.time ?? true;
  const showPlayerRank = true;

  const {
    selectedIndices,
    setSelectedIndices,
    toggleSelection,
    toggleAll,
    undo,
    redo,
    pushToHistory,
    applyBulkEdit,
    handleGridChange,
    handleGridPaste,
    canUndo,
    canRedo,
  } = useTacticalGrid({
    initialRows: currentGridRows,
    onUpdate: (newRows) => updateCache('gridRows', newRows),
    readOnly,
  });

  useEffect(() => {
    setSelectedIndices(new Set());
    setBulkValue('');
  }, [activeDay, activeMatch, setSelectedIndices]);

  const onGridChange = (index: number, field: GridField, value: string) => {
    const newRows = handleGridChange(currentGridRows, index, field, value);
    updateCache('gridRows', newRows);
  };

  const visibleGridFields = useMemo<GridField[]>(() => {
    const fields: GridField[] = ['rank', 'team'];
    if (showPlayerRank) fields.push('playerRank');
    fields.push('player', 'kills');
    if (showAssists) fields.push('assists');
    if (showDamage) fields.push('damage');
    if (showTime) fields.push('time');
    fields.push('adjustment');
    return fields;
  }, [showPlayerRank, showAssists, showDamage, showTime]);

  const onGridPaste = (
    e: React.ClipboardEvent,
    index: number,
    field: GridField
  ) => {
    const newRows = handleGridPaste(
      currentGridRows,
      e,
      index,
      field,
      visibleGridFields
    );
    if (newRows !== currentGridRows) {
      pushToHistory(currentGridRows);
      updateCache('gridRows', newRows);
    }
  };

  const handleUndoGrid = () => {
    const newRows = undo(currentGridRows);
    if (newRows !== currentGridRows) updateCache('gridRows', newRows);
  };

  const handleRedoGrid = () => {
    const newRows = redo(currentGridRows);
    if (newRows !== currentGridRows) updateCache('gridRows', newRows);
  };

  const standardizationTargets = useMemo(() => {
    const targets = new Map<string, number>();

    if (standardizeScope === 'current') {
      currentGridRows.forEach((r) => {
        if (r.team?.trim()) {
          const t = r.team.trim();
          targets.set(t, (targets.get(t) || 0) + 1);
        }
      });
    } else {
      Object.values(tournamentData).forEach((day) => {
        Object.values(day).forEach((teams) => {
          teams.forEach((t) => {
            const name = t.teamName.trim();
            if (name) targets.set(name, (targets.get(name) || 0) + 1);
          });
        });
      });
      Object.values(inputCache).forEach((cache) => {
        cache.gridRows.forEach((r) => {
          if (r.team?.trim()) {
            const t = r.team.trim();
            targets.set(t, (targets.get(t) || 0) + 1);
          }
        });
      });
    }

    return Array.from(targets.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
  }, [standardizeScope, currentGridRows, tournamentData, inputCache]);

  const standardReferenceNames = useMemo(() => {
    const names = new Set<string>();
    Object.values(currentSlotMap).forEach((name) => {
      if (typeof name === 'string' && name.trim()) {
        names.add(name.trim());
      }
    });
    Object.values(tournamentData).forEach((day) => {
      Object.values(day).forEach((teams) => {
        teams.forEach((t) => {
          if (t.teamName?.trim()) {
            names.add(t.teamName.trim());
          }
        });
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [currentSlotMap, tournamentData]);

  const suggestions = useMemo(() => {
    const teams = new Set<string>();
    const players = new Set<string>();
    Object.values(tournamentData).forEach((day) => {
      Object.values(day).forEach((matchTeams) => {
        matchTeams.forEach((t) => {
          teams.add(t.teamName);
          t.players.forEach((p) => players.add(p.playerName));
        });
      });
    });
    return {
      teams: Array.from(teams).sort(),
      players: Array.from(players).sort(),
    };
  }, [tournamentData]);

  const handleSaveSlotMap = () => {
    const updatedRows = currentGridRows.map((row) => {
      if (!row.team) return row;
      const teamVal = row.team.trim();
      const slotMatch = teamVal.match(/^(?:Team|Slot|#)?[\s-]*(\d+)$/i);

      if (slotMatch) {
        const slotNum = parseInt(slotMatch[1], 10);
        const detail = currentSlotDetailsMap[slotNum];
        if (detail) {
          return {
            ...row,
            team: detail.teamName,
            player:
              row.player && detail.teamTag
                ? formatWithTag(row.player, detail.teamTag)
                : row.player,
          };
        }
      } else {
        const foundSlot = Object.values(currentSlotDetailsMap).find(
          (item) => item.teamName.toLowerCase().trim() === teamVal.toLowerCase()
        );
        if (foundSlot && foundSlot.teamTag && row.player) {
          return {
            ...row,
            player: formatWithTag(row.player, foundSlot.teamTag),
          };
        }
      }
      return row;
    });

    updateCache('gridRows', updatedRows);
    setIsSlotMapOpen(false);
    showToast('Slot mapping applied to active grid.', 'success');
  };

  const handleBulkEditAction = () => {
    if (readOnly) return;
    const newRows = applyBulkEdit(currentGridRows, bulkField, bulkValue);
    if (newRows !== currentGridRows) {
      pushToHistory(currentGridRows);
      updateCache('gridRows', newRows);
      setBulkValue('');
    }
  };

  const handleCloneRoster = () => {
    if (readOnly) return;
    const sourceData = tournamentData[1]?.[1];
    if (!sourceData || sourceData.length === 0) {
      showToast('No saved Day 1 Match 1 roster available to clone.', 'info');
      return;
    }

    pushToHistory(currentGridRows);
    const newRows: GridRow[] = [];
    sourceData.forEach((team) => {
      team.players.forEach((p) => {
        newRows.push({
          rowId: createGridRowId(),
          rank: '',
          team: team.teamName,
          playerRank: '',
          player: p.playerName,
          kills: '0',
          assists: '0',
          damage: '0',
          time: '0',
          adjustment: '0',
        });
      });
    });
    while (newRows.length < 25) newRows.push(createEmptyGridRow());
    updateCache('gridRows', newRows);
  };

  const handleConsolidateDuplicates = () => {
    if (readOnly) return;
    pushToHistory(currentGridRows);
    const map = new Map<string, GridRow>();
    currentGridRows.forEach((row) => {
      const tName = row.team || '';
      const pName = row.player || '';
      if (!pName.trim() && !tName.trim()) return;

      const key = `${tName.trim().toLowerCase()}-${pName.trim().toLowerCase()}`;
      if (map.has(key)) {
        const existing = map.get(key)!;
        const newKills =
          (parseInt(existing.kills, 10) || 0) + (parseInt(row.kills, 10) || 0);
        const newAssists =
          (parseInt(existing.assists, 10) || 0) +
          (parseInt(row.assists, 10) || 0);
        const newDmg =
          (parseInt(existing.damage, 10) || 0) +
          (parseInt(row.damage, 10) || 0);
        const newAdj =
          (parseInt(existing.adjustment, 10) || 0) +
          (parseInt(row.adjustment, 10) || 0);
        map.set(key, {
          ...existing,
          kills: newKills.toString(),
          assists: newAssists.toString(),
          damage: newDmg.toString(),
          rank: existing.rank || row.rank,
          adjustment: newAdj.toString(),
        });
      } else {
        map.set(key, row);
      }
    });
    const mergedRows = Array.from(map.values());
    while (mergedRows.length < 25) mergedRows.push(createEmptyGridRow());
    updateCache('gridRows', mergedRows);
  };

  const handleClearGrid = async () => {
    if (readOnly) return;
    const confirmed = await confirm({
      title: 'Clear Grid Data',
      message: `Clear all staged rows for Day ${activeDay}, Match ${activeMatch}?`,
      confirmLabel: 'Clear Grid',
      tone: 'danger',
    });
    if (confirmed) {
      pushToHistory(currentGridRows);
      updateCache('gridRows', createEmptyGridRows(25));
    }
  };

  const handleEnforceConsistency = () => {
    if (readOnly) return;
    pushToHistory(currentGridRows);
    const rankTeamMap = new Map<string, string>();
    currentGridRows.forEach((row) => {
      if (
        row.rank?.trim() &&
        row.team?.trim() &&
        !rankTeamMap.has(row.rank.trim())
      ) {
        rankTeamMap.set(row.rank.trim(), row.team.trim());
      }
    });
    const fixedRows = currentGridRows.map((row) => {
      if (row.rank?.trim() && rankTeamMap.has(row.rank.trim())) {
        return { ...row, team: rankTeamMap.get(row.rank.trim())! };
      }
      return row;
    });
    updateCache('gridRows', fixedRows);
  };

  const stageDataToGrid = (teams: TeamMatchStats[], append = true) => {
    if (readOnly) return;
    const incomingRows = teamsToGridRows(teams, 0);
    const existingRows = append
      ? currentGridRows.filter((r) => r.team?.trim() || r.player?.trim())
      : [];
    const combined = [...existingRows, ...incomingRows];
    while (combined.length < 25) combined.push(createEmptyGridRow());

    pushToHistory(currentGridRows);
    updateCache('gridRows', combined);
    setActiveInputType('grid');
  };

  const processGridData = () => {
    if (readOnly) return;
    setIsProcessing(true);
    onLoading(true, 'Compiling Match Stats...');
    try {
      const parsedPlayers: PlayerAtomic[] = [];
      currentGridRows.forEach((row) => {
        if (!row.team?.trim() && !row.player?.trim()) return;

        parsedPlayers.push({
          teamRank: extractNumber(row.rank, 99),
          teamName: (row.team || '').trim() || 'Unknown Team',
          individualRank: extractNumber(row.playerRank, 0),
          playerName: (row.player || '').trim() || 'Unknown Player',
          kills: extractNumber(row.kills, 0),
          assists: extractNumber(row.assists, 0),
          damage: extractNumber(row.damage, 0),
          survivalTimeSeconds: parseTimeStringToSeconds(row.time),
          manualPoints: extractNumber(row.adjustment, 0, true),
          matchId: getMatchId(activeDay, activeMatch),
          dayId: activeDay,
        });
      });

      if (parsedPlayers.length > 0) {
        const newData = calculateMatchStats(
          parsedPlayers,
          scoringRules || DEFAULT_SCORING_RULES,
          activeDay,
          activeMatch
        );
        const mappedData = applySlotMapping(newData, currentSlotMap);
        updateMatchData(activeDay, activeMatch, mappedData);
        showToast(
          `Saved Day ${activeDay}, Match ${activeMatch} (${mappedData.length} teams).`,
          'success'
        );
      } else {
        showToast('Grid appears empty. Enter at least one row before saving.', 'warning');
      }
    } catch (e) {
      console.error(e);
      showToast('Failed to compile grid match data.', 'error');
    } finally {
      setIsProcessing(false);
      onLoading(false, '');
    }
  };

  const handleParseCSV = () => {
    if (readOnly || !currentCsvText.trim()) return;
    setIsProcessing(true);
    onLoading(true, 'Parsing CSV Data...');
    try {
      const derived = parseSingleMatchDelimited(
        currentCsvText,
        scoringRules,
        activeDay,
        activeMatch
      );

      if (derived.length > 0) {
        stageDataToGrid(derived);
        updateCache('csvText', '');
        showToast(
          `Imported ${derived.length} teams into the Day ${activeDay} Match ${activeMatch} grid.`,
          'success'
        );
      } else {
        const expectedFormat =
          'Team Rank, Team Name, Player Rank, Player Name, Damage, Assist, Finishes, Play Time (Mins)';
        showToast(
          `Could not parse any valid rows. Expected: ${expectedFormat}`,
          'warning'
        );
      }
    } catch (e) {
      console.error('CSV Parse Error', e);
      showToast('Failed to parse CSV data.', 'error');
    } finally {
      setIsProcessing(false);
      onLoading(false, '');
    }
  };

  const handleParseMasterCSV = () => {
    if (readOnly || !masterCsvText.trim()) return;
    setIsProcessing(true);
    onLoading(true, 'Processing Master CSV...');
    try {
      const result = parseBatchMasterDelimited(
        masterCsvText,
        scoringRules,
        activeDay,
        activeMatch
      );
      if (!result) {
        showToast('No valid match rows found in Master CSV.', 'warning');
        return;
      }
      mergeBatchResult(result);
      setMasterCsvText('');
      setActiveInputType('grid');
      showToast(
        `Successfully imported ${result.matchCount} matches from Master CSV.`,
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error parsing Master CSV data.', 'error');
    } finally {
      setIsProcessing(false);
      onLoading(false, '');
    }
  };

  const handleParseSheets = () => {
    if (readOnly || !sheetsText.trim()) return;
    setIsProcessing(true);
    onLoading(true, 'Processing Google Sheets Data...');
    try {
      const result = parseGoogleSheetsDelimited(
        sheetsText,
        scoringRules,
        activeDay,
        activeMatch
      );
      if (!result) {
        showToast('No valid rows found in pasted Sheets data.', 'warning');
        return;
      }
      mergeBatchResult(result);
      setSheetsText('');
      setActiveInputType('grid');
      showToast(
        `Successfully imported ${result.matchCount} matches from Google Sheets.`,
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error parsing pasted Sheets data.', 'error');
    } finally {
      setIsProcessing(false);
      onLoading(false, '');
    }
  };

  const handleDownloadTemplate = (
    type: 'csv' | 'excel' | 'master' | 'sheets'
  ) => {
    const { href, filename } = buildTemplateDownload(type);
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.click();
  };

  const finalizeReport = () => {
    const flatMatches = flattenTournamentMatches();
    if (flatMatches.length === 0) return;
    onDataLoaded(flatMatches);
  };

  return (
    <div
      className={`max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 ${
        readOnly ? 'pointer-events-none opacity-80' : ''
      }`}
    >
      <datalist id="team-suggestions">
        {suggestions.teams.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <datalist id="player-suggestions">
        {suggestions.players.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      <StandardizeTeamsModal
        isOpen={isStandardizeOpen && !readOnly}
        onClose={() => setIsStandardizeOpen(false)}
        scope={standardizeScope}
        onScopeChange={setStandardizeScope}
        targets={standardizationTargets}
        referenceNames={standardReferenceNames}
        onApply={(nameMap) => {
          applyStandardizedTeamNames(nameMap, standardizeScope, pushToHistory);
          setIsStandardizeOpen(false);
          if (Object.keys(nameMap).length > 0) {
            showToast('Team names standardized.', 'success');
          }
        }}
      />

      <SlotMapModal
        isOpen={isSlotMapOpen && !readOnly}
        onClose={() => setIsSlotMapOpen(false)}
        activeDay={activeDay}
        activeMatch={activeMatch}
        slotListText={currentSlotListText}
        onChangeText={(text) => updateCache('slotListText', text)}
        onSave={handleSaveSlotMap}
      />

      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
        {days.map((day) => (
          <div key={day} className="relative group flex-shrink-0">
            <button
              type="button"
              onClick={() => selectDay(day)}
              className={`px-4 sm:px-6 py-2 rounded-sm text-[10px] sm:text-xs font-bold font-mono uppercase tracking-wider transition-all flex items-center gap-2 border ${
                activeDay === day
                  ? 'bg-tactical-red text-white border-tactical-red pr-8'
                  : 'bg-black text-tactical-light border-tactical-gray hover:border-white'
              }`}
            >
              <Calendar className="w-3 h-3" /> DAY {day}
            </button>
            {activeDay === day && days.length > 1 && !readOnly && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteDay(day);
                }}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 p-1 text-white/70 hover:text-white hover:bg-black/20 rounded-full transition-colors"
                aria-label={`Delete Day ${day}`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        {!readOnly && (
          <button
            type="button"
            onClick={addDay}
            className="flex-shrink-0 px-3 py-2 rounded-sm bg-tactical-dark border border-tactical-gray hover:bg-white/10 text-white transition-colors"
            aria-label="Add Day"
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar pl-2 sm:pl-4 border-l-2 border-tactical-red">
        {matchesInActiveDay.map((matchId) => (
          <button
            type="button"
            key={matchId}
            onClick={() => setActiveMatch(matchId)}
            className={`group relative flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-3 rounded-t-sm text-[10px] sm:text-xs font-bold font-mono tracking-wider transition-all min-w-[100px] sm:min-w-[120px] justify-between border-t border-x flex-shrink-0 ${
              activeMatch === matchId
                ? 'bg-tactical-dark border-tactical-gray text-white border-b-black mb-[-1px] z-10 pr-7 sm:pr-9'
                : 'bg-black border-transparent text-tactical-light hover:text-white hover:bg-white/5 border-b-tactical-gray'
            }`}
          >
            {activeMatch === matchId && (
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-tactical-red" />
            )}
            <div className="flex items-center gap-2">
              <Sword
                className={`w-3 h-3 ${
                  activeMatch === matchId
                    ? 'text-tactical-red'
                    : 'text-tactical-gray'
                }`}
              />
              <span>MATCH {matchId}</span>
            </div>
            {activeMatch === matchId &&
              matchesInActiveDay.length > 1 &&
              !readOnly && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMatch(activeDay, matchId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      deleteMatch(activeDay, matchId);
                    }
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-tactical-light hover:text-white hover:bg-black/20 rounded-full cursor-pointer z-20"
                >
                  <X className="w-3 h-3" />
                </span>
              )}
          </button>
        ))}
        {!readOnly && (
          <button
            type="button"
            onClick={() => addMatchToDay(activeDay)}
            className="flex-shrink-0 px-3 sm:px-4 py-2 sm:py-3 rounded-t-sm bg-black border-b-tactical-gray text-tactical-light hover:text-white transition-all border-dashed border border-transparent hover:border-tactical-gray flex items-center gap-2 text-[10px] sm:text-xs font-bold"
          >
            <Plus className="w-3 h-3" /> NEW
          </button>
        )}
        <div className="flex-1 border-b border-tactical-gray" />
      </div>

      <div className="bg-tactical-dark rounded-b-sm rounded-tr-sm border border-tactical-gray overflow-hidden -mt-6 relative z-0 shadow-2xl">
        <div className="flex border-b border-tactical-gray bg-black/40 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveInputType('grid')}
            className={`flex-1 min-w-[110px] sm:min-w-[140px] py-3 sm:py-4 text-[10px] sm:text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
              activeInputType === 'grid'
                ? 'text-white bg-tactical-dark border-b-2 border-b-tactical-green'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />{' '}
            <span className="hidden xs:inline">Tactical</span> Grid
          </button>
          <div className="w-px bg-tactical-gray" />
          <button
            type="button"
            onClick={() => setActiveInputType('csv')}
            className={`flex-1 min-w-[110px] sm:min-w-[140px] py-3 sm:py-4 text-[10px] sm:text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
              activeInputType === 'csv'
                ? 'text-white bg-tactical-dark border-b-2 border-b-tactical-white'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />{' '}
            <span className="hidden xs:inline">Legacy</span> CSV
          </button>
          <div className="w-px bg-tactical-gray" />
          <button
            type="button"
            onClick={() => setActiveInputType('master_csv')}
            className={`flex-1 min-w-[110px] sm:min-w-[140px] py-3 sm:py-4 text-[10px] sm:text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
              activeInputType === 'master_csv'
                ? 'text-white bg-tactical-dark border-b-2 border-b-yellow-500'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            <FileStack className="w-3.5 h-3.5" />{' '}
            <span className="hidden xs:inline">Master</span> CSV
          </button>
          <div className="w-px bg-tactical-gray" />
          <button
            type="button"
            onClick={() => setActiveInputType('sheets')}
            className={`flex-1 min-w-[110px] sm:min-w-[140px] py-3 sm:py-4 text-[10px] sm:text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
              activeInputType === 'sheets'
                ? 'text-white bg-tactical-dark border-b-2 border-b-green-500'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />{' '}
            <span className="hidden xs:inline">Google</span> Sheets
          </button>
        </div>

        <div className="p-3 sm:p-4 md:p-8 min-h-[300px] flex flex-col justify-center bg-gradient-to-b from-tactical-dark to-black relative">
          {readOnly && (
            <div className="absolute inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/40">
              <div className="bg-black border border-tactical-gray p-4 rounded-sm flex items-center gap-4">
                <Lock className="w-5 h-5 text-tactical-red" />
                <span className="text-white font-bold uppercase tracking-widest text-sm">
                  Input Locked (Read-Only Mode)
                </span>
              </div>
            </div>
          )}

          {activeInputType === 'grid' && (
            <TacticalGridPanel
              rows={currentGridRows}
              showPlayerRank={showPlayerRank}
              showAssists={showAssists}
              showDamage={showDamage}
              showTime={showTime}
              isMobile={isMobile}
              readOnly={readOnly}
              isProcessing={isProcessing}
              activeDay={activeDay}
              activeMatch={activeMatch}
              selectedIndices={selectedIndices}
              canUndo={canUndo}
              canRedo={canRedo}
              bulkField={bulkField}
              bulkValue={bulkValue}
              onBulkFieldChange={setBulkField}
              onBulkValueChange={setBulkValue}
              onApplyBulk={handleBulkEditAction}
              onToggleSelection={toggleSelection}
              onToggleAll={toggleAll}
              onGridChange={onGridChange}
              onGridPaste={onGridPaste}
              onUndo={handleUndoGrid}
              onRedo={handleRedoGrid}
              onOpenSlotMap={() => setIsSlotMapOpen(true)}
              onOpenStandardize={() => {
                setStandardizeScope('current');
                setIsStandardizeOpen(true);
              }}
              onSyncTeams={handleEnforceConsistency}
              onMergeDuplicates={handleConsolidateDuplicates}
              onCloneRoster={handleCloneRoster}
              onClearGrid={handleClearGrid}
              onAppendRows={() =>
                updateCache('gridRows', [
                  ...currentGridRows,
                  ...createEmptyGridRows(4),
                ])
              }
              onSaveMatch={processGridData}
            />
          )}

          {activeInputType === 'csv' && (
            <SingleCsvPanel
              activeDay={activeDay}
              activeMatch={activeMatch}
              scoringRules={scoringRules}
              csvText={currentCsvText}
              onCsvTextChange={(text) => updateCache('csvText', text)}
              onParse={handleParseCSV}
              onDownloadTemplate={() => handleDownloadTemplate('csv')}
              isProcessing={isProcessing}
            />
          )}

          {activeInputType === 'master_csv' && (
            <MasterCsvPanel
              activeDay={activeDay}
              activeMatch={activeMatch}
              scoringRules={scoringRules}
              masterCsvText={masterCsvText}
              onMasterCsvTextChange={setMasterCsvText}
              onParse={handleParseMasterCSV}
              onDownloadTemplate={() => handleDownloadTemplate('master')}
              isProcessing={isProcessing}
            />
          )}

          {activeInputType === 'sheets' && (
            <SheetsImportPanel
              activeDay={activeDay}
              activeMatch={activeMatch}
              scoringRules={scoringRules}
              sheetsText={sheetsText}
              onSheetsTextChange={setSheetsText}
              onParse={handleParseSheets}
              onDownloadTemplate={() => handleDownloadTemplate('sheets')}
              isProcessing={isProcessing}
            />
          )}
        </div>
      </div>

      <div
        className={`bg-tactical-dark border border-tactical-gray rounded-sm p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-4 ${
          totalMatches > 0 ? 'opacity-100' : 'opacity-50'
        }`}
      >
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <Layers className="w-5 h-5 text-white" />
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white uppercase">
              Review & Compile
            </h4>
            <div className="text-[10px] sm:text-xs text-tactical-light font-mono">
              {totalMatches} Matches Ready
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {initialData && initialData.length > 0 && (
            <button
              type="button"
              onClick={() => onDataLoaded([])}
              className="flex-1 sm:flex-none px-4 py-2 bg-tactical-dark text-white border border-tactical-gray rounded-sm text-[10px] sm:text-xs font-bold uppercase"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={finalizeReport}
            disabled={totalMatches === 0}
            className="flex-1 sm:flex-none px-6 py-2 bg-white text-black border border-white rounded-sm text-[10px] sm:text-xs font-bold uppercase hover:bg-tactical-green hover:text-white transition-colors flex gap-2 items-center justify-center"
          >
            {initialData ? 'Update' : 'Generate Dashboard'}{' '}
            <PlayCircle className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataInput;