import { getOrCreateBaseline } from "../baselines/baselineStore";
import { isWarmup } from "../baselines/warmup";
import { aggregateSeverity, classifySeverityRegime } from "./aggregateSeverity";
import { aggregateConfidence, classifyConfidenceRegime } from "./confidence";
import { computeLayerDeviation } from "./layerDistance";
import { ExtractionBundle, PipelineState, RuntimeManifest, ScopeDeviationSummary, ScopeSelection } from "../types";

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function computeScopeMaturity(observedTurnCount: number, manifest: RuntimeManifest): number {
  return clamp(observedTurnCount / manifest.warmup_horizon.minimum_turns_per_scope);
}

export function rankScopeDeviation(
  state: PipelineState,
  scopes: ScopeSelection[],
  extraction: ExtractionBundle,
  manifest: RuntimeManifest
): ScopeDeviationSummary[] {
  return scopes
    .map((selected) => {
      const baseline = getOrCreateBaseline(state, selected, manifest);
      const layer_deviation = computeLayerDeviation(baseline, extraction);
      const aggregate_severity = aggregateSeverity(layer_deviation, selected.scope, manifest);
      const scope_maturity = computeScopeMaturity(baseline.observed_turn_count, manifest);
      const aggregate_confidence = aggregateConfidence(extraction);
      return {
        scope: selected.scope,
        scope_key: selected.scope_key,
        observed_turn_count: baseline.observed_turn_count,
        baseline_turn_count: baseline.baseline_turn_count,
        scope_maturity,
        warmup_active: isWarmup(
          baseline.observed_turn_count,
          manifest.warmup_horizon.minimum_turns_per_scope
        ),
        layer_deviation,
        aggregate_severity,
        severity_regime: classifySeverityRegime(aggregate_severity, manifest),
        aggregate_confidence,
        confidence_regime: classifyConfidenceRegime(aggregate_confidence, manifest)
      };
    })
    .sort((left, right) => {
      const severityGap = right.aggregate_severity - left.aggregate_severity;
      if (Math.abs(severityGap) > 0.01) {
        return severityGap;
      }

      // When severities are effectively tied, surface local novelty before mature familiarity.
      const maturityGap = left.scope_maturity - right.scope_maturity;
      if (Math.abs(maturityGap) > 0.01) {
        return maturityGap;
      }

      return left.scope_key.localeCompare(right.scope_key);
    });
}
