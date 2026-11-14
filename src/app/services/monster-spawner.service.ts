import {Injectable} from '@angular/core';
import {PlayerManagementService} from "./player-management.service";
import {ItemGeneratorService} from "./item-generator.service";
import {EncounterService} from "./encounter.service";
import {RunHistoryService} from "./run-history.service";
import {Monster} from "../models/entity.model";
import {Weapon} from "../models/item.model";
import {getMilestoneBoss} from "../models/milestone-boss.model";
import {EncounterPlan} from "../models/encounter.model";
import {ALL_AFFIX_IDS} from "../models/monster-affix.model";
import {withSeededRandom} from "../utils/combat-math";
import {attacksDps, monsterAttackProfile} from "../engine/fight-engine";
import {RARE_SPAWN_NAMES, RareSpawnKind, addCorruptionAffixes, corruptionLootMultiplier, zoneForLevel} from "../engine/zones";
import {random} from "../utils/rng";

export type MonsterRarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss";

/** What to spawn. The boss gate and the rare roll are decided by the caller (they are run state). */
export interface SpawnRequest {
  level: number;
  /** Forced rarity; when absent a rarity is rolled. */
  rarity?: MonsterRarity;
  /** Milestone level of the gate boss to spawn, or null for a normal monster. */
  bossLevel: number | null;
  /** Rolled rare spawn (Patch C), or null. */
  rareSpawn: RareSpawnKind | null;
}

export interface Spawn {
  monster: Monster;
  weapon: Weapon;
  /** Tier and affixes rolled for the fight. Null for boss fights. */
  encounter: EncounterPlan | null;
}

/**
 * Builds the next monster, its weapon and its encounter plan: gate bosses, rolled rarity and
 * level offset, encounter tiers, corruption and rare spawns (CORE-7: split out of
 * CombatManagerService).
 *
 * Holds no state of its own. Must not inject CombatManagerService (it is injected by it).
 */
@Injectable({
  providedIn: 'root'
})
export class MonsterSpawnerService {
  constructor(
    private itemGeneratorService: ItemGeneratorService,
    private playerManagementService: PlayerManagementService,
    private encounterService: EncounterService,
    private runHistory: RunHistoryService
  ) {}

  /** Build the monster for one fight. Random draws happen in the same order as before the split. */
  spawn(req: SpawnRequest): Spawn {
    const pms = this.playerManagementService;
    const player = pms.player;
    let monster: Monster;
    let weapon: Weapon;

    if (req.bossLevel !== null) {
      // A gate boss is the same fight on every attempt this run (same name, stats and weapon),
      // so the player and the wall advisor face one known opponent rather than a fresh roll.
      const gate = req.bossLevel;
      const boss = withSeededRandom(this.bossSeed(gate), () => {
        const m = new Monster(gate, "Boss");
        m.name = getMilestoneBoss(gate)?.name ?? m.name;
        const w = this.itemGeneratorService.generateItem(gate, undefined, "Main Hand", false, "Mythic") as Weapon;
        return { m, w };
      });
      monster = boss.m;
      weapon = boss.w;
    } else {
      monster = new Monster(req.level * this.generateOffset(), req.rarity ?? this.getRarity());
      // Generate the weapon first so the danger estimate uses this monster's weapon.
      weapon = this.itemGeneratorService.generateItem(
        monster.level, undefined, "Main Hand", false, monster.rarity === "Boss" ? "Mythic" : monster.rarity
      ) as Weapon;
    }

    let encounter: EncounterPlan | null = null;
    if (monster.rarity !== "Boss") {
      encounter = this.encounterService.planNext({
        playerDps: pms.currentDps,
        playerEhp: player.EHP,
        baseMonsterHp: monster.maxHp,
        baseMonsterDps: attacksDps([monsterAttackProfile(weapon, monster)])
      });
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * encounter.hpMultiplier));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= encounter.damageMultiplier;
      monster.affixes = encounter.affixes;
      this.applyCorruption(encounter, monster);
      this.applyRareSpawn(monster, encounter, req.rareSpawn);
    }

    return { monster, weapon, encounter };
  }

  /** Seed for a gate boss: fixed for this run (completed-run count) and this gate level. */
  bossSeed(gateLevel: number): number {
    const run = this.runHistory.getHistoryValue().length;
    const key = `${run}|${gateLevel}|${this.playerManagementService.player.classId}`;
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /** Corrupted zones (Patch E): extra guaranteed affixes and a loot multiplier step per Corruption tier. */
  private applyCorruption(plan: EncounterPlan, monster: Monster): void {
    const tier = zoneForLevel(monster.level).cycle;
    if (tier <= 0) return;
    plan.affixes = addCorruptionAffixes(plan.affixes, tier, ALL_AFFIX_IDS);
    plan.lootMultiplier *= corruptionLootMultiplier(tier);
    monster.affixes = plan.affixes;
  }

  /** Turn the monster into the rolled rare spawn (Patch C). */
  private applyRareSpawn(monster: Monster, plan: EncounterPlan, kind: RareSpawnKind | null): void {
    if (!kind) return;
    monster.name = RARE_SPAWN_NAMES[kind];
    if (kind === 'goblin') {
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * 0.15));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= 0.25;
      monster.affixes = plan.affixes = [];
    } else {
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * 1.6));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= 1.3;
    }
  }

  // Random level multiplier from 0.81 to 1.20 (-19% to +20%).
  generateOffset(): number {
    return (1 + ((Math.floor(random() * 40) - 19)/100));
  }

  getRarity(): MonsterRarity {
    const rand = Math.floor(random() * 100) + 1;
    if(rand > 99) {
      return "Boss";
    } else if(rand > 97) {
      return "Legendary";
    } else if(rand > 90) {
      return "Epic";
    } else if(rand > 75) {
      return "Rare";
    } else if(rand > 50) {
      return "Uncommon"
    } else {
      return "Common"
    }
  }
}
