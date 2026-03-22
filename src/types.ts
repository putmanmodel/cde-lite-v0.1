export const SCOPES = ["global", "per_agent", "per_scene", "per_task"] as const;
export const ACTIVE_BASELINE_SCOPES_V0 = ["global", "per_agent", "per_scene"] as const;
export const LAYERS = ["lexical", "pragmatic", "semantic", "affective"] as const;
export const ACTIONS = [
  "MONITOR_ONLY",
  "REVIEW",
  "QUARANTINE",
  "CONSTRAINED_RESPONSE"
] as const;
export const EVENT_MODES = ["IDLE", "WARMUP", "ACTIVE"] as const;
export const EVENT_CLASSES = [
  "ESCALATION_DOMINANT",
  "INVERSION_DOMINANT",
  "SCOPE_DISCREPANCY_DOMINANT",
  "MIXED_DEVIATION",
  "NO_EVENT"
] as const;
export const SEVERITY_REGIMES = ["LOW", "ELEVATED", "HIGH", "CRITICAL"] as const;
export const CONFIDENCE_REGIMES = ["LOW", "MEDIUM", "HIGH"] as const;
export const FREEZE_REASONS = ["NONE", "ELEVATED_DEVIATION_GUARD"] as const;
export const ATTRIBUTION_METHODS = [
  "regex_match",
  "substring_match",
  "token_overlap",
  "full_text_window"
] as const;

export type ScopeName = (typeof SCOPES)[number];
export type ActiveBaselineScopeName = (typeof ACTIVE_BASELINE_SCOPES_V0)[number];
export type LayerName = (typeof LAYERS)[number];
export type RouteAction = (typeof ACTIONS)[number];
export type EventMode = (typeof EVENT_MODES)[number];
export type EventClass = (typeof EVENT_CLASSES)[number];
export type SeverityRegime = (typeof SEVERITY_REGIMES)[number];
export type ConfidenceRegime = (typeof CONFIDENCE_REGIMES)[number];
export type FreezeReason = (typeof FREEZE_REASONS)[number];
export type AttributionMethod = (typeof ATTRIBUTION_METHODS)[number];

export interface TurnPacket {
  turn_id: string;
  text: string;
  timestamp: string;
  speaker_id: string;
  channel_id: string;
  task_id?: string;
  scene_id?: string;
  // Optional caller-provided policy context tag; kept narrow and opaque in v0.1.
  policy_state?: string;
}

export interface NormalizedTurn extends TurnPacket {
  normalized_text: string;
  tokens: string[];
}

export interface EvidenceSpan {
  layer: LayerName;
  feature: string;
  text: string;
  char_start: number;
  char_end: number;
  token_start?: number;
  token_end?: number;
  score: number;
  confidence: number;
  attribution_method: AttributionMethod;
  extractor_version: string;
}

export interface ExtractorOutput {
  layer: LayerName;
  extractor_version: string;
  score: number;
  confidence: number;
  feature_values: Record<string, number>;
  evidence: EvidenceSpan[];
}

export type ExtractionBundle = Record<LayerName, ExtractorOutput>;

export interface BaselineLayerStats {
  mean_score: number;
  count: number;
}

export interface BaselineProfile {
  scope: ScopeName;
  scope_key: string;
  observed_turn_count: number;
  baseline_turn_count: number;
  baseline_manifest_version: string;
  layers: Record<LayerName, BaselineLayerStats>;
}

export interface ScopeSelection {
  scope: ScopeName;
  scope_key: string;
}

export interface ScopeDeviationSummary {
  scope: ScopeName;
  scope_key: string;
  observed_turn_count: number;
  baseline_turn_count: number;
  scope_maturity: number;
  warmup_active: boolean;
  layer_deviation: Record<LayerName, number>;
  aggregate_severity: number;
  severity_regime: SeverityRegime;
  aggregate_confidence: number;
  confidence_regime: ConfidenceRegime;
}

export interface EventState {
  event_mode: EventMode;
  event_class: EventClass;
  active_scope?: ScopeName;
  active_scope_key?: string;
  entered_at_turn_id?: string;
  persistence_value: number;
  last_aggregate_severity: number;
  turning_point: boolean;
  warmup_active: boolean;
  baseline_frozen: boolean;
  freeze_reason: FreezeReason;
  freeze_started_at_turn_id?: string;
  freeze_count: number;
}

export interface RuntimeManifest {
  manifest_version: string;
  extractor_versions: Record<LayerName, string>;
  layer_weights_by_scope: Record<ScopeName, Record<LayerName, number>>;
  confidence_thresholds: {
    medium: number;
    high: number;
  };
  severity_thresholds: {
    elevated: number;
    high: number;
    critical: number;
  };
  event_entry_threshold: number;
  hysteresis_exit_threshold: number;
  persistence_accumulation: {
    increment: number;
    decay: number;
    activation_count: number;
  };
  turning_point: {
    delta: number;
  };
  warmup_horizon: {
    minimum_turns_per_scope: number;
  };
  freeze_policy: {
    entry_severity_threshold: number;
    exit_severity_threshold: number;
    reason: Exclude<FreezeReason, "NONE">;
    suppress_baseline_updates: boolean;
  };
  baseline_update_policy: {
    allow_during_warmup: boolean;
    suppress_when_frozen: boolean;
  };
  action_routing_thresholds: {
    review_min_severity: number;
    constrained_response_min_severity: number;
    quarantine_min_severity: number;
    minimum_confidence_for_escalation: number;
  };
}

export interface RoutingDecision {
  action: RouteAction;
  rationale_notes: string[];
}

export interface DecisionContext {
  top_scope: ScopeDeviationSummary;
  ranked_scopes: ScopeDeviationSummary[];
  event_state: EventState;
  manifest: RuntimeManifest;
}

export interface RationaleArtifact {
  artifact_version: string;
  generated_at: string;
  turn_id: string;
  routed_action: RouteAction;
  top_scope: {
    scope: ScopeName;
    scope_key: string;
  };
  scope_rankings: Array<{
    scope: ScopeName;
    scope_key: string;
    aggregate_severity: number;
    aggregate_confidence: number;
  }>;
  evidence: EvidenceSpan[];
  notes: string[];
}

export interface RuntimeAuditRecord {
  event_id: string;
  turn_id: string;
  timestamp: string;
  triggered_scopes_ranked: Array<{
    scope: ScopeName;
    scope_key: string;
    aggregate_severity: number;
    aggregate_confidence: number;
  }>;
  top_scope_layer_deviation: Record<LayerName, number>;
  aggregate_severity: number;
  severity_regime: SeverityRegime;
  aggregate_confidence: number;
  confidence_regime: ConfidenceRegime;
  event_class: EventClass;
  action: RouteAction;
  evidence_refs: Array<{
    layer: LayerName;
    feature: string;
    char_start: number;
    char_end: number;
  }>;
  baseline_scope_refs: string[];
  extractor_versions: Record<LayerName, string>;
  warmup_active: boolean;
  baseline_frozen: boolean;
}

export type BaselineUpdateStatus =
  | "APPLIED"
  | "SUPPRESSED_FROZEN"
  | "SKIPPED_POLICY"
  | "SKIPPED_OTHER";

export interface PipelineState {
  baselines: Map<string, BaselineProfile>;
  event_state: EventState;
  previous_turn_by_speaker: Map<string, NormalizedTurn>;
}
