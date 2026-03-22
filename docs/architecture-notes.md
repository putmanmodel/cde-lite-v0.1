# Architecture Notes

## Core Shape

The v0.1 runtime is a small deterministic local pipeline:

1. Validate a constraint-accessible turn packet.
2. Normalize text into a stable tokenized form.
3. Produce raw extracted features per layer.
4. Compute normalized deviation per layer and per available scope.
5. Form operational event state using persistence, hysteresis, turning-point checks, and guarded freeze logic.
6. Route through deterministic governance actions.
7. Emit rationale artifacts and a local runtime audit record.

The runtime separates extraction, deviation, governance, and rationale outputs on purpose. That separation keeps the implementation inspectable and easier to wrap later in a stricter harness.

## Locked Runtime Vocabulary

The runtime uses a centralized vocabulary:

- scopes: `global`, `per_agent`, `per_scene`, `per_task`
- actions: `MONITOR_ONLY`, `REVIEW`, `QUARANTINE`, `CONSTRAINED_RESPONSE`
- event classes: `ESCALATION_DOMINANT`, `INVERSION_DOMINANT`, `SCOPE_DISCREPANCY_DOMINANT`, `MIXED_DEVIATION`, `NO_EVENT`
- severity regimes: `LOW`, `ELEVATED`, `HIGH`, `CRITICAL`
- confidence regimes: `LOW`, `MEDIUM`, `HIGH`

Event classes stay operational and structural. They do not encode psychological claims or latent intent.

## Runtime Manifest

The local runtime manifest in [`src/config/defaults.ts`](../src/config/defaults.ts) is the single declared source for:

- manifest version
- extractor versions
- scope-weighted layer aggregation
- confidence thresholds
- severity thresholds
- event entry threshold
- hysteresis exit threshold
- persistence accumulation
- turning-point delta
- warm-up horizon
- freeze policy
- baseline update policy
- routing thresholds

This manifest is a runtime contract, not the full conformance harness.

## Evidence

Evidence spans are reproducible first-class outputs. Each span records:

- layer
- feature
- triggering text
- char range
- optional token range
- score
- confidence
- attribution method
- extractor version

If the input text and extractor version do not change, the evidence span should not change. There is no stochastic logic in the current runtime.

## Baselines And Guarded Update

v0.1 actively computes baselines for:

- `global`
- `per_agent`
- `per_scene`

`per_task` is reserved in the runtime vocabulary and manifest but is not yet exercised in the live selector. That keeps the vocabulary stable without pretending task-scope logic is fully implemented.

Guarded update means baseline updates are visible and suppressible. Warm-up and freeze are different:

- warm-up is bounded early monitoring while the baseline is shallow
- freeze is guarded suppression of baseline updates during elevated deviation

Freeze is explicit state, not an implicit side effect.

## Runtime Audit Seam

The local runtime audit record is deliberately smaller than the eventual canonical harness envelope. It is a practical seam that captures governed runtime output in a way that can be wrapped later:

- event identity
- ranked scope trigger view
- top-scope layer deviation
- severity and confidence regimes
- event class
- route action
- evidence refs
- baseline scope refs
- extractor versions
- warm-up state
- freeze state

That seam is intended to reduce future wrapping work without forcing canonical conformance into the day-one runtime.
