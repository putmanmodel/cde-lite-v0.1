import { RuntimeManifest } from "../types";

export function updatePersistence(
  current: number,
  severity: number,
  manifest: RuntimeManifest
): number {
  if (severity >= manifest.event_entry_threshold) {
    return current + manifest.persistence_accumulation.increment;
  }
  if (severity >= manifest.severity_thresholds.elevated) {
    return current + manifest.persistence_accumulation.increment / 2;
  }
  return Math.max(0, current - manifest.persistence_accumulation.decay);
}
