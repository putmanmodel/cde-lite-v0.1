import { RuntimeManifest } from "../types";

export function detectTurningPoint(
  lastSeverity: number,
  nextSeverity: number,
  manifest: RuntimeManifest
): boolean {
  return nextSeverity - lastSeverity >= manifest.turning_point.delta;
}
