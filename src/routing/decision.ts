import { applyPolicy } from "./policy";
import { DecisionContext, RoutingDecision } from "../types";

export function routeDecision(context: DecisionContext): RoutingDecision {
  return applyPolicy(context);
}
