import { NormalizedTurn, TurnPacket } from "../types";

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? []).filter(Boolean);
}

export function normalizeTurn(turn: TurnPacket): NormalizedTurn {
  return {
    ...turn,
    normalized_text: turn.text.trim().replace(/\s+/g, " ").toLowerCase(),
    tokens: tokenize(turn.text)
  };
}
