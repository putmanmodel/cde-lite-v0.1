import { EvidenceSpan, ExtractionBundle, LayerName, RuntimeManifest } from "../types";

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function createEvidenceSpan(args: {
  layer: LayerName;
  feature: string;
  text: string;
  char_start: number;
  char_end: number;
  token_start?: number;
  token_end?: number;
  score: number;
  confidence: number;
  attribution_method: EvidenceSpan["attribution_method"];
  extractor_version: string;
}): EvidenceSpan {
  return {
    layer: args.layer,
    feature: args.feature,
    text: args.text,
    char_start: args.char_start,
    char_end: args.char_end,
    token_start: args.token_start,
    token_end: args.token_end,
    score: clamp(args.score),
    confidence: clamp(args.confidence),
    attribution_method: args.attribution_method,
    extractor_version: args.extractor_version
  };
}

export function evidenceExtractorVersion(
  layer: LayerName,
  manifest: RuntimeManifest
): string {
  return manifest.extractor_versions[layer];
}

export function buildEvidenceRef(evidence: EvidenceSpan): string {
  return `${evidence.layer}:${evidence.feature}@${evidence.char_start}-${evidence.char_end}`;
}

export function gatherEvidence(extraction: ExtractionBundle, limit = 8): EvidenceSpan[] {
  return [
    ...extraction.lexical.evidence,
    ...extraction.pragmatic.evidence,
    ...extraction.semantic.evidence,
    ...extraction.affective.evidence
  ]
    .sort((left, right) => left.char_start - right.char_start)
    .slice(0, limit);
}
