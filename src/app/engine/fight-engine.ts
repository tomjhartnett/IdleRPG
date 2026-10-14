/**
 * FightEngine (PLAN.md D1): resolves one fight between the player and a monster by
 * game time. Pure TypeScript - no Angular, no timers, no clock. The live
 * CombatManagerService drives it from one interval; the simulation runs it headless.
 * There is one copy of the combat rules, and this is it.
 *
 * Randomness comes from Math.random (via rollAttack and Entity.takeDamage), which the
 * simulation seeds globally with withSeededRandom().
 *
 * Swing timing: an attack with attSpd S swings every S game seconds. The player's
 * interval is shortened by the relic speed reduction (clamped to 95%); the monster's
 * by the Brutal/Frenzied affixes. On a tie the player swings first.
 */

import { AttackProfile, rollAttack } from '../utils/combat-math';
import {
  AffixId,
  AffixContext,
  affixAttackSpeedMultiplier,
  affixDamageReduction,
  affixDodgeChance,
  affixIncomingDamageMultiplier,
  affixLifesteal,
  affixOutgoingDamageMultiplier,
  affixRegenPerSecond,
  affixRelicEffectMultiplier,
  affixRetaliation
} from '../models/monster-affix.model';

/** Anything that can take part in a fight. Player and Monster both satisfy this. */
export interface FightCombatant {
  currentHp: number;
  readonly maxHp: number;
  readonly critChance: number;
  /** Applies the target's own DR and dodge. Returns the damage actually taken. */
  takeDamage(dmg: number): number;
}

/**
 * A player-cast ability. Reserved for the classes-and-skills lane (D7); the engine
 * accepts the list and tracks mana and cooldowns but does not cast anything yet.
 */
export interface AbilitySpec {
  id: string;
  manaCost: number;
  cooldownSeconds: number;
}

export interface FightSetup {
  player: FightCombatant;
  monster: FightCombatant;
  playerAttacks: AttackProfile[];
  monsterAttacks: AttackProfile[];
  affixes?: AffixId[];
  /** Relic crit damage bonus, added to the base 2x crit. Scaled by Nullifying. */
  relicCritDmgBonus?: number;
  /** Relic attack-interval reduction, 0..0.95. Scaled by Nullifying. */
  relicSpeedReduction?: number;
  /** Hook for player-cast abilities (no-op for now). */
  abilities?: AbilitySpec[];
  /** Starting mana for abilities. */
  mana?: number;
}

export type FightSide = 'player' | 'monster';

export type FightEvent =
  | { type: 'attack'; time: number; source: FightSide; damage: number; crit: boolean; dodged: boolean }
  | { type: 'heal'; time: number; source: 'monster'; amount: number }
  | { type: 'regen'; time: number; amount: number }
  | { type: 'thorns'; time: number; damage: number };

export type FightOutcome = 'win' | 'loss';

/** Default ceiling on a single fight. A stalemate past this counts as a loss. */
export const MAX_FIGHT_SECONDS = 600;

interface Swing {
  side: FightSide;
  attack: AttackProfile;
  nextAt: number;
}

export class FightEngine {
  outcome: FightOutcome | null = null;
  /** Game seconds since the fight began. */
  elapsed = 0;
  /** True if the fight was ended by the time limit rather than a kill. */
  timedOut = false;
  mana: number;

  readonly affixes: AffixId[];
  readonly critDmgBonus: number;
  readonly playerIntervalScale: number;
  readonly abilities: AbilitySpec[];
  /** Game time each ability is next ready (reserved for D7). */
  readonly abilityReadyAt: Record<string, number> = {};

  private swings: Swing[];

  constructor(private setup: FightSetup) {
    this.affixes = setup.affixes ?? [];
    const relicScale = affixRelicEffectMultiplier(this.affixes);
    this.critDmgBonus = (setup.relicCritDmgBonus ?? 0) * relicScale;
    const speedReduction = Math.min(0.95, Math.max(0, (setup.relicSpeedReduction ?? 0) * relicScale));
    this.playerIntervalScale = Math.max(0.05, 1 - speedReduction);
    this.abilities = setup.abilities ?? [];
    this.mana = setup.mana ?? 0;
    this.abilities.forEach(a => this.abilityReadyAt[a.id] = 0);

    this.swings = [
      ...setup.playerAttacks.map(attack => ({
        side: 'player' as FightSide, attack, nextAt: this.playerInterval(attack)
      })),
      ...setup.monsterAttacks.map(attack => ({
        side: 'monster' as FightSide, attack, nextAt: this.monsterInterval(attack)
      }))
    ];

    if (setup.player.currentHp <= 0) this.outcome = 'loss';
    else if (setup.monster.currentHp <= 0) this.outcome = 'win';
  }

  get player(): FightCombatant { return this.setup.player; }
  get monster(): FightCombatant { return this.setup.monster; }

  /**
   * Advance by `dt` game seconds, or less if the fight ends first. `elapsed` stops
   * at the moment of the deciding blow, so callers can tell how much time was used.
   */
  step(dt: number): FightEvent[] {
    const events: FightEvent[] = [];
    if (this.outcome || !(dt > 0)) return events;

    const target = this.elapsed + dt;

    while (!this.outcome) {
      const next = this.nextSwing();
      if (!next || next.nextAt > target) break;
      this.applyRegen(next.nextAt, events);
      this.elapsed = next.nextAt;
      this.resolveSwing(next, events);
    }

    if (!this.outcome) {
      this.applyRegen(target, events);
      this.elapsed = target;
    }
    return events;
  }

  /** Run until someone dies or `maxGameSeconds` pass (a timeout is a loss). */
  runToEnd(maxGameSeconds: number = MAX_FIGHT_SECONDS): FightEvent[] {
    const events: FightEvent[] = [];
    while (!this.outcome && this.elapsed < maxGameSeconds) {
      const next = this.nextSwing();
      const until = next ? Math.min(next.nextAt, maxGameSeconds) : maxGameSeconds;
      const dt = Math.max(until - this.elapsed, 1e-9);
      events.push(...this.step(dt));
    }
    if (!this.outcome) {
      this.outcome = 'loss';
      this.timedOut = true;
    }
    return events;
  }

  /** Forfeit the fight now (used when the caller enforces its own limit). */
  forfeit(): void {
    if (!this.outcome) {
      this.outcome = 'loss';
      this.timedOut = true;
    }
  }

  // ------------------------------------------------------------ internals

  private playerInterval(attack: AttackProfile): number {
    return Math.max(0.01, attack.attSpd * this.playerIntervalScale);
  }

  private monsterInterval(attack: AttackProfile): number {
    return Math.max(0.01, attack.attSpd * affixAttackSpeedMultiplier(this.affixes, this.ctx(false, attack)));
  }

  private ctx(wasCrit: boolean, attack: AttackProfile): AffixContext {
    const p = this.setup.player;
    return {
      playerHpFraction: p.maxHp > 0 ? p.currentHp / p.maxHp : 0,
      elapsedSeconds: this.elapsed,
      wasCrit,
      playerAttackSpeed: attack.attSpd
    };
  }

  private nextSwing(): Swing | undefined {
    let best: Swing | undefined;
    for (const s of this.swings) {
      // Strict < keeps the earlier entry on a tie; player swings are listed first.
      if (!best || s.nextAt < best.nextAt) best = s;
    }
    return best;
  }

  private applyRegen(until: number, events: FightEvent[]): void {
    const seconds = until - this.elapsed;
    if (seconds <= 0) return;
    const m = this.setup.monster;
    const perSecond = affixRegenPerSecond(this.affixes, m.maxHp);
    if (perSecond <= 0 || m.currentHp <= 0 || m.currentHp >= m.maxHp) return;
    const before = m.currentHp;
    m.currentHp = Math.min(m.maxHp, m.currentHp + perSecond * seconds);
    events.push({ type: 'regen', time: until, amount: m.currentHp - before });
  }

  private resolveSwing(swing: Swing, events: FightEvent[]): void {
    const { player, monster } = this.setup;
    const attack = swing.attack;

    if (swing.side === 'player') {
      const { damage, wasCrit } = rollAttack(attack, player.critChance, this.critDmgBonus);
      const ctx = this.ctx(wasCrit, attack);

      let outgoing = damage * affixIncomingDamageMultiplier(this.affixes, ctx);
      outgoing *= 1 - affixDamageReduction(this.affixes);
      let dodged = false;
      if (Math.floor(Math.random() * 100) + 1 <= affixDodgeChance(this.affixes)) {
        outgoing = 0;
        dodged = true;
      }
      const dealt = monster.takeDamage(Math.max(0, Math.round(outgoing)));
      dodged = dodged || (outgoing > 0 && dealt === 0);
      events.push({ type: 'attack', time: this.elapsed, source: 'player', damage: dealt, crit: wasCrit, dodged });

      // A killing blow wins outright, even if Thorns would have killed the player.
      if (monster.currentHp <= 0) {
        this.outcome = 'win';
        return;
      }

      const thorns = Math.round(affixRetaliation(this.affixes, monster.maxHp, ctx));
      if (thorns > 0) {
        const taken = player.takeDamage(thorns);
        events.push({ type: 'thorns', time: this.elapsed, damage: taken });
        if (player.currentHp <= 0) {
          this.outcome = 'loss';
          return;
        }
      }
      swing.nextAt = this.elapsed + this.playerInterval(attack);
    } else {
      const { damage, wasCrit } = rollAttack(attack, monster.critChance, 0);
      const ctx = this.ctx(wasCrit, attack);
      const outgoing = damage * affixOutgoingDamageMultiplier(this.affixes, ctx);
      const dealt = player.takeDamage(Math.max(0, Math.round(outgoing)));
      events.push({ type: 'attack', time: this.elapsed, source: 'monster', damage: dealt, crit: wasCrit, dodged: outgoing > 0 && dealt === 0 });

      const healed = Math.round(affixLifesteal(this.affixes, dealt));
      if (healed > 0 && monster.currentHp > 0) {
        const before = monster.currentHp;
        monster.currentHp = Math.min(monster.maxHp, monster.currentHp + healed);
        events.push({ type: 'heal', time: this.elapsed, source: 'monster', amount: monster.currentHp - before });
      }

      if (player.currentHp <= 0) {
        this.outcome = 'loss';
        return;
      }
      swing.nextAt = this.elapsed + this.monsterInterval(attack);
    }
  }
}

/** The monster's swing, from its weapon, strength and difficulty damage scale. */
export function monsterAttackProfile(
  weapon: { minDamage: number; maxDamage: number; attackSpeed: number },
  monster: { percentDmgUp: number; damageScale?: number }
): AttackProfile {
  const scale = (1 + monster.percentDmgUp / 100) * (monster.damageScale ?? 1);
  const minDmg = Math.floor(weapon.minDamage * scale);
  return {
    minDmg,
    maxDmg: Math.max(minDmg, Math.ceil(weapon.maxDamage * scale)),
    attSpd: weapon.attackSpeed
  };
}

/** Average damage per game second of a set of attacks (no crits, no mitigation). */
export function attacksDps(attacks: AttackProfile[]): number {
  return attacks.reduce((sum, a) => sum + (a.attSpd > 0 ? (a.minDmg + a.maxDmg) / 2 / a.attSpd : 0), 0);
}
