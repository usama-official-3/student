/** Half-up rounding to `decimals` places (away from zero on .5 ties for positives). */
export function roundHalfUp(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** decimals;
  return Math.sign(value) * Math.round(Math.abs(value) * factor + Number.EPSILON) / factor;
}

export function roundGpa(value: number, decimals: number, mode: 'half_up' | 'bankers' = 'half_up'): number {
  if (mode === 'half_up') return roundHalfUp(value, decimals);
  // Banker's: round half to even
  const factor = 10 ** decimals;
  const scaled = value * factor;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  if (diff > 0.5) return (floor + 1) / factor;
  if (diff < 0.5) return floor / factor;
  return (floor % 2 === 0 ? floor : floor + 1) / factor;
}
