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
 * interval is shortened by the relic speed reduction (clamped to 95%) and haste; the
 * monster's by the Brutal/Frenzied affixes and lengthened by slows. On a tie the
 * player swings first.
 *
 * Abilities (D7): when the setup carries abilities with effects, the engine checks
 * once per CAST_INTERVAL game seconds (a global cooldown; the first check is at CAST_INTERVAL) and casts
 * at most one, chosen by a priority AI. Mana regenerates continuously. At equal
 * times the order is: status expiry, DoT tick, cast, swings.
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
import { random } from '../utils/rng';

/** Anything that can take part in a fight. Player and Monster both satisfy this. */
export interface FightCombatant {
  currentHp: number;
  readonly maxHp: number;
  readonly critChance: number;
  /** Applies the target's own DR and dodge. Returns the damage actually taken. */
  takeDamage(dmg: number): number;
}

/** What an ability does when cast (D7). Amounts are absolute, computed by engine/abilities.ts. */
export type AbilityEffect =
  | { kind: 'damage'; amount: number; guaranteedCrit?: boolean }
  | { kind: 'dot'; perTick: number; ticks: number; interval: number }
  | { kind: 'shield'; amount: number; duration: number }
  | { kind: 'dodge'; chance: number; duration: number }
  | { kind: 'haste'; pct: number; duration: number }
  | { kind: 'slow'; pct: number; duration: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'mana'; amount: number };

export type StatusKind = 'shield' | 'dodge' | 'haste' | 'slow' | 'poison';

/**
 * A player-cast ability, auto-cast by the engine's priority AI. Specs without
 * effects are tracked (mana, cooldown) but never cast.
 */
export interface AbilitySpec {
  id: string;
  manaCost: number;
  cooldownSeconds: number;
  name?: string;
  role?: 'damage' | 'heal' | 'defense' | 'buff' | 'mana' | 'passive';
  /** Passive triggers cost no mana and fire on their own (Second Wind). */
  passive?: boolean;
  /** For passive triggers: fire when the HP share drops below this. */
  hpThreshold?: number;
  effects?: AbilityEffect[];
}

/** The ability AI acts at most once per this many game seconds (global cooldown). */
export const CAST_INTERVAL = 1.5;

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
  /** Player abilities, auto-cast by the engine (D7). */
  abilities?: AbilitySpec[];
  /** Starting mana for abilities. */
  mana?: number;
  /** Mana ceiling for regen (defaults to the starting mana). */
  maxMana?: number;
  manaRegenPerSecond?: number;
  /** Extra crit damage (Keen Eye), added unscaled to the relic bonus. */
  classCritDmgBonus?: number;
  /** HP share under which the AI heals or defends (default 0.4). */
  lowHpThreshold?: number;
}

export type FightSide = 'player' | 'monster';

export type FightEvent =
  | { type: 'attack'; time: number; source: FightSide; damage: number; crit: boolean; dodged: boolean; killed?: boolean }
  | { type: 'heal'; time: number; source: 'monster'; amount: number }
  | { type: 'regen'; time: number; amount: number }
  | { type: 'thorns'; time: number; damage: number }
  /** A player ability resolved: a cast, or a damage-over-time tick (tick: true). */
  | { type: 'ability'; time: number; id: string; name: string; damage: number; heal: number; mana: number; crit: boolean; tick?: boolean }
  /** A status started or ended. On the player: shield, dodge, haste. On the monster: slow, poison. */
  | { type: 'status'; time: number; id: string; status: StatusKind; target: FightSide; state: 'applied' | 'expired'; value?: number };

export type FightOutcome = 'win' | 'loss';

/** Default ceiling on a single fight. A stalemate past this counts as a loss. */
export const MAX_FIGHT_SECONDS = 600;

interface Swing {
  side: FightSide;
  attack: AttackProfile;
  nextAt: number;
}

interface ActiveStatus { id: string; until: number; value: number; }
interface Dot { id: string; name: string; perTick: number; remaining: number; interval: number; nextAt: number; }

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
  /** Game time each ability is next ready. */
  readonly abilityReadyAt: Record<string, number> = {};
  readonly maxMana: number;
  readonly manaRegen: number;
  /** Active statuses (player shield/dodge/haste, monster slow). Poison is tracked as a DoT. */
  readonly statuses: Partial<Record<StatusKind, ActiveStatus>> = {};
  /** Casts per ability id this fight. */
  readonly casts: Record<string, number> = {};

  private swings: Swing[];
  private nextCastAt: number;
  private dot: Dot | null = null;
  private readonly lowHp: number;

  constructor(private setup: FightSetup) {
    this.affixes = setup.affixes ?? [];
    const relicScale = affixRelicEffectMultiplier(this.affixes);
    this.critDmgBonus = (setup.relicCritDmgBonus ?? 0) * relicScale + (setup.classCritDmgBonus ?? 0);
    const speedReduction = Math.min(0.95, Math.max(0, (setup.relicSpeedReduction ?? 0) * relicScale));
    this.playerIntervalScale = Math.max(0.05, 1 - speedReduction);
    this.abilities = setup.abilities ?? [];
    this.mana = Math.max(0, setup.mana ?? 0);
    this.maxMana = Math.max(this.mana, setup.maxMana ?? this.mana);
    this.manaRegen = Math.max(0, setup.manaRegenPerSecond ?? 0);
    this.lowHp = setup.lowHpThreshold ?? 0.4;
    this.abilities.forEach(a => this.abilityReadyAt[a.id] = 0);
    this.nextCastAt = this.abilities.some(a => a.effects?.length) ? CAST_INTERVAL : Infinity;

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

  /** The active damage-over-time effect on the monster, if any. */
  get activeDot(): Readonly<Dot> | null { return this.dot; }

  /**
   * Advance by `dt` game seconds, or less if the fight ends first. `elapsed` stops
   * at the moment of the deciding blow, so callers can tell how much time was used.
   */
  step(dt: number): FightEvent[] {
    const events: FightEvent[] = [];
    if (this.outcome || !(dt > 0)) return events;

    const target = this.elapsed + dt;

    while (!this.outcome) {
      const t = this.nextTime();
      if (t > target) break;
      this.advanceTo(t, events);
      if (this.dot && this.dot.nextAt <= t) {
        this.tickDot(events);
      } else if (this.nextCastAt <= t) {
        this.nextCastAt = t + CAST_INTERVAL;
        this.castNext(events);
      } else {
        const next = this.nextSwing();
        if (next && next.nextAt <= t) this.resolveSwing(next, events);
      }
    }

    if (!this.outcome) this.advanceTo(target, events);
    return events;
  }

  /** Run until someone dies or `maxGameSeconds` pass (a timeout is a loss). */
  runToEnd(maxGameSeconds: number = MAX_FIGHT_SECONDS): FightEvent[] {
    const events: FightEvent[] = [];
    while (!this.outcome && this.elapsed < maxGameSeconds) {
      const until = Math.min(this.nextTime(), maxGameSeconds);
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

  // ------------------------------------------------------------ timeline

  private playerInterval(attack: AttackProfile): number {
    const haste = Math.min(0.9, this.statusValue('haste'));
    return Math.max(0.01, attack.attSpd * this.playerIntervalScale * (1 - haste));
  }

  private monsterInterval(attack: AttackProfile): number {
    const slow = this.statusValue('slow');
    return Math.max(0.01, attack.attSpd * affixAttackSpeedMultiplier(this.affixes, this.ctx(false, attack)) * (1 + slow));
  }

  private statusValue(kind: StatusKind): number {
    const s = this.statuses[kind];
    return s && s.until > this.elapsed ? s.value : 0;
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

  /** Earliest pending timeline point: a swing, a cast check, a DoT tick or a status expiry. */
  private nextTime(): number {
    let t = this.nextSwing()?.nextAt ?? Infinity;
    t = Math.min(t, this.nextCastAt);
    if (this.dot) t = Math.min(t, this.dot.nextAt);
    for (const s of Object.values(this.statuses)) if (s) t = Math.min(t, s.until);
    return t;
  }

  /** Move the clock to `t`: monster regen, mana regen, status expiry. */
  private advanceTo(t: number, events: FightEvent[]): void {
    this.applyRegen(t, events);
    const dt = t - this.elapsed;
    if (dt > 0 && this.manaRegen > 0) this.mana = Math.min(this.maxMana, this.mana + this.manaRegen * dt);
    this.elapsed = Math.max(this.elapsed, t);
    for (const kind of Object.keys(this.statuses) as StatusKind[]) {
      const s = this.statuses[kind];
      if (s && s.until <= this.elapsed + 1e-9) this.endStatus(kind, events);
    }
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

  private statusTarget(kind: StatusKind): FightSide {
    return kind === 'slow' || kind === 'poison' ? 'monster' : 'player';
  }

  private endStatus(kind: StatusKind, events: FightEvent[]): void {
    const s = this.statuses[kind];
    if (!s) return;
    delete this.statuses[kind];
    events.push({ type: 'status', time: this.elapsed, id: s.id, status: kind, target: this.statusTarget(kind), state: 'expired' });
  }

  private applyStatus(kind: StatusKind, id: string, value: number, duration: number, events: FightEvent[]): void {
    this.statuses[kind] = { id, value, until: this.elapsed + duration };
    events.push({ type: 'status', time: this.elapsed, id, status: kind, target: this.statusTarget(kind), state: 'applied', value });
  }

  private tickDot(events: FightEvent[]): void {
    const d = this.dot!;
    const raw = d.perTick * (1 - affixDamageReduction(this.affixes));
    const dealt = this.setup.monster.takeDamage(Math.max(0, Math.round(raw)));
    events.push({ type: 'ability', time: this.elapsed, id: d.id, name: d.name, damage: dealt, heal: 0, mana: 0, crit: false, tick: true });
    d.remaining--;
    d.nextAt = this.elapsed + d.interval;
    if (d.remaining <= 0) {
      this.dot = null;
      events.push({ type: 'status', time: this.elapsed, id: d.id, status: 'poison', target: 'monster', state: 'expired' });
    }
    if (this.setup.monster.currentHp <= 0) this.outcome = 'win';
  }

  // ------------------------------------------------------------ ability AI

  private isReady(a: AbilitySpec): boolean {
    return !!a.effects?.length && (this.abilityReadyAt[a.id] ?? 0) <= this.elapsed + 1e-9;
  }

  private affordable(a: AbilitySpec, reserve: number): boolean {
    if (a.passive) return true;
    return this.mana >= a.manaCost && this.mana - a.manaCost >= reserve;
  }

  private has(a: AbilitySpec, kind: AbilityEffect['kind']): boolean {
    return !!a.effects?.some(e => e.kind === kind);
  }

  /** Expected damage of a cast, for picking the strongest ready attack. */
  private expectedDamage(a: AbilitySpec): number {
    let total = 0;
    for (const e of a.effects ?? []) {
      if (e.kind === 'damage') total += e.amount * (e.guaranteedCrit ? 2 + this.critDmgBonus : 1);
      if (e.kind === 'dot') total += e.perTick * e.ticks;
    }
    return total;
  }

  /**
   * Priority AI: passive triggers; heal, then defend, when HP is low; restore mana
   * when it runs low; keep a defence up when hurt; buffs; then the hardest-hitting
   * ready attack. While hurt, nothing but a heal may spend the mana a heal needs.
   */
  chooseAbility(): AbilitySpec | undefined {
    const p = this.setup.player;
    const hp = p.maxHp > 0 ? p.currentHp / p.maxHp : 1;
    const ready = this.abilities.filter(a => this.isReady(a));
    if (!ready.length) return undefined;

    const trigger = ready.find(a => a.passive && a.hpThreshold !== undefined && hp < a.hpThreshold);
    if (trigger) return trigger;
    const active = ready.filter(a => !a.passive);

    const defenceUp = !!this.statuses.shield || !!this.statuses.dodge;
    const isDefence = (a: AbilitySpec) => this.has(a, 'shield') || this.has(a, 'dodge');
    if (hp < this.lowHp) {
      const heal = active.find(a => a.role === 'heal' && this.affordable(a, 0));
      if (heal) return heal;
      const def = active.find(a => isDefence(a) && !defenceUp && this.affordable(a, 0));
      if (def) return def;
    }

    if (this.mana < this.maxMana * 0.3) {
      const surge = active.find(a => a.role === 'mana');
      if (surge) return surge;
    }

    const heals = this.abilities.filter(a => !a.passive && a.role === 'heal' && a.effects?.length);
    const reserve = hp < 1 && heals.length ? Math.max(...heals.map(a => a.manaCost)) : 0;

    if (hp < 0.7 && !defenceUp) {
      const def = active.find(a => isDefence(a) && this.affordable(a, reserve));
      if (def) return def;
    }

    const buff = active.find(a => a.role === 'buff' && !this.statuses.haste && this.affordable(a, reserve));
    if (buff) return buff;

    let best: AbilitySpec | undefined;
    let bestDmg = 0;
    for (const a of active) {
      if (a.role === 'heal' || a.role === 'mana' || isDefence(a) || !this.affordable(a, reserve)) continue;
      if (this.has(a, 'dot') && this.dot) continue;
      const d = this.expectedDamage(a);
      if (d > bestDmg) { best = a; bestDmg = d; }
    }
    return best;
  }

  private castNext(events: FightEvent[]): void {
    const a = this.chooseAbility();
    if (a) this.cast(a, events);
  }

  private cast(a: AbilitySpec, events: FightEvent[]): void {
    const { player, monster } = this.setup;
    if (!a.passive) this.mana = Math.max(0, this.mana - a.manaCost);
    this.abilityReadyAt[a.id] = this.elapsed + a.cooldownSeconds;
    this.casts[a.id] = (this.casts[a.id] ?? 0) + 1;
    const name = a.name ?? a.id;
    let damage = 0, heal = 0, mana = 0, crit = false;

    for (const e of a.effects ?? []) {
      switch (e.kind) {
        case 'damage': {
          const isCrit = !!e.guaranteedCrit || random() * 100 < player.critChance;
          crit = crit || isCrit;
          const raw = e.amount * (isCrit ? 2 + this.critDmgBonus : 1) * (1 - affixDamageReduction(this.affixes));
          damage += monster.takeDamage(Math.max(0, Math.round(raw)));
          break;
        }
        case 'dot':
          this.dot = { id: a.id, name, perTick: e.perTick, remaining: e.ticks, interval: e.interval, nextAt: this.elapsed + e.interval };
          events.push({ type: 'status', time: this.elapsed, id: a.id, status: 'poison', target: 'monster', state: 'applied', value: e.perTick * e.ticks });
          break;
        case 'shield': this.applyStatus('shield', a.id, e.amount, e.duration, events); break;
        case 'dodge': this.applyStatus('dodge', a.id, e.chance, e.duration, events); break;
        case 'haste': this.applyStatus('haste', a.id, e.pct, e.duration, events); break;
        case 'slow': this.applyStatus('slow', a.id, e.pct, e.duration, events); break;
        case 'heal': {
          const before = player.currentHp;
          player.currentHp = Math.min(player.maxHp, player.currentHp + e.amount);
          heal += player.currentHp - before;
          break;
        }
        case 'mana': {
          const before = this.mana;
          this.mana = Math.min(this.maxMana, this.mana + e.amount);
          mana += this.mana - before;
          break;
        }
      }
    }
    events.push({ type: 'ability', time: this.elapsed, id: a.id, name, damage, heal, mana, crit });
    if (monster.currentHp <= 0) this.outcome = 'win';
  }

  // ------------------------------------------------------------ swings

  private resolveSwing(swing: Swing, events: FightEvent[]): void {
    const { player, monster } = this.setup;
    const attack = swing.attack;

    if (swing.side === 'player') {
      const { damage, wasCrit } = rollAttack(attack, player.critChance, this.critDmgBonus);
      const ctx = this.ctx(wasCrit, attack);

      let outgoing = damage * affixIncomingDamageMultiplier(this.affixes, ctx);
      outgoing *= 1 - affixDamageReduction(this.affixes);
      let dodged = false;
      if (Math.floor(random() * 100) + 1 <= affixDodgeChance(this.affixes)) {
        outgoing = 0;
        dodged = true;
      }
      const monsterHpBefore = monster.currentHp;
      const dealt = monster.takeDamage(Math.max(0, Math.round(outgoing)));
      dodged = dodged || (outgoing > 0 && dealt === 0);
      // Shown damage is what the target actually lost (overkill clamp); the simulation is unchanged.
      events.push({ type: 'attack', time: this.elapsed, source: 'player', damage: Math.min(dealt, monsterHpBefore), crit: wasCrit, dodged, ...(monster.currentHp <= 0 ? { killed: true } : {}) });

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
      let dealt = 0;
      const playerHpBefore = player.currentHp;
      const dodgeBuff = this.statusValue('dodge');
      if (!(dodgeBuff > 0 && random() < dodgeBuff)) {
        const before = player.currentHp;
        dealt = player.takeDamage(Math.max(0, Math.round(outgoing)));
        const shield = this.statuses.shield;
        if (shield && dealt > 0) {
          const absorbed = Math.min(shield.value, dealt);
          shield.value -= absorbed;
          dealt -= absorbed;
          player.currentHp = Math.max(0, before - dealt);
          if (shield.value <= 0) this.endStatus('shield', events);
        }
      }
      events.push({ type: 'attack', time: this.elapsed, source: 'monster', damage: Math.min(dealt, playerHpBefore), crit: wasCrit, dodged: outgoing > 0 && dealt === 0, ...(player.currentHp <= 0 ? { killed: true } : {}) });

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
