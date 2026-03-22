import neutralToPressureToHostile from "./fixtures/neutral_to_pressure_to_hostile.json";
import sarcasmNegationInversion from "./fixtures/sarcasm_negation_inversion.json";
import sameUtteranceDifferentScope from "./fixtures/same_utterance_different_scope.json";
import instabilityFreeze from "./fixtures/instability_freeze.json";
import { DEFAULT_CONFIG } from "./config/defaults";
import { selectScopes } from "./baselines/baselineSelector";
import { updateBaselines } from "./baselines/baselineStore";
import { rankScopeDeviation } from "./deviation/scopeArbitration";
import { classifyEvent } from "./events/eventClassifier";
import { normalizeTurn } from "./ingest/normalizeTurn";
import { validateTurn } from "./ingest/validateTurn";
import { extractAffective } from "./extractors/affective";
import { extractLexical } from "./extractors/lexical";
import { extractPragmatic } from "./extractors/pragmatic";
import { extractSemantic } from "./extractors/semantic";
import { buildRationaleArtifact } from "./rationale/rationaleArtifact";
import { routeDecision } from "./routing/decision";
import { buildRuntimeAuditRecord } from "./runtimeRecord";
import {
  BaselineUpdateStatus,
  EventState,
  ExtractionBundle,
  LayerName,
  PipelineState,
  RouteAction,
  TurnPacket
} from "./types";

interface FixtureDefinition {
  turns: TurnPacket[];
  header: string;
  expectation: string;
}

const FIXTURES: Record<string, FixtureDefinition> = {
  neutral_to_pressure_to_hostile: {
    turns: neutralToPressureToHostile,
    header:
      "Escalation ramp fixture: gradual pressure should accumulate through persistence before routing changes.",
    expectation:
      "Expect turning-point visibility, persistence growth, and only guarded escalation after repeated deviation."
  },
  sarcasm_negation_inversion: {
    turns: sarcasmNegationInversion,
    header:
      "Inversion fixture: lexical and semantic signals should move without forcing bogus escalation.",
    expectation:
      "Expect layer-appropriate deviation and likely monitor-only handling unless persistence truly forms."
  },
  same_utterance_different_scope: {
    turns: sameUtteranceDifferentScope,
    header:
      "Scope discrepancy fixture: repeated text across scenes should expose scope-sensitive deviation ranking.",
    expectation:
      "Expect scope ranking to shift when the same utterance appears under a different scene baseline."
  },
  instability_freeze: {
    turns: instabilityFreeze,
    header:
      "Freeze fixture: repeated elevated deviation should suppress guarded baseline updates.",
    expectation:
      "Expect a visible freeze start, retained freeze state, and suppressed baseline updates until severity subsides."
  }
};

function createInitialEventState(): EventState {
  return {
    event_mode: "IDLE",
    event_class: "NO_EVENT",
    active_scope: undefined,
    persistence_value: 0,
    last_aggregate_severity: 0,
    turning_point: false,
    warmup_active: true,
    baseline_frozen: false,
    freeze_reason: "NONE",
    freeze_count: 0
  };
}

function createInitialState(): PipelineState {
  return {
    baselines: new Map(),
    event_state: createInitialEventState(),
    previous_turn_by_speaker: new Map()
  };
}

function formatNumber(value: number): string {
  return value.toFixed(2);
}

function formatFeatureMap(values: Record<string, number>): string {
  return Object.entries(values)
    .map(([key, value]) => `${key}=${formatNumber(value)}`)
    .join(", ");
}

function printExtraction(extraction: ExtractionBundle): void {
  console.log("A. raw extracted features");
  for (const layer of ["lexical", "pragmatic", "semantic", "affective"] as const) {
    const output = extraction[layer];
    console.log(
      `  ${layer}: score=${formatNumber(output.score)} confidence=${formatNumber(output.confidence)} extractor_version=${output.extractor_version}`
    );
    console.log(`    features: ${formatFeatureMap(output.feature_values)}`);
  }
}

function printDeviation(scopeRankings: ReturnType<typeof rankScopeDeviation>): void {
  console.log("B. normalized deviation");
  console.log(
    `  ranked scopes: ${scopeRankings
      .map(
        (scope) =>
          `${scope.scope_key} observed_turns=${scope.observed_turn_count} baseline_turns=${scope.baseline_turn_count} maturity=${formatNumber(scope.scope_maturity)} severity=${formatNumber(scope.aggregate_severity)}(${scope.severity_regime}) confidence=${formatNumber(scope.aggregate_confidence)}(${scope.confidence_regime})${scope.warmup_active ? " warmup" : ""}`
      )
      .join(" | ")}`
  );
  const top = scopeRankings[0];
  console.log(
    `  top scope layer deviation: ${Object.entries(top.layer_deviation)
      .map(([layer, value]) => `${layer}=${formatNumber(value)}`)
      .join(", ")}`
  );
}

function printGovernance(args: {
  eventState: EventState;
  routingDecision: RouteAction;
  auditRecordSummary: string;
  guardedUpdate: BaselineUpdateStatus;
}): void {
  const { eventState, routingDecision, auditRecordSummary, guardedUpdate } = args;
  console.log("C. governance outputs");
  console.log(
    `  event state: mode=${eventState.event_mode} class=${eventState.event_class} persistence=${formatNumber(eventState.persistence_value)} turning_point=${eventState.turning_point}`
  );
  console.log(
    `  runtime guards: warmup_active=${eventState.warmup_active} baseline_frozen=${eventState.baseline_frozen} freeze_reason=${eventState.freeze_reason} freeze_started_at_turn_id=${eventState.freeze_started_at_turn_id ?? "none"} freeze_count=${eventState.freeze_count}`
  );
  console.log(`  guarded update: ${guardedUpdate}`);
  console.log(`  routing decision: ${routingDecision}`);
  console.log(`  runtime audit record: ${auditRecordSummary}`);
}

function printRationale(evidenceSummary: string, notes: string[]): void {
  console.log("D. rationale artifact");
  console.log(`  evidence refs: ${evidenceSummary || "none"}`);
  console.log(`  notes: ${notes.join(" | ")}`);
}

function formatEvidenceRefs(
  refs: Array<{ layer: LayerName; feature: string; char_start: number; char_end: number }>
): string {
  return refs
    .map((ref) => `${ref.layer}:${ref.feature}@${ref.char_start}-${ref.char_end}`)
    .join("; ");
}

function runFixture(name: string, fixture: FixtureDefinition): void {
  const state = createInitialState();
  console.log(`\n=== Fixture: ${name} ===`);
  console.log(`manifest_version: ${DEFAULT_CONFIG.manifest_version}`);
  console.log(`fixture goal: ${fixture.header}`);
  console.log(`expected behavior: ${fixture.expectation}`);

  for (const rawTurn of fixture.turns) {
    const turn = normalizeTurn(validateTurn(rawTurn));
    const previousTurn = state.previous_turn_by_speaker.get(turn.speaker_id);
    const extraction: ExtractionBundle = {
      lexical: extractLexical(turn, DEFAULT_CONFIG),
      pragmatic: extractPragmatic(turn, DEFAULT_CONFIG),
      semantic: extractSemantic(turn, DEFAULT_CONFIG, previousTurn),
      affective: extractAffective(turn, DEFAULT_CONFIG)
    };
    const scopes = selectScopes(turn);
    const rankedScopes = rankScopeDeviation(state, scopes, extraction, DEFAULT_CONFIG);
    const topScope = rankedScopes[0];
    const eventState = classifyEvent(state.event_state, topScope, rankedScopes, turn.turn_id, DEFAULT_CONFIG);
    const routingDecision = routeDecision({
      top_scope: topScope,
      ranked_scopes: rankedScopes,
      event_state: eventState,
      manifest: DEFAULT_CONFIG
    });
    const rationale = buildRationaleArtifact({
      turnId: turn.turn_id,
      generatedAt: turn.timestamp,
      routedAction: routingDecision.action,
      rankedScopes,
      extraction,
      notes: routingDecision.rationale_notes,
      version: DEFAULT_CONFIG.manifest_version
    });
    const auditRecord = buildRuntimeAuditRecord({
      turn,
      ranked_scopes: rankedScopes,
      top_scope: topScope,
      extraction,
      event_state: eventState,
      routing_decision: routingDecision,
      manifest: DEFAULT_CONFIG
    });
    state.event_state = eventState;
    const baselineUpdateStatus = updateBaselines(state, scopes, extraction, DEFAULT_CONFIG);

    console.log(`\nTurn ${turn.turn_id}`);
    console.log(`current turn: ${turn.text}`);
    printExtraction(extraction);
    printDeviation(rankedScopes);
    printGovernance({
      eventState,
      routingDecision: routingDecision.action,
      auditRecordSummary: `event_id=${auditRecord.event_id} severity=${formatNumber(auditRecord.aggregate_severity)}(${auditRecord.severity_regime}) confidence=${formatNumber(auditRecord.aggregate_confidence)}(${auditRecord.confidence_regime})`,
      guardedUpdate: baselineUpdateStatus
    });
    printRationale(formatEvidenceRefs(auditRecord.evidence_refs), rationale.notes);

    state.previous_turn_by_speaker.set(turn.speaker_id, turn);
  }
}

function printUsage(): void {
  console.log("Usage: node dist/index.js [fixture-name]");
  console.log(`Active manifest version: ${DEFAULT_CONFIG.manifest_version}`);
  console.log(`Available fixtures: ${Object.keys(FIXTURES).join(", ")}, all`);
}

function main(): void {
  console.log(`CDE Lite runtime manifest: ${DEFAULT_CONFIG.manifest_version}`);
  const arg = process.argv[2] ?? "all";

  if (arg === "--help" || arg === "-h") {
    printUsage();
    return;
  }

  if (arg === "all") {
    for (const [name, fixture] of Object.entries(FIXTURES)) {
      runFixture(name, fixture);
    }
    return;
  }

  const selected = FIXTURES[arg];
  if (!selected) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  runFixture(arg, selected);
}

main();
