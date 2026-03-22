import { shouldRemainActive } from "./hysteresis";
import { updatePersistence } from "./persistence";
import { detectTurningPoint } from "./turningPoint";
import { EventClass, EventState, RuntimeManifest, ScopeDeviationSummary } from "../types";

function classifyEventClass(
  topScope: ScopeDeviationSummary,
  rankedScopes: ScopeDeviationSummary[],
  isActive: boolean
): EventClass {
  if (!isActive) {
    return "NO_EVENT";
  }

  if (
    topScope.layer_deviation.lexical + topScope.layer_deviation.pragmatic >= 1.0 &&
    topScope.layer_deviation.pragmatic >= 0.35
  ) {
    return "ESCALATION_DOMINANT";
  }

  if (
    topScope.layer_deviation.semantic >= 0.55 &&
    topScope.layer_deviation.affective >= 0.15 &&
    topScope.layer_deviation.pragmatic < 0.45
  ) {
    return "INVERSION_DOMINANT";
  }

  const secondScope = rankedScopes[1];
  const scopeGap = secondScope
    ? topScope.aggregate_severity - secondScope.aggregate_severity
    : topScope.aggregate_severity;

  if (scopeGap >= 0.2) {
    return "SCOPE_DISCREPANCY_DOMINANT";
  }

  return "MIXED_DEVIATION";
}

function nextFreezeState(
  previous: EventState,
  severity: number,
  turnId: string,
  manifest: RuntimeManifest
): Pick<EventState, "baseline_frozen" | "freeze_reason" | "freeze_started_at_turn_id" | "freeze_count"> {
  const shouldStartFreeze = severity >= manifest.freeze_policy.entry_severity_threshold;
  const shouldRemainFrozen =
    previous.baseline_frozen && severity >= manifest.freeze_policy.exit_severity_threshold;

  if (shouldStartFreeze || shouldRemainFrozen) {
    const newlyFrozen = !previous.baseline_frozen;
    return {
      baseline_frozen: true,
      freeze_reason: manifest.freeze_policy.reason,
      freeze_started_at_turn_id: newlyFrozen
        ? turnId
        : previous.freeze_started_at_turn_id ?? turnId,
      freeze_count: newlyFrozen ? previous.freeze_count + 1 : previous.freeze_count
    };
  }

  return {
    baseline_frozen: false,
    freeze_reason: "NONE",
    freeze_started_at_turn_id: undefined,
    freeze_count: previous.freeze_count
  };
}

export function classifyEvent(
  previous: EventState,
  topScope: ScopeDeviationSummary,
  rankedScopes: ScopeDeviationSummary[],
  turnId: string,
  manifest: RuntimeManifest
): EventState {
  const turning_point = detectTurningPoint(
    previous.last_aggregate_severity,
    topScope.aggregate_severity,
    manifest
  );
  const persistence_value = updatePersistence(
    previous.persistence_value,
    topScope.aggregate_severity,
    manifest
  );
  const warmup_active = topScope.warmup_active;
  const freezeState = nextFreezeState(previous, topScope.aggregate_severity, turnId, manifest);

  if (warmup_active) {
    return {
      event_mode: "WARMUP",
      event_class: "NO_EVENT",
      active_scope: topScope.scope,
      active_scope_key: topScope.scope_key,
      entered_at_turn_id: undefined,
      persistence_value,
      last_aggregate_severity: topScope.aggregate_severity,
      turning_point,
      warmup_active,
      ...freezeState
    };
  }

  const strongEntry =
    topScope.aggregate_severity >= manifest.event_entry_threshold &&
    persistence_value >= manifest.persistence_accumulation.activation_count;
  const accumulatedElevatedEntry =
    topScope.aggregate_severity >= manifest.severity_thresholds.elevated &&
    persistence_value >= manifest.persistence_accumulation.activation_count - 0.5;
  const shouldEnter = strongEntry || accumulatedElevatedEntry;
  const isActive = previous.event_mode === "ACTIVE" || shouldEnter;
  const event_class = classifyEventClass(topScope, rankedScopes, isActive);

  if (previous.event_mode === "ACTIVE") {
    if (shouldRemainActive(topScope.aggregate_severity, manifest)) {
      return {
        event_mode: "ACTIVE",
        event_class,
        active_scope: topScope.scope,
        active_scope_key: topScope.scope_key,
        entered_at_turn_id: previous.entered_at_turn_id ?? turnId,
        persistence_value,
        last_aggregate_severity: topScope.aggregate_severity,
        turning_point,
        warmup_active: false,
        ...freezeState
      };
    }

    return {
      event_mode: "IDLE",
      event_class: "NO_EVENT",
      // In IDLE, these fields expose current top-scope context for CLI visibility.
      active_scope: topScope.scope,
      active_scope_key: topScope.scope_key,
      entered_at_turn_id: undefined,
      persistence_value,
      last_aggregate_severity: topScope.aggregate_severity,
      turning_point,
      warmup_active: false,
      ...freezeState
    };
  }

  if (shouldEnter) {
    return {
      event_mode: "ACTIVE",
      event_class,
      active_scope: topScope.scope,
      active_scope_key: topScope.scope_key,
      entered_at_turn_id: turnId,
      persistence_value,
      last_aggregate_severity: topScope.aggregate_severity,
      turning_point,
      warmup_active: false,
      ...freezeState
    };
  }

  return {
    event_mode: "IDLE",
    event_class: "NO_EVENT",
    active_scope: topScope.scope,
    active_scope_key: topScope.scope_key,
    entered_at_turn_id: undefined,
    persistence_value,
    last_aggregate_severity: topScope.aggregate_severity,
    turning_point,
    warmup_active: false,
    ...freezeState
  };
}
