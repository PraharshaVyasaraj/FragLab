export type CarryClass =
  | "BALANCED"
  | "PRIMARY"
  | "HARD_CARRY"
  | "SYSTEM_COLLAPSE";

export interface PlayerAtomic {
  playerName: string;
  teamName: string;
  matchId: string;
  dayId: number;

  kills: number;
  assists: number;
  damage: number;
  survivalTimeSeconds: number;

  teamRank: number;
  individualRank?: number;
  manualPoints?: number;
}

export interface PlayerDerived extends PlayerAtomic {
  damagePerMinute: number;
  killsPerMatch: number;
  kpm: number;
  damageShare: number;
  impactScore: number;

  clutchRating: number;
  supportRating: number;
  performanceTrend: number[];

  assistsPerMinute?: number;
  damagePerKill?: number;
  killAssistCombined?: number;
  survivalPercentile?: number;
  pointsPerMatch?: number;
  killPointsPerMatch?: number;
  placementPointsPerMatch?: number;
  avgKillsPerMatch?: number;
  avgDamagePerMatch?: number;
  avgAssistsPerMatch?: number;
  killToAssistRatio?: number;
  survivedToEndFlag?: number;
  earlyEliminationFlag?: number;

  combatScore?: number;
  efficiencyScore?: number;
  survivalQuality?: number;
  aggressionIndex?: number;
  killEfficiencyRating?: number;
  contributionRate?: number;
  impactPerMinute?: number;
  damageSurvivalIndex?: number;
  killSurvivalIndex?: number;
  pointsEfficiency?: number;
  placementConsistency?: number;
  scoreConsistency?: number;
  boomOrBustIndex?: number;
  avgPlacement?: number;
  activeContributionFlag?: number;
  deadWeightFlag?: number;

  killShare?: number;
  killAboveTeamAvg?: number;
  damageAboveTeamAvg?: number;
  soloCarryProxy?: number;
  carryPlacementBonus?: number;
  survivalLead?: number;
  survivedLongestFlag?: number;
  survivedToEndVsTeam?: number;

  carryClass: CarryClass;
  isOutlier: boolean;
  outlierReason?: string;

  zScoreDamage: number;
  zScoreKills: number;

  history: PlayerHistoryEntry[];
  finishes: number;
  playTimeMinutes: number;
  matchesPlayed: number;
  dpk: number;
}

export interface PlayerHistoryEntry {
  matchId: string;
  day: number;
  damage: number;
  finishes: number;
  impact: number;
  zScoreDamage?: number;
  zScoreKills?: number;
}

export interface TeamMatchStats {
  matchId: string;
  dayId: number;
  teamName: string;
  rank: number;

  placementPoints: number;
  killPoints: number;
  manualPointsAdjustment: number;
  totalPoints: number;

  totalKills: number;
  totalDamage: number;
  totalAssists: number;
  avgSurvivalSeconds: number;

  players: PlayerDerived[];

  flags: string[];

  teamKillDistribution?: number;
  teamDamageDistribution?: number;
  teamActivePlayerCount?: number;
  teamDeadWeightCount?: number;
  teamDamagePerMinute?: number;
  teamKillsPerMinute?: number;
}

export interface MatchData {
  id: string;
  day: number;
  matchInDay: number;
  label: string;
  teams: TeamMatchStats[];
  status: "completed" | "pending";
  timestamp?: number;
}

export interface TeamData {
  rank: number;
  name: string;

  totalPoints: number;
  killPoints: number;
  placementPoints: number;
  manualPointsAdjustment: number;

  totalDamage: number;
  totalFinishes: number;
  matchesPlayed: number;

  avgSurvivalTime: number; // Minutes
  avgPlacement: number;
  aggressionIndex: number;
  efficiencyRating: number; // Points per 1,000 team damage
  conversionRate: number; // Team damage per finish
  lobbyShare: number;

  teamClutchScore: number;
  teamSupportScore: number;

  pointsPerMatch?: number;
  placementConsistency?: number;
  pointsConsistency?: number;
  boomOrBustIndex?: number;
  winRate?: number;
  top3Rate?: number;
  top5Rate?: number;
  avgKillPointsPerMatch?: number;
  avgPlacementPointsPerMatch?: number;
  winProbability?: number;

  damageVariance: number;
  isWinner: boolean;
  flags: string[];
  logoUrl?: string;

  players: PlayerDerived[];

  history: { matchId: string; day: number; points: number; rank: number }[];
  rollingAvgPoints: number;
  trend: "RISING" | "FALLING" | "STABLE";
}

export interface DayData {
  dayId: number;
  matches: MatchData[];
  totalMatches: number;
}

export interface Session {
  id: string;
  days: Record<number, DayData>;
  matches: MatchData[];
  teams: TeamData[];
}

export interface Insight {
  title: string;
  description: string;
  type: "tactical" | "warning" | "performance" | "prediction";
}

export interface ActiveTelemetryMetrics {
  kills: boolean;
  assists: boolean;
  damage: boolean;
  time: boolean;
}

export interface ScoringRules {
  killMultiplier: number;
  rankPoints: Record<number, number>;
  belowThresholdPoints: number;
  activeMetrics?: ActiveTelemetryMetrics;
}

export interface TeamBranding {
  logoUrl?: string;
  primaryColor?: string;
  tag?: string;
}

export interface PlayerBranding {
  photoUrl?: string;
  role?: string;
  countryCode?: string;
}

export interface BrandingConfig {
  orgName: string;
  accentColor: string;
  logoUrl?: string;
  customBackground?: string;
  tournamentName?: string;
  tournamentStage?: string;
  publisherLogoUrl?: string;
  sponsorLogos?: string[];
  teamBranding?: Record<string, TeamBranding>;
  playerBranding?: Record<string, PlayerBranding>;
}

export interface RegistryConfig {
  aliases: Record<string, string>;
  adjustments: Record<string, number>;
}

export interface Snapshot {
  meta: {
    type: "FRAGLAB_SNAPSHOT";
    version: string;
    timestamp: number;
    hash: string;
    label?: string;
  };
  config: {
    rules: ScoringRules;
    branding: BrandingConfig;
    mode: "manual" | "auto";
  };
  data: {
    matches: MatchData[];
  };
  analysis: {
    insights: Insight[];
  };
}

export interface WorkspaceSaveFile {
  meta: {
    type: "FRAGLAB_WORKSPACE";
    version: string;
    timestamp: number;
    hash: string;
    workflowStep?: "ingestion" | "analysis";
  };
  config: {
    rules: ScoringRules;
    branding: BrandingConfig;
    mode: "manual" | "auto";
  };
  data: {
    matches: MatchData[];
  };
}

export interface Tournament {
  id: string;
  metadata: {
    name: string;
    createdAt: number;
    lastModified: number;
  };
  rawMatches: MatchData[];
  scoringRules: ScoringRules;
  brandingConfig: BrandingConfig;
  insights: Insight[];
  workflowStep: "ingestion" | "analysis";
  operationMode: "manual" | "auto";
  isAutoInsightsEnabled: boolean;
}

export interface Workspace {
  version: string;
  tournaments: Tournament[];
  activeTournamentId: string | null;
}

export type SortConfig = {
  key: keyof TeamData | "aggressionIndex" | "conversionRate";
  direction: "asc" | "desc";
} | null;

export type ViewScope =
  | { type: "tournament" }
  | { type: "day"; day: number }
  | { type: "match"; matchId: string };

export type StudioBrandkitId =
  | "neo-tokyo"
  | "invitational"
  | "national-broadcast"
  | "arena-crimson";

export type StudioTemplateId =
  | "standings"
  | "mvp"
  | "faceoff"
  | "team-spotlight"
  | "player-spotlight";

export type StudioAspectRatio = "16:9" | "4:5" | "1:1" | "9:16";

export type StudioSplitMode = "all" | "1-8" | "9-16" | "top-12";

export type StudioStandingsLayout = "auto" | "hero" | "podium" | "ladder";

export type StudioBlendMode =
  | "multiply"
  | "screen"
  | "overlay"
  | "soft-light"
  | "normal";

export interface StudioLaunchContext {
  initialTemplate?: StudioTemplateId;
  focusTeamA?: string;
  focusTeamB?: string;
  focusPlayer?: string;
}

export type ActiveWorkspaceView =
  | { type: "dashboard" }
  | { type: "team"; teamName: string }
  | {
      type: "player";
      playerName: string;
      teamName: string;
      from: "dashboard" | "team";
    }
  | { type: "live-lab" }
  | { type: "statistics" }
  | ({ type: "studio" } & StudioLaunchContext);
