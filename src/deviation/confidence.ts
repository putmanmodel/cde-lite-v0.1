import { ConfidenceRegime, ExtractionBundle, RuntimeManifest } from "../types";

export function aggregateConfidence(extraction: ExtractionBundle): number {
  return (
    extraction.lexical.confidence +
    extraction.pragmatic.confidence +
    extraction.semantic.confidence +
    extraction.affective.confidence
  ) / 4;
}

export function classifyConfidenceRegime(
  confidence: number,
  manifest: RuntimeManifest
): ConfidenceRegime {
  if (confidence >= manifest.confidence_thresholds.high) {
    return "HIGH";
  }
  if (confidence >= manifest.confidence_thresholds.medium) {
    return "MEDIUM";
  }
  return "LOW";
}
