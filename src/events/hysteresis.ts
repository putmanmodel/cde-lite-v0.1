import { RuntimeManifest } from "../types";

export function shouldRemainActive(severity: number, manifest: RuntimeManifest): boolean {
  return severity >= manifest.hysteresis_exit_threshold;
}
