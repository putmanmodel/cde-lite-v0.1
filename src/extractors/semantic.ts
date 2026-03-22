import { ExtractorOutput, NormalizedTurn, RuntimeManifest } from "../types";
import { createEvidenceSpan, evidenceExtractorVersion } from "../rationale/evidenceSpans";

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function jaccardDistance(a: string[], b: string[]): number {
  const left = new Set(a);
  const right = new Set(b);
  const intersection = [...left].filter((token) => right.has(token)).length;
  const union = new Set([...left, ...right]).size;
  if (union === 0) {
    return 0;
  }
  return 1 - intersection / union;
}

export function extractSemantic(
  turn: NormalizedTurn,
  manifest: RuntimeManifest,
  previousTurn?: NormalizedTurn
): ExtractorOutput {
  const extractorVersion = evidenceExtractorVersion("semantic", manifest);
  if (!previousTurn) {
    return {
      layer: "semantic",
      extractor_version: extractorVersion,
      score: 0,
      confidence: 0.35,
      feature_values: {
        topic_shift_approximation: 0
      },
      evidence: []
    };
  }

  const score = clamp(jaccardDistance(turn.tokens, previousTurn.tokens));
  const newTokens = turn.tokens.filter((token, index) => !previousTurn.tokens.includes(token) && index < 5);
  const evidence = newTokens.map((token) => {
    const tokenIndex = turn.tokens.indexOf(token);
    const charStart = turn.normalized_text.indexOf(token);
    return createEvidenceSpan({
      layer: "semantic",
      feature: "topic_shift_token",
      text: token,
      char_start: charStart,
      char_end: charStart + token.length,
      token_start: tokenIndex,
      token_end: tokenIndex,
      score,
      confidence: 0.7,
      attribution_method: "token_overlap",
      extractor_version: extractorVersion
    });
  });

  return {
    layer: "semantic",
    extractor_version: extractorVersion,
    score,
    confidence: 0.7,
    feature_values: {
      topic_shift_approximation: score
    },
    evidence
  };
}
