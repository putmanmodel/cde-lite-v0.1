import { RuntimeManifest, ScopeName, SeverityRegime } from "../types";

export function aggregateSeverity(
  layerDeviation: Record<"lexical" | "pragmatic" | "semantic" | "affective", number>,
  scope: ScopeName,
  manifest: RuntimeManifest
): number {
  const weights = manifest.layer_weights_by_scope[scope];
  return Math.min(
    1,
    layerDeviation.lexical * weights.lexical +
      layerDeviation.pragmatic * weights.pragmatic +
      layerDeviation.semantic * weights.semantic +
      layerDeviation.affective * weights.affective
  );
}

export function classifySeverityRegime(
  severity: number,
  manifest: RuntimeManifest
): SeverityRegime {
  if (severity >= manifest.severity_thresholds.critical) {
    return "CRITICAL";
  }
  if (severity >= manifest.severity_thresholds.high) {
    return "HIGH";
  }
  if (severity >= manifest.severity_thresholds.elevated) {
    return "ELEVATED";
  }
  return "LOW";
}
