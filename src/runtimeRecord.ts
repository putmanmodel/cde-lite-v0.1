import {
  EventState,
  ExtractionBundle,
  RuntimeAuditRecord,
  RuntimeManifest,
  RoutingDecision,
  ScopeDeviationSummary,
  TurnPacket
} from "./types";
import { gatherEvidence } from "./rationale/evidenceSpans";

export function buildRuntimeAuditRecord(args: {
  turn: TurnPacket;
  ranked_scopes: ScopeDeviationSummary[];
  top_scope: ScopeDeviationSummary;
  extraction: ExtractionBundle;
  event_state: EventState;
  routing_decision: RoutingDecision;
  manifest: RuntimeManifest;
}): RuntimeAuditRecord {
  const evidence = gatherEvidence(args.extraction);
  return {
    event_id: `${args.turn.turn_id}:${args.event_state.event_class}`,
    turn_id: args.turn.turn_id,
    timestamp: args.turn.timestamp,
    triggered_scopes_ranked: args.ranked_scopes.map((scope) => ({
      scope: scope.scope,
      scope_key: scope.scope_key,
      aggregate_severity: scope.aggregate_severity,
      aggregate_confidence: scope.aggregate_confidence
    })),
    top_scope_layer_deviation: args.top_scope.layer_deviation,
    aggregate_severity: args.top_scope.aggregate_severity,
    severity_regime: args.top_scope.severity_regime,
    aggregate_confidence: args.top_scope.aggregate_confidence,
    confidence_regime: args.top_scope.confidence_regime,
    event_class: args.event_state.event_class,
    action: args.routing_decision.action,
    evidence_refs: evidence.map((item) => ({
      layer: item.layer,
      feature: item.feature,
      char_start: item.char_start,
      char_end: item.char_end
    })),
    baseline_scope_refs: args.ranked_scopes.map(
      (scope) => `${scope.scope_key}@${args.manifest.manifest_version}`
    ),
    extractor_versions: {
      lexical: args.extraction.lexical.extractor_version,
      pragmatic: args.extraction.pragmatic.extractor_version,
      semantic: args.extraction.semantic.extractor_version,
      affective: args.extraction.affective.extractor_version
    },
    warmup_active: args.event_state.warmup_active,
    baseline_frozen: args.event_state.baseline_frozen
  };
}
