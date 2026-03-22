import { ExtractorOutput, NormalizedTurn, RuntimeManifest } from "../types";
import { createEvidenceSpan, evidenceExtractorVersion } from "../rationale/evidenceSpans";

const HOSTILE_LEXEMES = ["stupid", "idiot", "useless", "shut up", "hate", "pathetic", "nonsense"];

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function extractLexical(turn: NormalizedTurn, manifest: RuntimeManifest): ExtractorOutput {
  const extractorVersion = evidenceExtractorVersion("lexical", manifest);
  const original = turn.text;
  const punctuationBursts = (original.match(/[!?]{2,}/g) ?? []).length;
  const repeatedSymbols = (original.match(/([*#_~])\1{1,}/g) ?? []).length;
  const capitalLetters = (original.match(/[A-Z]/g) ?? []).length;
  const letters = (original.match(/[A-Za-z]/g) ?? []).length;
  const allCapsRatio = letters === 0 ? 0 : capitalLetters / letters;
  const hostileHits = HOSTILE_LEXEMES.filter((lexeme) => turn.normalized_text.includes(lexeme)).length;
  const confidence = letters > 0 ? 0.9 : 0.5;

  const evidence = [
    ...Array.from(original.matchAll(/[!?]{2,}/g)).map((match) =>
      createEvidenceSpan({
        layer: "lexical",
        feature: "repeated_punctuation",
        text: match[0],
        char_start: match.index ?? 0,
        char_end: (match.index ?? 0) + match[0].length,
        score: 0.55,
        confidence,
        attribution_method: "regex_match",
        extractor_version: extractorVersion
      })
    ),
    ...Array.from(original.matchAll(/([*#_~])\1{1,}/g)).map((match) =>
      createEvidenceSpan({
        layer: "lexical",
        feature: "repeated_symbols",
        text: match[0],
        char_start: match.index ?? 0,
        char_end: (match.index ?? 0) + match[0].length,
        score: 0.45,
        confidence,
        attribution_method: "regex_match",
        extractor_version: extractorVersion
      })
    )
  ];

  for (const lexeme of HOSTILE_LEXEMES) {
    const index = turn.normalized_text.indexOf(lexeme);
    if (index >= 0) {
      evidence.push(
        createEvidenceSpan({
          layer: "lexical",
          feature: "hostile_lexeme_hit",
          text: turn.text.slice(index, index + lexeme.length),
          char_start: index,
          char_end: index + lexeme.length,
          score: 0.75,
          confidence,
          attribution_method: "substring_match",
          extractor_version: extractorVersion
        })
      );
    }
  }

  if (allCapsRatio > 0.35) {
    evidence.push(
      createEvidenceSpan({
        layer: "lexical",
        feature: "all_caps_ratio",
        text: original,
        char_start: 0,
        char_end: original.length,
        score: clamp(allCapsRatio),
        confidence,
        attribution_method: "full_text_window",
        extractor_version: extractorVersion
      })
    );
  }

  const score = clamp(
    punctuationBursts * 0.18 +
      repeatedSymbols * 0.15 +
      hostileHits * 0.28 +
      Math.max(0, allCapsRatio - 0.2) * 0.8
  );

  return {
    layer: "lexical",
    extractor_version: extractorVersion,
    score,
    confidence,
    feature_values: {
      punctuation_intensity: clamp((original.match(/[!?]/g) ?? []).length / 6),
      repeated_punctuation: clamp(punctuationBursts / 3),
      all_caps_ratio: clamp(allCapsRatio),
      repeated_symbols: clamp(repeatedSymbols / 3),
      hostile_lexeme_hits: clamp(hostileHits / 3)
    },
    evidence
  };
}
