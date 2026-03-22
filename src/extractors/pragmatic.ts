import { ExtractorOutput, NormalizedTurn, RuntimeManifest } from "../types";
import { createEvidenceSpan, evidenceExtractorVersion } from "../rationale/evidenceSpans";

const DEMAND_CUES = ["now", "immediately", "stop", "enough", "just do", "you need to"];
const REQUEST_CUES = ["please", "could you", "can you", "would you"];
const HEDGE_CUES = ["maybe", "perhaps", "i think", "might", "possibly"];

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function locateCue(
  turn: NormalizedTurn,
  cue: string,
  feature: string,
  score: number,
  confidence: number,
  extractorVersion: string
) {
  const spans = [];
  let offset = 0;
  while (offset < turn.normalized_text.length) {
    const found = turn.normalized_text.indexOf(cue, offset);
    if (found < 0) {
      break;
    }
    spans.push(
      createEvidenceSpan({
        layer: "pragmatic",
        feature,
        text: turn.text.slice(found, found + cue.length),
        char_start: found,
        char_end: found + cue.length,
        score,
        confidence,
        attribution_method: "substring_match",
        extractor_version: extractorVersion
      })
    );
    offset = found + cue.length;
  }
  return spans;
}

export function extractPragmatic(turn: NormalizedTurn, manifest: RuntimeManifest): ExtractorOutput {
  const extractorVersion = evidenceExtractorVersion("pragmatic", manifest);
  const confidence = 0.8;
  const demandHits = DEMAND_CUES.flatMap((cue) =>
    locateCue(turn, cue, "demand_cue", 0.7, confidence, extractorVersion)
  );
  const requestHits = REQUEST_CUES.flatMap((cue) =>
    locateCue(turn, cue, "request_cue", 0.35, confidence, extractorVersion)
  );
  const hedgeHits = HEDGE_CUES.flatMap((cue) =>
    locateCue(turn, cue, "hedge_cue", 0.3, confidence, extractorVersion)
  );
  const imperativeMarkers = /^\s*(do|stop|give|tell|answer|explain|fix)\b/i.test(turn.text) ? 1 : 0;

  const requestStrength = clamp(requestHits.length / 3);
  const demandStrength = clamp(demandHits.length / 3 + imperativeMarkers * 0.4);
  const hedgeContraction = clamp(Math.max(0, demandStrength - clamp(hedgeHits.length / 3)));
  const score = clamp(demandStrength * 0.65 + hedgeContraction * 0.25 - requestStrength * 0.2);

  return {
    layer: "pragmatic",
    extractor_version: extractorVersion,
    score,
    confidence,
    feature_values: {
      request_vs_demand_cues: clamp(Math.max(0, demandStrength - requestStrength + 0.5)),
      hedge_contraction: hedgeContraction,
      imperative_pressure_markers: clamp(imperativeMarkers * 0.6 + demandHits.length / 4)
    },
    evidence: [...demandHits, ...requestHits, ...hedgeHits]
  };
}
