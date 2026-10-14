/**
 * Gold and research-credit sinks, shared by the UI (smithing panel, research bank via
 * PlayerManagementService) and the simulation, so the sim prices things exactly as the
 * game does. Tuned with the sim: see docs/SIMULATION.md (EARLY ECONOMY).
 */
export const ECONOMY_TUNING = {
  /** Gold per item level for the first reinforcement; level n costs (n + 1) times this. */
  reinforcePerItemLevel: 20,
  /** Research credits for the first level of any upgrade; doubles per level owned. */
  researchBase: 25
};

/**
 * Gold to raise an item from reinforcement `level` to `level + 1`. Linear in the
 * reinforcement level, so bulk buys stay meaningful. Item levels can be fractional:
 * round up so gold totals stay whole.
 */
export function reinforceCost(item: { level: number }, level: number, prestigeMultiplier = 1): number {
  const itemLevel = Math.max(1, item.level || 1);
  const n = Math.max(0, level || 0);
  return Math.ceil(itemLevel * ECONOMY_TUNING.reinforcePerItemLevel * (n + 1) * prestigeMultiplier);
}

/** Research credits for the next level of an upgrade that has `level` levels already. */
export function researchCost(level: number): number {
  return ECONOMY_TUNING.researchBase * Math.pow(2, Math.max(0, level || 0));
}
