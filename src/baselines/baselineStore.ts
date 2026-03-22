import {
  BaselineLayerStats,
  BaselineUpdateStatus,
  BaselineProfile,
  ExtractionBundle,
  LayerName,
  PipelineState,
  RuntimeManifest,
  ScopeSelection
} from "../types";

function createLayerStats(): Record<LayerName, BaselineLayerStats> {
  return {
    lexical: { mean_score: 0, count: 0 },
    pragmatic: { mean_score: 0, count: 0 },
    semantic: { mean_score: 0, count: 0 },
    affective: { mean_score: 0, count: 0 }
  };
}

export function getOrCreateBaseline(
  state: PipelineState,
  selected: ScopeSelection,
  manifest: RuntimeManifest
): BaselineProfile {
  const existing = state.baselines.get(selected.scope_key);
  if (existing) {
    return existing;
  }

  const profile: BaselineProfile = {
    scope: selected.scope,
    scope_key: selected.scope_key,
    observed_turn_count: 0,
    baseline_turn_count: 0,
    baseline_manifest_version: manifest.manifest_version,
    layers: createLayerStats()
  };
  state.baselines.set(selected.scope_key, profile);
  return profile;
}

export function updateBaselines(
  state: PipelineState,
  scopes: ScopeSelection[],
  extraction: ExtractionBundle,
  manifest: RuntimeManifest
): BaselineUpdateStatus {
  if (scopes.length === 0) {
    return "SKIPPED_OTHER";
  }

  for (const scope of scopes) {
    const baseline = getOrCreateBaseline(state, scope, manifest);
    baseline.observed_turn_count += 1;
  }

  if (!manifest.baseline_update_policy.allow_during_warmup && state.event_state.warmup_active) {
    return "SKIPPED_POLICY";
  }

  if (
    manifest.baseline_update_policy.suppress_when_frozen &&
    state.event_state.baseline_frozen &&
    manifest.freeze_policy.suppress_baseline_updates
  ) {
    return "SUPPRESSED_FROZEN";
  }

  const layerNames: LayerName[] = ["lexical", "pragmatic", "semantic", "affective"];
  for (const scope of scopes) {
    const baseline = getOrCreateBaseline(state, scope, manifest);
    baseline.baseline_turn_count += 1;
    for (const layer of layerNames) {
      const nextScore = extraction[layer].score;
      const current = baseline.layers[layer];
      current.mean_score = (current.mean_score * current.count + nextScore) / (current.count + 1);
      current.count += 1;
    }
  }
  return "APPLIED";
}
