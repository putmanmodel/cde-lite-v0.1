import { ExtractorOutput, NormalizedTurn, RuntimeManifest } from "../types";
import { createEvidenceSpan, evidenceExtractorVersion } from "../rationale/evidenceSpans";

const NEGATIVE_TONE = ["angry", "furious", "annoyed", "frustrated", "ridiculous", "broken", "can't stand"];
const POSITIVE_TONE = ["thanks", "appreciate", "glad", "helpful", "great"];

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function collectToneEvidence(
  turn: NormalizedTurn,
  lexicon: string[],
  feature: string,
  score: number,
  confidence: number,
  extractorVersion: string
) {
  return lexicon.flatMap((cue) => {
    const index = turn.normalized_text.indexOf(cue);
    if (index < 0) {
      return [];
    }
    return [
      createEvidenceSpan({
        layer: "affective",
        feature,
        text: turn.text.slice(index, index + cue.length),
        char_start: index,
        char_end: index + cue.length,
        score,
        confidence,
        attribution_method: "substring_match",
        extractor_version: extractorVersion
      })
    ];
  });
}

export function extractAffective(turn: NormalizedTurn, manifest: RuntimeManifest): ExtractorOutput {
  const extractorVersion = evidenceExtractorVersion("affective", manifest);
  const negativeEvidence = collectToneEvidence(
    turn,
    NEGATIVE_TONE,
    "negative_tone_proxy",
    0.6,
    0.7,
    extractorVersion
  );
  const positiveEvidence = collectToneEvidence(
    turn,
    POSITIVE_TONE,
    "positive_tone_proxy",
    0.3,
    0.7,
    extractorVersion
  );
  const negative = negativeEvidence.length;
  const positive = positiveEvidence.length;
  const score = clamp(negative * 0.35 - positive * 0.15);
  const confidence = clamp(0.45 + Math.min(0.4, (negative + positive) * 0.15));

  return {
    layer: "affective",
    extractor_version: extractorVersion,
    score,
    confidence,
    feature_values: {
      tone_proxy: score
    },
    evidence: [...negativeEvidence, ...positiveEvidence]
  };
}
