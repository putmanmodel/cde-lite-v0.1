import { gatherEvidence } from "./evidenceSpans";
import { ExtractionBundle, RationaleArtifact, RouteAction, ScopeDeviationSummary } from "../types";

export function buildRationaleArtifact(args: {
  turnId: string;
  generatedAt: string;
  routedAction: RouteAction;
  rankedScopes: ScopeDeviationSummary[];
  extraction: ExtractionBundle;
  notes: string[];
  version: string;
}): RationaleArtifact {
  const topScope = args.rankedScopes[0];

  return {
    artifact_version: args.version,
    generated_at: args.generatedAt,
    turn_id: args.turnId,
    routed_action: args.routedAction,
    top_scope: topScope
      ? {
          scope: topScope.scope,
          scope_key: topScope.scope_key
        }
      : {
          scope: "global",
          scope_key: "fallback:no-ranked-scope"
        },
    scope_rankings: args.rankedScopes.map((scope) => ({
      scope: scope.scope,
      scope_key: scope.scope_key,
      aggregate_severity: scope.aggregate_severity,
      aggregate_confidence: scope.aggregate_confidence
    })),
    evidence: gatherEvidence(args.extraction),
    notes: topScope
      ? args.notes
      : ["No ranked scope was available; using explicit fallback top_scope.", ...args.notes]
  };
}