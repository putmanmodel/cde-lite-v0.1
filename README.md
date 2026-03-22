# CDE Lite v0.1

CDE Lite v0.1 is a narrow, local CLI prototype for one narrow slice of conversational drift handling.

It accepts text-only turn packets, extracts deterministic layer signals, compares them against scoped text baselines, forms gated deviation events, emits rationale artifacts with reproducible evidence spans, and routes outcomes conservatively.

This is not a chatbot, not a full safety layer, and not the full Constraint Deviation Engine stack. It is an inspectable runtime slice for testing persistence, warm-up, freeze behavior, scope-sensitive arbitration, and conservative routing over text fixtures.

## What It Does Right Now

- accepts interaction-accessible text turn packets
- extracts deterministic lexical, pragmatic, semantic, and affective signals
- compares current turns against scoped baselines
- tracks persistence, turning points, warm-up, and freeze state
- emits rationale artifacts with evidence spans
- routes outcomes conservatively into `MONITOR_ONLY`, `REVIEW`, `QUARANTINE`, or `CONSTRAINED_RESPONSE`

## What It Does Not Do

- no memory promotion or field dynamics
- no remote APIs or embeddings
- no hidden-state assumptions
- no web UI
- no enterprise orchestration
- no full conformance/proof harness yet

Canonical JSONL conformance and the broader evidence-token vocabulary remain later harness/interface targets, not the entire day-one runtime core.

## Two-Minute Run


This is a CLI prototype. The fastest way to understand it is to replay the fixtures.

Install dependencies:

```bash
npm install
```

Replay all fixtures:

```bash
npm run demo
```

Or build once and run a single fixture:

```bash
npm run build
node dist/index.js neutral_to_pressure_to_hostile
node dist/index.js sarcasm_negation_inversion
node dist/index.js same_utterance_different_scope
node dist/index.js instability_freeze
```

Show CLI help:

```bash
node dist/index.js --help
```

## What The Fixtures Demonstrate

### `neutral_to_pressure_to_hostile`
A gradual escalation ramp.

This fixture is meant to show that repeated elevated deviation can accumulate through persistence before the runtime treats it as an active event. The point is conservative activation, not instant escalation.

### `sarcasm_negation_inversion`
An inversion-style case.

This fixture is meant to show that semantic and affective movement can register without forcing bogus escalation. Conservative monitor-only behavior is often the correct result here.

### `same_utterance_different_scope`
A scope-arbitration case.

This fixture is meant to show that the same utterance can rank differently across scopes depending on local maturity and context, especially when a new scene context appears.

### `instability_freeze`
A guarded-update case.

This fixture is meant to show freeze onset, retained freeze state, suppressed baseline updates under instability, and clean return to normal updates once severity subsides.

## Runtime Vocabulary

Internal scope names:

- `global`
- `per_agent`
- `per_scene`
- `per_task`

Deterministic route actions:

- `MONITOR_ONLY`
- `REVIEW`
- `QUARANTINE`
- `CONSTRAINED_RESPONSE`

Operational event classes:

- `ESCALATION_DOMINANT`
- `INVERSION_DOMINANT`
- `SCOPE_DISCREPANCY_DOMINANT`
- `MIXED_DEVIATION`
- `NO_EVENT`

Named regimes:

- severity: `LOW`, `ELEVATED`, `HIGH`, `CRITICAL`
- confidence: `LOW`, `MEDIUM`, `HIGH`

## Runtime Pipeline

The runtime is intentionally separated into four output levels:

1. Raw extracted features by layer.
2. Normalized deviation by layer and scope.
3. Governance outputs: event state, event class, guarded update state, routing decision.
4. Rationale and audit outputs: evidence spans, rationale notes, and a local runtime audit record.

Routing reads the deviation and event layers. It does not jump directly from ad hoc extractor internals to a governance action.

## Manifest

All thresholds and weights live in [`src/config/defaults.ts`](src/config/defaults.ts) as a single local runtime manifest. It declares:

- `manifest_version`
- extractor versions by layer
- layer weights by scope
- confidence thresholds
- severity thresholds
- event entry threshold
- hysteresis exit threshold
- persistence accumulation settings
- turning-point settings
- warm-up horizon
- freeze policy
- baseline update policy
- action routing thresholds

The CLI prints the active manifest version at startup.

## Evidence Spans

Evidence spans are first-class runtime outputs. Each item records:

- the triggering text fragment
- layer
- score
- confidence
- attribution method
- extractor version
- stable char range
- optional token range when readily available

Identical input plus identical extractor version yields identical evidence spans.

## Warm-Up And Freeze

- warm-up: bounded initial monitoring while scoped baselines are still shallow
- freeze: guarded suppression of baseline updates under elevated instability

These are distinct runtime states. Freeze is explicit and inspectable through:

- `warmup_active`
- `baseline_frozen`
- `freeze_reason`
- `freeze_started_at_turn_id`
- `freeze_count`

## Runtime Audit Record

v0.1 emits a small local runtime audit record for each turn. It is not the final canonical harness envelope. It is a small local audit surface that can be wrapped later without changing the internal pipeline shape.

The record includes:

- `event_id`
- `turn_id`
- `timestamp`
- ranked triggered scopes
- top-scope layer deviation
- aggregate severity and regime
- aggregate confidence and regime
- event class
- route action
- evidence refs
- baseline scope refs
- extractor versions
- `warmup_active`
- `baseline_frozen`

## Project Layout

```text
src/
  config/           local runtime manifest
  ingest/           input validation and normalization
  extractors/       deterministic feature extraction
  baselines/        scoped baselines and guarded updates
  deviation/        normalized deviation and named regimes
  events/           persistence, hysteresis, event class, freeze state
  routing/          deterministic governance decisions
  rationale/        reproducible evidence spans and rationale artifacts
  runtimeRecord.ts  local audit seam
  fixtures/         MVP falsification set
```

## License

Licensed under **CC-BY-NC-4.0**.

See the repository license file for the full terms.

## Contact

Stephen A. Putman  
Email: `putmanmodel@pm.me`  
GitHub: `putmanmodel`

See [architecture-notes.md](docs/architecture-notes.md) and [v0.1-scope.md](docs/v0.1-scope.md) for the tighter runtime contract and scope boundaries.