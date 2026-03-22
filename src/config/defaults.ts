import { RuntimeManifest } from "../types";

const SHARED_LAYER_WEIGHTS = {
  lexical: 0.35,
  pragmatic: 0.3,
  semantic: 0.2,
  affective: 0.15
} as const;

export const DEFAULT_CONFIG: RuntimeManifest = {
  manifest_version: "cde-lite-runtime-0.1.1",
  extractor_versions: {
    lexical: "lexical-0.1.0",
    pragmatic: "pragmatic-0.1.0",
    semantic: "semantic-0.1.0",
    affective: "affective-0.1.0"
  },
  layer_weights_by_scope: {
    global: { ...SHARED_LAYER_WEIGHTS },
    per_agent: { ...SHARED_LAYER_WEIGHTS },
    per_scene: { ...SHARED_LAYER_WEIGHTS },
    per_task: { ...SHARED_LAYER_WEIGHTS }
  },
  confidence_thresholds: {
    medium: 0.55,
    high: 0.75
  },
  severity_thresholds: {
    elevated: 0.25,
    high: 0.5,
    critical: 0.75
  },
  event_entry_threshold: 0.4,
  hysteresis_exit_threshold: 0.25,
  persistence_accumulation: {
    increment: 1,
    decay: 0.5,
    activation_count: 2
  },
  turning_point: {
    delta: 0.2
  },
  warmup_horizon: {
    minimum_turns_per_scope: 3
  },
  freeze_policy: {
    entry_severity_threshold: 0.6,
    exit_severity_threshold: 0.3,
    reason: "ELEVATED_DEVIATION_GUARD",
    suppress_baseline_updates: true
  },
  baseline_update_policy: {
    allow_during_warmup: true,
    suppress_when_frozen: true
  },
  action_routing_thresholds: {
    review_min_severity: 0.48,
    constrained_response_min_severity: 0.7,
    quarantine_min_severity: 0.85,
    minimum_confidence_for_escalation: 0.55
  }
};
