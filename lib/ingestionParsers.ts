import { read, utils } from 'xlsx';
import {
  PlayerAtomic,
  ScoringRules,
  TeamMatchStats,
} from '../types';
import {
  calculateMatchStats,
  DEFAULT_SCORING_RULES,
} from '../services/analyticsEngine';
import {
  createEmptyGridRow,
  createGridRowId,
  GridRow,
} from './useTacticalGrid';

export const getMatchId = (day: number, match: number): string =>
  `d${day}-m${match}`;

export const createEmptyGridRows = (count: number = 25): GridRow[] =>
  Array.from({ length: count }, () => createEmptyGridRow());

export const formatSecondsToMMSS = (seconds: number): string => {
  if (!seconds) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')}`;
};

export const parseTimeStringToSeconds = (
  val: string | number | undefined,
  unitHint: 'minutes' | 'seconds' = 'minutes'
): number => {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') {
    if (isNaN(val)) return 0;
    return unitHint === 'seconds' ? Math.round(val) : Math.round(val * 60);
  }
  const str = val.toString().trim();
  if (!str) return 0;

  if (str.includes(':')) {
    const parts = str
      .split(':')
      .map((p) => parseInt(p.replace(/[^0-9]/g, ''), 10) || 0);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    if (parts.length >= 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
  }

  const lower = str.toLowerCase();
  const minMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|m)\b/);
  const secMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:sec|secs|s)\b/);

  if (minMatch || secMatch) {
    let totalSeconds = 0;
    if (minMatch) totalSeconds += parseFloat(minMatch[1]) * 60;
    if (secMatch) totalSeconds += parseFloat(secMatch[1]);
    return Math.round(totalSeconds);
  }

  const numMatch = str.match(/\d+(?:\.\d+)?/);
  if (!numMatch) return 0;
  const num = parseFloat(numMatch[0]);
  if (isNaN(num)) return 0;
  return unitHint === 'seconds' ? Math.round(num) : Math.round(num * 60);
};

export const extractNumber = (
  val: string | number | undefined,
  defaultVal = 0,
  allowNegative = false
): number => {
  if (val === undefined || val === null) return defaultVal;
  if (typeof val === 'number') {
    return isNaN(val) ? defaultVal : Math.round(val);
  }
  const raw = val.toString().trim();
  if (!raw) return defaultVal;

  // Strip thousands separators like "1,250" without breaking decimals
  const normalized = raw.replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1');
  const match = normalized.match(
    allowNegative ? /[+-]?\d+(?:\.\d+)?/ : /\d+(?:\.\d+)?/
  );
  if (!match) return defaultVal;

  const parsed = parseFloat(match[0]);
  if (isNaN(parsed)) return defaultVal;
  return Math.round(parsed);
};

/**
 * Quote-aware RFC-4180 CSV/TSV parser handling quoted delimiters, escaped quotes (""),
 * and embedded newlines.
 */
export const parseDelimitedRows = (
  text: string,
  preferredDelimiter?: ',' | '\t'
): string[][] => {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];

  const firstLineEnd = normalized.indexOf('\n');
  const sampleLine =
    firstLineEnd === -1 ? normalized : normalized.slice(0, firstLineEnd);
  const delimiter: ',' | '\t' =
    preferredDelimiter || (sampleLine.includes('\t') ? '\t' : ',');

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell !== '')) {
    rows.push(currentRow);
  }

  return rows;
};

interface DetectedTelemetryColumns {
  hasHeader: boolean;
  day: number;
  matchCode: number;
  matchNum: number;
  teamRank: number;
  teamName: number;
  playerRank: number;
  playerName: number;
  damage: number;
  assists: number;
  kills: number;
  time: number;
  timeUnit: 'minutes' | 'seconds';
  points: number;
  matchedLabels: string[];
}

const detectTelemetryColumns = (
  firstRow: string[],
  mode: 'single' | 'batch' | 'sheets'
): DetectedTelemetryColumns => {
  const headerCols = firstRow.map((c) => c.toLowerCase().trim());
  const hasHeader = headerCols.some(
    (h) =>
      h.includes('rank') ||
      h.includes('team') ||
      h.includes('player') ||
      h.includes('kill') ||
      h.includes('finish') ||
      h.includes('dmg') ||
      h.includes('damage') ||
      h.includes('day') ||
      h.includes('match') ||
      h === 'ign'
  );

  const colIdx: DetectedTelemetryColumns = {
    hasHeader,
    day: -1,
    matchCode: -1,
    matchNum: -1,
    teamRank: -1,
    teamName: -1,
    playerRank: -1,
    playerName: -1,
    damage: -1,
    assists: -1,
    kills: -1,
    time: -1,
    timeUnit: 'minutes',
    points: -1,
    matchedLabels: [],
  };

  if (hasHeader) {
    headerCols.forEach((col, idx) => {
      if (col === 'day' || col === 'day id' || col === 'day_id' || /^day\b/.test(col)) {
        colIdx.day = idx;
        colIdx.matchedLabels.push('Day');
      } else if (
        col === 'match id' ||
        col === 'match code' ||
        col === 'match_id' ||
        col === 'match_code' ||
        col === 'match context' ||
        col === 'match_context'
      ) {
        colIdx.matchCode = idx;
        colIdx.matchedLabels.push('Match ID');
      } else if (
        col === 'match' ||
        col === 'match num' ||
        col === 'match_num' ||
        col === 'match #' ||
        col === 'game' ||
        col === 'round' ||
        /^match\s*\d*$/.test(col)
      ) {
        if (mode === 'sheets' && colIdx.matchCode === -1) {
          colIdx.matchCode = idx;
          colIdx.matchedLabels.push('Match ID');
        } else {
          colIdx.matchNum = idx;
          colIdx.matchedLabels.push('Match');
        }
      } else if (
        col.includes('team rank') ||
        col.includes('team pos') ||
        col === 'team_rank' ||
        col === 't.pos' ||
        col === 'placement' ||
        col === 'place'
      ) {
        colIdx.teamRank = idx;
        colIdx.matchedLabels.push('Team Rank');
      } else if (
        col.includes('team name') ||
        col === 'team_name' ||
        col === 'team' ||
        col === 'squad' ||
        col === 'club'
      ) {
        colIdx.teamName = idx;
        colIdx.matchedLabels.push('Team');
      } else if (
        col.includes('player rank') ||
        col.includes('player pos') ||
        col === 'player_rank' ||
        col === 'p.pos' ||
        col === 'indiv rank'
      ) {
        colIdx.playerRank = idx;
        colIdx.matchedLabels.push('Player Rank');
      } else if (
        col === 'player name' ||
        col === 'player_name' ||
        col === 'player' ||
        col === 'ign' ||
        col === 'operator' ||
        col === 'gamer' ||
        (col.includes('name') &&
          !col.includes('team') &&
          !col.includes('map') &&
          !col.includes('match'))
      ) {
        colIdx.playerName = idx;
        colIdx.matchedLabels.push('Player');
      } else if (col.includes('damage') || col.includes('dmg')) {
        colIdx.damage = idx;
        colIdx.matchedLabels.push('Damage');
      } else if (col.includes('assist') || col === 'ast') {
        colIdx.assists = idx;
        colIdx.matchedLabels.push('Assists');
      } else if (
        col.includes('finish') ||
        col.includes('kill') ||
        col.includes('elim')
      ) {
        colIdx.kills = idx;
        colIdx.matchedLabels.push('Kills');
      } else if (
        col.includes('time') ||
        col.includes('survival') ||
        col.includes('play time')
      ) {
        colIdx.time = idx;
        if (col.includes('sec')) {
          colIdx.timeUnit = 'seconds';
        }
        colIdx.matchedLabels.push('Survival Time');
      } else if (
        col.includes('manual') ||
        col === 'adj' ||
        col === 'adj.' ||
        col.includes('adjustment') ||
        col === 'pts' ||
        col === 'bonus'
      ) {
        colIdx.points = idx;
        colIdx.matchedLabels.push('Manual Pts');
      } else if (col === 'rank' || col === 'pos') {
        if (colIdx.teamRank === -1) {
          colIdx.teamRank = idx;
          colIdx.matchedLabels.push('Team Rank');
        } else if (colIdx.playerRank === -1) {
          colIdx.playerRank = idx;
          colIdx.matchedLabels.push('Player Rank');
        }
      }
    });

    return colIdx;
  }

  // Headerless positional defaults
  if (mode === 'single') {
    return {
      ...colIdx,
      teamRank: 0,
      teamName: 1,
      playerRank: 2,
      playerName: 3,
      damage: 4,
      assists: 5,
      kills: 6,
      time: 7,
      points: 8,
    };
  }

  if (mode === 'sheets') {
    return {
      ...colIdx,
      matchCode: 0,
      day: 1,
      teamRank: 2,
      teamName: 3,
      playerRank: 4,
      playerName: 5,
      damage: 6,
      assists: 7,
      kills: 8,
      time: 9,
      points: 10,
    };
  }

  return {
    ...colIdx,
    day: 0,
    matchNum: 1,
    teamRank: 2,
    teamName: 3,
    playerRank: 4,
    playerName: 5,
    kills: 6,
    assists: 7,
    damage: 8,
    time: 9,
    points: 10,
  };
};

export interface ParsedSlot {
  slot: number;
  teamName: string;
  teamTag?: string;
}

export const parseSlotLine = (line: string): ParsedSlot | null => {
  const trimmed = line.trim();
  if (!trimmed) return null;

  const firstNumMatch = trimmed.match(/^(?:Slot|Team|#)?\s*(\d+)/i);
  if (!firstNumMatch) return null;

  const slot = parseInt(firstNumMatch[1], 10);
  const remainder = trimmed
    .substring(firstNumMatch[0].length)
    .replace(/^[.\-\s,|:]+/, '')
    .trim();
  if (!remainder) {
    return { slot, teamName: `Slot ${slot}` };
  }

  const bracketMatch = remainder.match(/^(.+?)\s*[({[](.*?)[\]})]$/);
  if (bracketMatch) {
    return {
      slot,
      teamName: bracketMatch[1].trim(),
      teamTag: bracketMatch[2].trim(),
    };
  }

  const parts = remainder
    .split(/[\t,|]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { slot, teamName: parts[0], teamTag: parts[1] };
  }

  const dashParts = remainder
    .split(/\s+-\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (dashParts.length >= 2) {
    return { slot, teamName: dashParts[0], teamTag: dashParts[1] };
  }

  return { slot, teamName: remainder };
};

export const buildSlotDetailsMap = (
  slotListText: string
): Record<number, { teamName: string; teamTag?: string }> => {
  const map: Record<number, { teamName: string; teamTag?: string }> = {};
  slotListText.split('\n').forEach((line) => {
    const parsed = parseSlotLine(line);
    if (parsed) {
      map[parsed.slot] = { teamName: parsed.teamName, teamTag: parsed.teamTag };
    }
  });
  return map;
};

export const formatWithTag = (playerName: string, tag: string): string => {
  if (!playerName) return '';
  const cleanTag = tag.trim().toUpperCase();
  const trimmed = playerName.trim();
  if (!cleanTag) return trimmed;

  if (trimmed.toUpperCase().startsWith(cleanTag)) {
    const remainder = trimmed.substring(cleanTag.length);
    const sepMatch = remainder.match(/^([\s\-_|•.xX]+)(.+)$/);
    if (sepMatch) {
      return `${cleanTag}${sepMatch[1]}${sepMatch[2].trim()}`;
    }
    return `${cleanTag}_${remainder.replace(/^[\s\-_|•.xX]+/, '').trim()}`;
  }

  const genericRegex = /^([A-Za-z0-9]{2,6})([\s\-_|•.]+)(.+)$/;
  const genericMatch = trimmed.match(genericRegex);
  if (genericMatch) {
    const sep = genericMatch[2] || '_';
    return `${cleanTag}${sep}${genericMatch[3].trim()}`;
  }

  return `${cleanTag}_${trimmed}`;
};

export const teamsToGridRows = (
  teams: TeamMatchStats[],
  minRows: number = 25
): GridRow[] => {
  const sortedTeams = [...teams].sort((a, b) => a.rank - b.rank);
  const rows: GridRow[] = sortedTeams.flatMap((t) => {
    const sortedPlayers = [...t.players].sort((a, b) => {
      const aRank = a.individualRank !== undefined ? a.individualRank : 999;
      const bRank = b.individualRank !== undefined ? b.individualRank : 999;
      return aRank - bRank;
    });

    return sortedPlayers.map((p) => ({
      rowId: createGridRowId(),
      rank: t.rank.toString(),
      team: t.teamName,
      playerRank: p.individualRank ? p.individualRank.toString() : '',
      player: p.playerName,
      kills: p.kills.toString(),
      assists: p.assists.toString(),
      damage: p.damage.toString(),
      time: formatSecondsToMMSS(p.survivalTimeSeconds),
      adjustment: (p.manualPoints || 0).toString(),
    }));
  });

  while (rows.length < minRows) {
    rows.push(createEmptyGridRow());
  }
  return rows;
};

const readCell = (cols: string[], idx: number): string =>
  idx >= 0 && idx < cols.length ? cols[idx] : '';

export const parseSingleMatchDelimited = (
  text: string,
  scoringRules: ScoringRules | undefined,
  day: number,
  match: number
): TeamMatchStats[] => {
  const rows = parseDelimitedRows(text);
  if (rows.length === 0) return [];

  const colIdx = detectTelemetryColumns(rows[0], 'single');
  const startIdx = colIdx.hasHeader ? 1 : 0;

  if (colIdx.hasHeader && colIdx.teamName === -1 && colIdx.playerName === -1) {
    return [];
  }

  const parsedPlayers: PlayerAtomic[] = [];

  for (let i = startIdx; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length < 2) continue;

    const teamVal = readCell(cols, colIdx.teamName);
    const playerVal = readCell(cols, colIdx.playerName);
    if (!teamVal && !playerVal) continue;

    parsedPlayers.push({
      teamRank:
        colIdx.teamRank !== -1 ? extractNumber(readCell(cols, colIdx.teamRank), 99) : 99,
      teamName: teamVal || 'Unknown Team',
      individualRank:
        colIdx.playerRank !== -1
          ? extractNumber(readCell(cols, colIdx.playerRank), 0)
          : 0,
      playerName: playerVal || 'Unknown Player',
      damage:
        colIdx.damage !== -1 ? extractNumber(readCell(cols, colIdx.damage), 0) : 0,
      assists:
        colIdx.assists !== -1 ? extractNumber(readCell(cols, colIdx.assists), 0) : 0,
      kills:
        colIdx.kills !== -1 ? extractNumber(readCell(cols, colIdx.kills), 0) : 0,
      survivalTimeSeconds:
        colIdx.time !== -1
          ? parseTimeStringToSeconds(readCell(cols, colIdx.time), colIdx.timeUnit)
          : 0,
      manualPoints:
        colIdx.points !== -1
          ? extractNumber(readCell(cols, colIdx.points), 0, true)
          : 0,
      dayId: day,
      matchId: getMatchId(day, match),
    });
  }

  if (parsedPlayers.length === 0) return [];
  return calculateMatchStats(
    parsedPlayers,
    scoringRules || DEFAULT_SCORING_RULES,
    day,
    match
  );
};

export interface BatchParseResult {
  matchesByDay: Record<number, Record<number, TeamMatchStats[]>>;
  gridRowsByMatchId: Record<string, GridRow[]>;
  matchCount: number;
  firstDay: number;
  firstMatch: number;
}

const groupPlayersToBatchResult = (
  groups: Record<string, PlayerAtomic[]>,
  rules: ScoringRules
): BatchParseResult => {
  const matchesByDay: Record<number, Record<number, TeamMatchStats[]>> = {};
  const gridRowsByMatchId: Record<string, GridRow[]> = {};
  let firstDay = 0;
  let firstMatch = 0;

  Object.entries(groups).forEach(([mId, players]) => {
    const day = players[0].dayId;
    const match = parseInt(mId.split('-m')[1], 10);

    if (!matchesByDay[day]) matchesByDay[day] = {};
    if (firstDay === 0) {
      firstDay = day;
      firstMatch = match;
    }

    const teamStats = calculateMatchStats(players, rules, day, match);
    matchesByDay[day][match] = teamStats;
    gridRowsByMatchId[mId] = teamsToGridRows(teamStats, 25);
  });

  return {
    matchesByDay,
    gridRowsByMatchId,
    matchCount: Object.keys(groups).length,
    firstDay,
    firstMatch,
  };
};

const parseBatchRowsInternal = (
  text: string,
  mode: 'batch' | 'sheets',
  scoringRules: ScoringRules | undefined,
  activeDay: number,
  activeMatch: number
): BatchParseResult | null => {
  const rows = parseDelimitedRows(text);
  if (rows.length === 0) return null;

  const colIdx = detectTelemetryColumns(rows[0], mode);
  const startIdx = colIdx.hasHeader ? 1 : 0;

  if (colIdx.hasHeader && colIdx.teamName === -1 && colIdx.playerName === -1) {
    return null;
  }

  const groups: Record<string, PlayerAtomic[]> = {};

  for (let i = startIdx; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length < 2) continue;

    const teamVal = readCell(cols, colIdx.teamName);
    const playerVal = readCell(cols, colIdx.playerName);
    if (!teamVal && !playerVal) continue;

    let day = activeDay;
    let match = activeMatch;

    const codeCell = readCell(cols, colIdx.matchCode);
    const matchNumCell = readCell(cols, colIdx.matchNum);
    const dayCell = readCell(cols, colIdx.day);

    const codeMatch =
      codeCell.match(/D(\d+)[-_ ]*M(\d+)/i) ||
      matchNumCell.match(/D(\d+)[-_ ]*M(\d+)/i);

    if (codeMatch) {
      day = parseInt(codeMatch[1], 10);
      match = parseInt(codeMatch[2], 10);
    } else {
      const parsedDay = dayCell ? extractNumber(dayCell, 0) : 0;
      if (parsedDay > 0) day = parsedDay;

      const parsedMatch = matchNumCell
        ? extractNumber(matchNumCell, 0)
        : codeCell
        ? extractNumber(codeCell, 0)
        : 0;
      if (parsedMatch > 0) match = parsedMatch;
    }

    const matchId = getMatchId(day, match);
    if (!groups[matchId]) groups[matchId] = [];
    groups[matchId].push({
      dayId: day,
      matchId,
      teamRank:
        colIdx.teamRank !== -1 ? extractNumber(readCell(cols, colIdx.teamRank), 99) : 99,
      teamName: teamVal || 'Unknown Team',
      individualRank:
        colIdx.playerRank !== -1
          ? extractNumber(readCell(cols, colIdx.playerRank), 0)
          : 0,
      playerName: playerVal || 'Unknown Player',
      kills:
        colIdx.kills !== -1 ? extractNumber(readCell(cols, colIdx.kills), 0) : 0,
      assists:
        colIdx.assists !== -1 ? extractNumber(readCell(cols, colIdx.assists), 0) : 0,
      damage:
        colIdx.damage !== -1 ? extractNumber(readCell(cols, colIdx.damage), 0) : 0,
      survivalTimeSeconds:
        colIdx.time !== -1
          ? parseTimeStringToSeconds(readCell(cols, colIdx.time), colIdx.timeUnit)
          : 0,
      manualPoints:
        colIdx.points !== -1
          ? extractNumber(readCell(cols, colIdx.points), 0, true)
          : 0,
    });
  }

  if (Object.keys(groups).length === 0) return null;
  return groupPlayersToBatchResult(
    groups,
    scoringRules || DEFAULT_SCORING_RULES
  );
};

export const parseBatchMasterDelimited = (
  text: string,
  scoringRules: ScoringRules | undefined,
  activeDay: number,
  activeMatch: number
): BatchParseResult | null =>
  parseBatchRowsInternal(text, 'batch', scoringRules, activeDay, activeMatch);

export const parseGoogleSheetsDelimited = (
  text: string,
  scoringRules: ScoringRules | undefined,
  activeDay: number,
  activeMatch: number
): BatchParseResult | null =>
  parseBatchRowsInternal(text, 'sheets', scoringRules, activeDay, activeMatch);

export interface DelimitedImportPreview {
  rowCount: number;
  matchCount: number;
  teamCount: number;
  playerCount: number;
  hasHeader: boolean;
  matchedColumns: string[];
  sampleRows: Array<{
    matchLabel: string;
    teamName: string;
    playerName: string;
    kills: number;
    damage: number;
  }>;
}

export const summarizeDelimitedPreview = (
  text: string,
  mode: 'single' | 'batch' | 'sheets',
  scoringRules: ScoringRules | undefined,
  activeDay: number,
  activeMatch: number
): DelimitedImportPreview | null => {
  const rows = parseDelimitedRows(text);
  if (rows.length === 0) return null;

  const colIdx = detectTelemetryColumns(rows[0], mode);
  const rawRowCount = colIdx.hasHeader ? Math.max(0, rows.length - 1) : rows.length;
  if (rawRowCount === 0) return null;

  if (mode === 'single') {
    const teams = parseSingleMatchDelimited(
      text,
      scoringRules,
      activeDay,
      activeMatch
    );
    if (teams.length === 0) return null;
    const players = teams.flatMap((t) =>
      t.players.map((p) => ({
        matchLabel: `D${activeDay}-M${activeMatch}`,
        teamName: t.teamName,
        playerName: p.playerName,
        kills: p.kills,
        damage: p.damage,
      }))
    );
    return {
      rowCount: rawRowCount,
      matchCount: 1,
      teamCount: teams.length,
      playerCount: players.length,
      hasHeader: colIdx.hasHeader,
      matchedColumns: colIdx.matchedLabels,
      sampleRows: players.slice(0, 4),
    };
  }

  const batch = parseBatchRowsInternal(
    text,
    mode,
    scoringRules,
    activeDay,
    activeMatch
  );
  if (!batch) return null;

  const teamNames = new Set<string>();
  const sampleRows: DelimitedImportPreview['sampleRows'] = [];
  let playerCount = 0;

  Object.entries(batch.matchesByDay).forEach(([dayStr, dayMatches]) => {
    Object.entries(dayMatches).forEach(([matchStr, teams]) => {
      teams.forEach((t) => {
        teamNames.add(t.teamName.toLowerCase().trim());
        t.players.forEach((p) => {
          playerCount += 1;
          if (sampleRows.length < 4) {
            sampleRows.push({
              matchLabel: `D${dayStr}-M${matchStr}`,
              teamName: t.teamName,
              playerName: p.playerName,
              kills: p.kills,
              damage: p.damage,
            });
          }
        });
      });
    });
  });

  return {
    rowCount: rawRowCount,
    matchCount: batch.matchCount,
    teamCount: teamNames.size,
    playerCount,
    hasHeader: colIdx.hasHeader,
    matchedColumns: colIdx.matchedLabels,
    sampleRows,
  };
};

export interface ParsedWorkbookSheets {
  sheetNames: string[];
  sheets: Record<string, string>;
  preferredSheet: string;
}

export const parseSpreadsheetFile = async (
  file: File
): Promise<ParsedWorkbookSheets> => {
  const buffer = await file.arrayBuffer();
  const workbook = read(buffer, { type: 'array' });
  const sheetNames = workbook.SheetNames || [];
  const sheets: Record<string, string> = {};

  sheetNames.forEach((name) => {
    const ws = workbook.Sheets[name];
    if (ws) {
      sheets[name] = utils.sheet_to_csv(ws);
    }
  });

  const preferredSheet =
    sheetNames.find((n) => n.toLowerCase().includes('raw player telemetry')) ||
    sheetNames.find((n) => n.toLowerCase().includes('telemetry')) ||
    sheetNames[0] ||
    '';

  return { sheetNames, sheets, preferredSheet };
};

export const convertGoogleSheetUrlToCsvUrl = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (!url.hostname.includes('docs.google.com')) {
      return null;
    }

    if (url.pathname.includes('/export') && url.searchParams.get('format') === 'csv') {
      return url.toString();
    }

    const idMatch = url.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!idMatch) return null;

    const spreadsheetId = idMatch[1];
    const hashGid = url.hash.match(/gid=(\d+)/)?.[1];
    const queryGid = url.searchParams.get('gid');
    const gid = queryGid || hashGid || '0';

    return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
  } catch {
    return null;
  }
};

export const buildTemplateDownload = (
  type: 'csv' | 'excel' | 'master' | 'sheets'
): { href: string; filename: string } => {
  let headers = '';
  let example = '';
  let filename = '';

  if (type === 'master') {
    headers =
      'Day,Match,Team Rank,Team Name,Player Rank,Player Name,Kills,Assists,Damage,Time,Manual Pts';
    example =
      '1,1,1,Team Soul,1,SoulxMortal,4,2,800,24:00,0\n1,1,1,Team Soul,2,SoulxViper,2,5,600,24:00,0\n1,2,5,GodLike,1,Jonathan,8,1,1400,18:30,0';
    filename = 'fraglab_master_template.csv';
  } else if (type === 'sheets') {
    headers =
      'Match ID\tDay\tTeam Rank\tTeam Name\tPlayer Rank\tPlayer Name\tDamage\tAssist\tFinishes\tPlay Time (Mins)\tManual Pts';
    example =
      'D1-M1\t1\t1\tSC\t1\tSCxMOON021\t684\t0\t3\t24\t0\nD1-M1\t1\t1\tSC\t7\tSCxAARAV99\t428\t1\t1\t24\t0';
    filename = 'google_sheets_template.tsv';
  } else {
    headers =
      type === 'excel'
        ? 'Team Rank\tTeam Name\tPlayer Rank\tPlayer Name\tDamage\tAssist\tFinishes\tPlay Time (Mins)\tManual Pts'
        : 'Team Rank,Team Name,Player Rank,Player Name,Damage,Assist,Finishes,Play Time (Mins),Manual Pts';
    const sep = type === 'excel' ? '\t' : ',';
    example = `1${sep}Team NXT${sep}1${sep}NXTxPREDATOR${sep}736${sep}0${sep}3${sep}23${sep}0`;
    filename =
      type === 'excel'
        ? 'fraglab_excel_template.tsv'
        : 'fraglab_data_template.csv';
  }

  return {
    href: `data:text/${type === 'excel' || type === 'sheets' ? 'tab-separated-values' : 'csv'};charset=utf-8,${encodeURIComponent(
      `${headers}\n${example}`
    )}`,
    filename,
  };
};
