import { BaselineProfile, ExtractionBundle, LayerName } from "../types";

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function computeLayerDeviation(
  baseline: BaselineProfile,
  extraction: ExtractionBundle
): Record<LayerName, number> {
  return {
    lexical: clamp(Math.abs(extraction.lexical.score - baseline.layers.lexical.mean_score)),
    pragmatic: clamp(Math.abs(extraction.pragmatic.score - baseline.layers.pragmatic.mean_score)),
    semantic: clamp(Math.abs(extraction.semantic.score - baseline.layers.semantic.mean_score)),
    affective: clamp(Math.abs(extraction.affective.score - baseline.layers.affective.mean_score))
  };
}
