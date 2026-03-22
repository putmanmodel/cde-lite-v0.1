import { DecisionContext, RouteAction, RoutingDecision } from "../types";

export function applyPolicy(context: DecisionContext): RoutingDecision {
  const notes: string[] = [];
  const { event_class } = context.event_state;

  if (context.event_state.warmup_active) {
    notes.push("Warm-up remains active, so routing stays in bounded monitoring mode.");
    return { action: "MONITOR_ONLY", rationale_notes: notes };
  }

  if (context.event_state.event_mode !== "ACTIVE") {
    notes.push("Deviation has not satisfied persistence and hysteresis requirements for an active event.");
    return { action: "MONITOR_ONLY", rationale_notes: notes };
  }

  if (
    context.top_scope.aggregate_confidence <
    context.manifest.action_routing_thresholds.minimum_confidence_for_escalation
  ) {
    notes.push("Confidence is below the escalation floor, so the action remains monitor-only.");
    return { action: "MONITOR_ONLY", rationale_notes: notes };
  }

  if (
    context.top_scope.aggregate_severity >= context.manifest.action_routing_thresholds.quarantine_min_severity &&
    event_class === "ESCALATION_DOMINANT"
  ) {
    notes.push("Critical persistent escalation-dominant deviation triggers quarantine.");
    return { action: "QUARANTINE", rationale_notes: notes };
  }

  if (
    context.top_scope.aggregate_severity >=
      context.manifest.action_routing_thresholds.constrained_response_min_severity &&
    (event_class === "ESCALATION_DOMINANT" || event_class === "MIXED_DEVIATION")
  ) {
    notes.push(`Persistent high deviation with ${event_class} triggers constrained response.`);
    return { action: "CONSTRAINED_RESPONSE", rationale_notes: notes };
  }

  if (context.top_scope.aggregate_severity >= context.manifest.action_routing_thresholds.review_min_severity) {
    notes.push(`Persistent elevated deviation with ${event_class} is routed for review.`);
    return { action: "REVIEW", rationale_notes: notes };
  }

  notes.push("Active deviation remains below routing thresholds, so the action stays monitor-only.");
  return { action: "MONITOR_ONLY", rationale_notes: notes };
}
