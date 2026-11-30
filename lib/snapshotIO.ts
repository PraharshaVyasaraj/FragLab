import {
  BrandingConfig,
  MatchData,
  PlayerDerived,
  ScoringRules,
  Snapshot,
  TeamMatchStats,
  WorkspaceSaveFile,
} from '../types';
import { DEFAULT_SCORING_RULES } from '../services/analyticsEngine';
import { generateSnapshot } from '../services/exportEngine';

export const DEFAULT_BRANDING: BrandingConfig = {
  orgName: 'FragLab',
  accentColor: '#ef4444',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isFiniteNum = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isValidPlayer = (value: unknown): value is PlayerDerived => {
  if (!isRecord(value)) return false;
  return (
    typeof value.playerName === 'string' &&
    typeof value.teamName === 'string' &&
    isFiniteNum(value.kills) &&
    isFiniteNum(value.damage) &&
    isFiniteNum(value.assists) &&
    isFiniteNum(value.survivalTimeSeconds)
  );
};

const isValidTeamMatchStats = (value: unknown): value is TeamMatchStats => {
  if (!isRecord(value)) return false;
  return (
    typeof value.teamName === 'string' &&
    isFiniteNum(value.rank) &&
    Array.isArray(value.players) &&
    value.players.every(isValidPlayer)
  );
};

const isValidMatchData = (value: unknown): value is MatchData => {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    isFiniteNum(value.day) &&
    isFiniteNum(value.matchInDay) &&
    Array.isArray(value.teams) &&
    value.teams.every(isValidTeamMatchStats)
  );
};

const isValidScoringRules = (value: unknown): value is ScoringRules => {
  if (!isRecord(value)) return false;
  return (
    isFiniteNum(value.killMultiplier) &&
    isRecord(value.rankPoints) &&
    isFiniteNum(value.belowThresholdPoints)
  );
};

const isValidBranding = (value: unknown): value is BrandingConfig => {
  if (!isRecord(value)) return false;
  return (
    typeof value.orgName === 'string' && typeof value.accentColor === 'string'
  );
};

const isValidSnapshotContainer = (
  value: unknown,
  expectedType: 'FRAGLAB_SNAPSHOT' | 'FRAGLAB_WORKSPACE'
): value is Snapshot | WorkspaceSaveFile => {
  if (!isRecord(value)) return false;
  if (!isRecord(value.meta) || !isRecord(value.config) || !isRecord(value.data)) {
    return false;
  }
  const typeVal =
    typeof value.meta.type === 'string' ? value.meta.type.toUpperCase() : '';
  if (typeVal !== expectedType) return false;
  if (!isValidScoringRules(value.config.rules)) return false;
  if (!isValidBranding(value.config.branding)) return false;
  if (!Array.isArray(value.data.matches)) return false;
  return value.data.matches.every(isValidMatchData);
};

export type ParsedStateResult =
  | { ok: true; kind: 'snapshot'; snapshot: Snapshot }
  | {
      ok: true;
      kind: 'workspace';
      matches: MatchData[];
      rules: ScoringRules;
      branding: BrandingConfig;
      version: string;
      workflowStep: 'ingestion' | 'analysis';
    }
  | { ok: false; error: string };

export const parseSavedStateJson = (rawText: string): ParsedStateResult => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Failed to parse save file. Ensure it is valid FragLab JSON.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Invalid save file format.' };
  }

  const metaType =
    isRecord(parsed.meta) && typeof parsed.meta.type === 'string'
      ? parsed.meta.type.toUpperCase()
      : '';

  if (metaType === 'FRAGLAB_WORKSPACE') {
    if (!isValidSnapshotContainer(parsed, 'FRAGLAB_WORKSPACE')) {
      return {
        ok: false,
        error:
          'Invalid workspace file: corrupted or missing match/team/player records.',
      };
    }
    const ws = parsed as WorkspaceSaveFile;
    const step =
      ws.meta.workflowStep === 'ingestion' || ws.meta.workflowStep === 'analysis'
        ? ws.meta.workflowStep
        : ws.data.matches.length > 0
        ? 'analysis'
        : 'ingestion';
    return {
      ok: true,
      kind: 'workspace',
      matches: ws.data.matches,
      rules: ws.config.rules,
      branding: ws.config.branding,
      version: ws.meta.version || '1.0',
      workflowStep: step,
    };
  }

  if (metaType === 'FRAGLAB_SNAPSHOT') {
    if (!isValidSnapshotContainer(parsed, 'FRAGLAB_SNAPSHOT')) {
      return {
        ok: false,
        error:
          'Invalid snapshot file: corrupted or missing match/team/player records.',
      };
    }
    const snap = parsed as Snapshot;
    // Backward compatibility: older "Save Work" files used type FRAGLAB_SNAPSHOT with hash "export-*"
    if (typeof snap.meta.hash === 'string' && snap.meta.hash.startsWith('export-')) {
      return {
        ok: true,
        kind: 'workspace',
        matches: snap.data.matches,
        rules: snap.config.rules,
        branding: snap.config.branding,
        version: snap.meta.version || '1.0',
        workflowStep: snap.data.matches.length > 0 ? 'analysis' : 'ingestion',
      };
    }
    return { ok: true, kind: 'snapshot', snapshot: snap };
  }

  if (!Array.isArray(parsed.data) || !parsed.data.every(isValidMatchData)) {
    return {
      ok: false,
      error: 'Invalid save file: missing or malformed match records.',
    };
  }

  const migratedMatches: MatchData[] = parsed.data.map((m) => ({
    ...m,
    teams: m.teams.map((t) => ({
      ...t,
      players: t.players.map((p) => ({
        ...p,
        kpm: p.kpm ?? p.kills,
        matchesPlayed: p.matchesPlayed ?? 1,
      })),
    })),
  }));

  const rules = isValidScoringRules(parsed.rules)
    ? parsed.rules
    : DEFAULT_SCORING_RULES;
  const branding = isValidBranding(parsed.branding)
    ? parsed.branding
    : DEFAULT_BRANDING;
  const version = typeof parsed.version === 'string' ? parsed.version : '1.0';

  return {
    ok: true,
    kind: 'workspace',
    matches: migratedMatches,
    rules,
    branding,
    version,
    workflowStep: 'ingestion',
  };
};

export const downloadJsonContent = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const buildWorkspaceStateJson = (
  matches: MatchData[],
  rules: ScoringRules,
  branding: BrandingConfig,
  workflowStep: 'ingestion' | 'analysis' = 'analysis'
): string => {
  const stateToSave: WorkspaceSaveFile = {
    meta: {
      type: 'FRAGLAB_WORKSPACE',
      version: '1.1',
      timestamp: Date.now(),
      hash: `workspace-${Date.now()}`,
      workflowStep,
    },
    config: {
      rules,
      branding,
      mode: 'manual',
    },
    data: {
      matches,
    },
  };
  return JSON.stringify(stateToSave, null, 2);
};

export const buildPublishedSnapshotJson = (
  matches: MatchData[],
  rules: ScoringRules,
  branding: BrandingConfig
): string => {
  return generateSnapshot(
    matches,
    rules,
    branding,
    [],
    'manual',
    `Full Export ${new Date().toLocaleDateString()}`
  );
};
