export function isWarmup(totalTurns: number, threshold: number): boolean {
  return totalTurns < threshold;
}
