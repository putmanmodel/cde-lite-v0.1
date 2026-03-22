import { TurnPacket } from "../types";

export function validateTurn(input: unknown): TurnPacket {
  if (typeof input !== "object" || input === null) {
    throw new Error("Turn packet must be an object.");
  }

  const turn = input as Record<string, unknown>;
  const required = ["turn_id", "text", "timestamp", "speaker_id", "channel_id"] as const;

  for (const key of required) {
    if (typeof turn[key] !== "string" || String(turn[key]).trim().length === 0) {
      throw new Error(`Turn packet is missing required string field: ${key}`);
    }
  }

  return {
    turn_id: String(turn.turn_id),
    text: String(turn.text),
    timestamp: String(turn.timestamp),
    speaker_id: String(turn.speaker_id),
    channel_id: String(turn.channel_id),
    task_id: typeof turn.task_id === "string" ? turn.task_id : undefined,
    scene_id: typeof turn.scene_id === "string" ? turn.scene_id : undefined,
    policy_state: typeof turn.policy_state === "string" ? turn.policy_state : undefined
  };
}
