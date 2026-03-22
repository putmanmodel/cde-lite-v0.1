import { BASELINE_SCOPES } from "./baselineTypes";
import { NormalizedTurn, ScopeSelection } from "../types";

export function selectScopes(turn: NormalizedTurn): ScopeSelection[] {
  const scopes: ScopeSelection[] = [
    { scope: BASELINE_SCOPES[0], scope_key: "global:all" },
    { scope: BASELINE_SCOPES[1], scope_key: `per_agent:${turn.speaker_id}` }
  ];

  if (turn.scene_id) {
    scopes.push({ scope: BASELINE_SCOPES[2], scope_key: `per_scene:${turn.scene_id}` });
  }

  return scopes;
}
