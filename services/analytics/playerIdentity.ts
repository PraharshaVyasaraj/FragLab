import { ScoringRules } from '../../types';

export const DEFAULT_SCORING_RULES: ScoringRules = {
  killMultiplier: 1,
  rankPoints: {
    1: 10,
    2: 6,
    3: 5,
    4: 4,
    5: 3,
    6: 2,
    7: 1,
    8: 1,
  },
  belowThresholdPoints: 0,
  activeMetrics: {
    kills: true,
    assists: true,
    damage: true,
    time: true,
  },
};

export const safeDivide = (num: number, den: number): number => {
  return den === 0 ? 0 : num / den;
};

export const calculateStdDev = (values: number[]): number => {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map((v) => Math.pow(v - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / squareDiffs.length;
  return Math.sqrt(avgSquareDiff);
};

export interface ParsedPlayerIdentity {
  tag: string;
  ign: string;
  separator: string;
  fullName: string;
}

/**
 * Splits a raw player name into tag, separator, and IGN using a 2-6 character alphanumeric
 * prefix followed by separator characters (whitespace, `-`, `_`, `|`, `•`, `.`),
 * falling back to stripping a matching leading `teamName` prefix (including `x`/`X`).
 */
export const parsePlayerIdentity = (rawName: string, teamName?: string): ParsedPlayerIdentity => {
  if (!rawName) return { tag: '', ign: 'UNKNOWN', separator: '', fullName: 'UNKNOWN' };

  const name = rawName.trim();
  const cleanTeam = (teamName || '').trim();
  const teamTag = cleanTeam.replace(/^TEAM\s+/i, '').split(/[\s\-_]+/)[0]?.toUpperCase() || '';

  const sepMatch = name.match(/^([A-Za-z0-9]{2,6})([\s\-_|•.]+)(.+)$/);
  if (sepMatch) {
    return {
      tag: sepMatch[1],
      ign: sepMatch[3].trim(),
      separator: sepMatch[2],
      fullName: name,
    };
  }

  if (teamTag && name.toUpperCase().startsWith(teamTag) && name.length > teamTag.length + 1) {
    const remainder = name.substring(teamTag.length);
    const matchedSep = remainder.match(/^([\s\-_|•.xX]+)(.+)$/);
    if (matchedSep) {
      return {
        tag: teamTag,
        ign: matchedSep[2].trim(),
        separator: matchedSep[1],
        fullName: name,
      };
    }
    return {
      tag: teamTag,
      ign: remainder,
      separator: '_',
      fullName: name,
    };
  }

  return {
    tag: teamTag,
    ign: name,
    separator: teamTag ? '_' : '',
    fullName: name,
  };
};

export const normalizePlayerName = (rawName: string, teamName: string): string => {
  if (!rawName) return 'UNKNOWN';
  const trimmed = rawName.trim();
  if (!trimmed) return 'UNKNOWN';

  const identity = parsePlayerIdentity(trimmed, teamName);
  if (identity.separator && identity.ign && identity.ign !== 'UNKNOWN' && trimmed.includes(identity.separator)) {
    return trimmed;
  }

  const teamTag = (teamName || '').toUpperCase().replace(/^TEAM\s+/i, '').split(/[\s\-_]+/)[0];
  if (teamTag && !trimmed.toUpperCase().startsWith(teamTag)) {
    return `${teamTag}_${trimmed}`;
  }

  return trimmed;
};
