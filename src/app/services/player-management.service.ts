import { researchCost } from '../engine/economy';
import { Injectable } from '@angular/core';
import {Item, Weapon, nextRarity} from "../models/item.model";
import {MONSTER_AFFIX_BONUSES, MonsterBonus, Player} from "../models/entity.model";
import {InventorySet} from "../models/inventory-set.model";
import {ItemGeneratorService} from "./item-generator.service";
import {Skill} from "../models/skill.model";
import {Subject} from "rxjs";
import {Relic, RelicManagerService, awakenMultiplier} from "./relic-manager.service";
import {createEmptyVault, SetVault} from "../models/set-vault.model";
import {TutorialService} from "./tutorial.service";
import {RebirthPreview, estimateRecoverySeconds} from "../models/rebirth-preview.model";
import {PrestigeService} from "./prestige.service";
import {FeatureUnlockService, FeatureUnlocks} from "./feature-unlock.service";
import {SetEffects, calculateSetEffects, calculateSetStatBonuses, getActiveSetBonuses, ITEM_SETS} from "../models/item-set.model";
import {ZONES} from "../engine/zones";
import {GameEventsService} from "./game-events.service";
import {ClassId, abilitiesForClass, abilityRank, buildAbilitySpecs, getAbility, isClassId, manaRegenPerSecond} from "../engine/abilities";
import {AbilitySpec} from "../engine/fight-engine";

/** Saved class state (D7). */
export interface ClassState {
  classId: ClassId;
  skillLevels: Record<string, number>;
  /** Lifetime peak level (skill points are paid only above it). Older saves omit it. */
  peakLevel?: number;
}

/** What a fight needs from the player's class: abilities and mana. */
export interface FightAbilitySetup {
  abilities: AbilitySpec[];
  mana: number;
  maxMana: number;
  manaRegenPerSecond: number;
  classCritDmgBonus: number;
}

/** Highest level a research upgrade can reach. */
export const MAX_RESEARCH_LEVEL = 10;

/** Phoenix Feather can never lift the starting level above this share of the last run's peak. */
export const PHOENIX_PEAK_CAP = 0.5;

type BonusBlock = Partial<Record<string, {flat: number, percent: number}>>;

@Injectable({
  providedIn: 'root'
})
export class PlayerManagementService {
  showTooltip = false;
  _hoverItem!: Item;
  showSkillTooltip = false;
  _hoverSkill!: Skill;
  bestiary: Record<string, number> = {};  // key = suffix, value = count
  /** Kills per roster creature (Bestiary page), keyed by roster name with affixes and "Corrupted" stripped. */
  creatureKills: Record<string, number> = {};
  /** Non-stat set effects currently active (crit damage %, gold %, XP %, skill levels). */
  setEffects: SetEffects = { critDamage: 0, goldPercent: 0, xpPercent: 0, skillLevels: 0 };
  highestMonsterLevelKilled = 0;  // Anti-farming: only count kills above this level
  gold = 0;

  // Feature unlocks live in FeatureUnlockService (the single source of truth). These
  // keep their old names because the header and the save format use them.
  get smithingUnlocked(): boolean { return this.featureUnlock.isUnlocked('smithing'); }
  set smithingUnlocked(v: boolean) { this.setUnlock('smithing', v); }
  get relicsUnlocked(): boolean { return this.featureUnlock.isUnlocked('relics'); }
  set relicsUnlocked(v: boolean) { this.setUnlock('relics', v); }
  get prestigeUnlocked(): boolean { return this.featureUnlock.isUnlocked('prestige'); }
  set prestigeUnlocked(v: boolean) { this.setUnlock('prestige', v); }
  get skillsUnlocked(): boolean { return this.featureUnlock.isUnlocked('skills'); }
  get bestiaryUnlocked(): boolean { return this.featureUnlock.isUnlocked('bestiary'); }
  get researchUnlocked(): boolean { return this.featureUnlock.isUnlocked('research'); }
  get setMasteryUnlocked(): boolean { return this.featureUnlock.isUnlocked('setMastery'); }
  get awakeningUnlocked(): boolean { return this.featureUnlock.isUnlocked('awakening'); }
  get paragonUnlocked(): boolean { return this.featureUnlock.isUnlocked('paragon'); }

  private setUnlock(feature: keyof FeatureUnlocks, value: boolean): void {
    const data = this.featureUnlock.getSaveData();
    if (data[feature] === !!value) return;
    data[feature] = !!value;
    this.featureUnlock.loadSaveData(data);
  }

  // Set Conversion System
  setTokens = 0;

  // Research Bank System
  researchCredits = 0;
  researchUpgrades: Record<string, number> = {
    combatMastery: 0,
    defensiveTraining: 0,
    treasureHunter: 0,
    quickLearner: 0
  };

  // Set Vault System
  setVault: SetVault = createEmptyVault();

  player: Player;

  private unlockSubject = new Subject<keyof FeatureUnlocks>();
  public  unlock$      = this.unlockSubject.asObservable();

  get lastReplacedItem(): Item | undefined {
    return this.playerSet.lastEquipedItem;
  }

  get playerSet() {
    return this.player.inventorySet;
  }

  get currentItems(): Map<string, Item> {
    return this.playerSet.slots;
  }

  get attacks(): { minDmg: number, maxDmg: number, attSpd: number }[] {
    return this.playerSet.attacks.map(att => {
      return {
        minDmg: Math.floor(att.minDmg * (1 + (this.player.percentDmgUp/100))), maxDmg: Math.ceil(att.maxDmg * (1 + (this.player.percentDmgUp/100))), attSpd: att.attSpd
      }
    });
  }

  /**
   * Whether a Reforge and Rebirth is available.
   *
   * You must have caught up to your weapon: the run has to reach the weapon's item
   * level before it can be reforged again. Without that gate the player can reforge
   * repeatedly the moment a run starts, which trivialises the loop.
   *
   * Mythic is not terminal - once the rarity ladder is exhausted the weapon gains
   * Reforge Ranks instead, so the loop continues indefinitely.
   */
  get canUpgradeWeapon(): boolean {
    const weapon = this.player.inventorySet.slots.get('Main Hand');
    return !!weapon && this.player.level >= weapon.level;
  }

  /** Player level required before the next Reforge and Rebirth unlocks. */
  get reforgeRequiredLevel(): number {
    const weapon = this.player.inventorySet.slots.get('Main Hand');
    return weapon ? Math.ceil(weapon.level) : 1;
  }

  /** Levels still needed before a reforge is allowed. 0 when it is available. */
  get levelsUntilReforge(): number {
    return Math.max(0, this.reforgeRequiredLevel - this.player.level);
  }

  /** What the next Reforge and Rebirth would promote the weapon to. */
  get nextWeaponTier(): { rarity: Item['rarity'], reforgeRank: number, label: string } | null {
    const weapon = this.player.inventorySet.slots.get('Main Hand');
    if (!weapon) return null;

    const next = nextRarity(weapon.rarity);
    if (next) {
      return { rarity: next, reforgeRank: weapon.reforgeRank, label: next };
    }

    const rank = weapon.reforgeRank + 1;
    return { rarity: 'Mythic', reforgeRank: rank, label: `Mythic ★${rank}` };
  }

  get bestiaryKillCount(): number {
    return Object.values(this.bestiary).reduce((sum, count) => sum + count, 0);
  }

  /** Current main-hand DPS, used for rebirth before/after comparisons. */
  get currentDps(): number {
    return this.attacks.reduce((sum, a) => {
      const avg = (a.minDmg + a.maxDmg) / 2;
      return sum + (a.attSpd > 0 ? avg / a.attSpd : 0);
    }, 0);
  }

  /**
   * Assemble everything the player needs to decide whether to Reforge and Rebirth.
   * See rebirth-preview.model.ts for why this exists.
   */
  buildRebirthPreview(
    previousPeakLevel: number,
    previousRunSeconds: number | null
  ): RebirthPreview | null {
    const weapon = this.playerSet.slots.get('Main Hand') as Weapon | undefined;
    const nextTier = this.nextWeaponTier;
    if (!weapon || !nextTier) return null;

    const bonusStartingLevels = this.rebirthBonusLevels(Math.max(previousPeakLevel, this.player.level));
    const projectedStartingLevel = 1 + bonusStartingLevels;

    const currentStartingDps = this.currentDps;

    // The reforge rerolls the weapon at the higher tier and applies the reforge
    // multiplier. Project the power change without mutating the live weapon.
    const tierSteps = nextTier.reforgeRank > weapon.reforgeRank ? 0 : 1;
    const rarityGain = tierSteps > 0 ? 1.35 : 1;          // roughly one rarity tier
    const reforgeGain =
      Math.pow(1.25, nextTier.reforgeRank) / Math.pow(1.25, weapon.reforgeRank);
    const projectedStartingDps = Math.round(currentStartingDps * rarityGain * reforgeGain);

    const retained: string[] = [
      'Reforged weapon (carried into the new run)',
      'Research Bank upgrades',
      'Prestige XP and unlocked path tiers',
      'Relic levels and ascended relics',
      'Set vault and collected set pieces',
      'Bestiary kill bonuses',
      `Gold (${Math.floor(this.gold).toLocaleString()})`
    ];

    const lost: string[] = [
      `Character level (back to ${projectedStartingLevel})`,
      'All equipped gear except the weapon',
      'Item reinforcements on lost gear'
    ];

    return {
      currentWeaponTier: weapon.tierLabel,
      nextWeaponTier: nextTier.label,
      currentWeaponLevel: Math.floor(weapon.level),
      nextWeaponLevel: Math.floor(weapon.level),
      weaponReinforce: weapon.reinforceLevel ?? 0,
      currentStartingDps: Math.round(currentStartingDps),
      projectedStartingDps,
      projectedStartingLevel,
      bonusStartingLevels,
      previousPeakLevel,
      previousRunSeconds,
      estimatedRecoverySeconds: estimateRecoverySeconds(
        previousRunSeconds,
        currentStartingDps,
        projectedStartingDps
      ),
      retained,
      lost,
      unlocked: this.canUpgradeWeapon,
      requiredLevel: this.reforgeRequiredLevel,
      levelsRemaining: this.levelsUntilReforge
    };
  }

  constructor(
    private itemGeneratorService: ItemGeneratorService,
    private relicService: RelicManagerService,
    private tutorialService: TutorialService,
    private prestigeService: PrestigeService = new PrestigeService(),
    private featureUnlock: FeatureUnlockService = new FeatureUnlockService(),
    private gameEvents: GameEventsService = new GameEventsService()
  ) {
    let items: Item[] = [];
    items.push(itemGeneratorService.generateItem(3, "Epic", "Main Hand"));
    this.player = new Player(new InventorySet(items));

    // Any relic level-up, equip or ascension, and any prestige change, rebuilds every block.
    this.relicService.changed$.subscribe(() => this.updateAllBonuses());
    this.prestigeService.changed$.subscribe(() => this.updateAllBonuses());
    // Set pieces scale with the player, so every level-up rescales them (smithing kept).
    this.gameEvents.events$.subscribe(e => { if (e.type === 'levelUp') this.updateAllBonuses(); });

    // Initialize bonuses
    this.updateAllBonuses();
  }

  /**
   * Update all player bonuses from all sources
   * Call this after any prestige, research, or other system change
   */
  public updateAllBonuses(): void {
    this.scaleSetItemsToLevel();
    this.applyResearchBonuses();
    this.updateSetBonuses();
    this.updatePlayerRelicBonuses();
    this.player.prestigeBonuses = this.prestigeService.calculatePrestigeBonuses();
    this.player.applyBonuses(this.getAllBestiaryBonuses());
  }

  private static readonly SET_STAT_CHANNELS: Record<string, string> = {
    strength: 'Strength', agility: 'Agility', intellect: 'Intellect', spirit: 'Spirit',
    stamina: 'Stamina', armor: 'Armor', crit: 'Crit', dodge: 'Dodge'
  };

  /** Skill ranks with the set "+N skill levels" bonus added to every unlocked skill (capped at its max). */
  private effectiveSkillLevels(p: Player): Record<string, number> {
    const bonus = Math.floor(this.setEffects.skillLevels);
    if (bonus <= 0) return p.skillLevels;
    const out: Record<string, number> = { ...p.skillLevels };
    for (const a of abilitiesForClass(p.classId)) {
      const rank = abilityRank(a.id, p.level, p.skillLevels);
      if (rank > 0) out[a.id] = Math.min(a.maxLevel, rank + bonus);
    }
    return out;
  }

  /**
   * Calculate and apply set bonuses from currently equipped items
   */
  private updateSetBonuses(): void {
    // Get active set bonuses
    const activeBonuses = getActiveSetBonuses(this.player.inventorySet.slots, ITEM_SETS);

    // Calculate stat bonuses
    const statBonuses = calculateSetStatBonuses(activeBonuses);

    // Convert to the player's bonus channels. Set data uses lowercase names and whole-number
    // percents; the channels use capitalised names and fractions.
    const setBonuses: Partial<Record<string, {flat: number, percent: number}>> = {};
    statBonuses.forEach((value: {flat: number, percent: number}, stat: string) => {
      const channel = PlayerManagementService.SET_STAT_CHANNELS[stat.toLowerCase()];
      if (!channel) return;
      const cur = setBonuses[channel] ?? {flat: 0, percent: 0};
      cur.flat += value.flat;
      cur.percent += value.percent / 100;
      setBonuses[channel] = cur;
    });
    this.setEffects = calculateSetEffects(activeBonuses);
    this.player.setBonuses = setBonuses;
  }

  /**
   * Apply prestige bonuses calculated by PrestigeService
   * This is called externally to avoid circular dependency
   */
  public applyPrestigeBonuses(_bonuses?: BonusBlock): void {
    this.player.prestigeBonuses = this.prestigeService.calculatePrestigeBonuses();
  }

  /** Call this anytime player.level might have increased */
  public checkUnlocks(): void {
    const before = this.featureUnlock.getSaveData();
    this.featureUnlock.checkAndUnlock(Math.max(this.player.level, this.player.peakLevel));
    const after = this.featureUnlock.getSaveData();
    for (const k of Object.keys(after) as (keyof FeatureUnlocks)[]) {
      if (!before[k] && after[k]) this.unlockSubject.next(k);
    }
  }

  /**
   * Starting levels granted by Phoenix Feather: 1 per 5 relic levels, but never more
   * than half of the previous run's peak level, so it cannot trivialise the early game.
   */
  rebirthBonusLevels(previousPeakLevel: number): number {
    const raw = Math.floor(this.relicService.totalRebirthBonus / 5);
    return Math.max(0, Math.min(raw, Math.floor(previousPeakLevel * PHOENIX_PEAK_CAP)));
  }

  addSkillPoint() {
    this.player.skillPoints++;
  }

  // ------------------------------------------------------------ classes and skills (D7)

  /** Pick the character's class. A change refunds every point spent on the old skills. */
  selectClass(classId: ClassId | string): void {
    const id: ClassId = isClassId(classId) ? classId : 'warrior';
    const p = this.player;
    if (p.classId !== id) {
      p.skillPoints += this.spentSkillPoints();
      p.skillLevels = {};
    }
    p.classId = id;
    this.updateAllBonuses();
    p.heal();
    p.healMana();
  }

  getClassState(): ClassState {
    return { classId: this.player.classId, skillLevels: { ...this.player.skillLevels }, peakLevel: this.player.peakLevel };
  }

  /** Restore a saved class state. undefined (an old save) means a Warrior with default skills. */
  restoreClassState(state: Partial<ClassState> | undefined | null): void {
    const p = this.player;
    p.classId = isClassId(state?.classId) ? state!.classId as ClassId : 'warrior';
    const levels: Record<string, number> = {};
    for (const [id, lvl] of Object.entries(state?.skillLevels ?? {})) {
      const a = getAbility(id);
      if (a && Number.isFinite(lvl)) levels[id] = Math.max(1, Math.min(a.maxLevel, Math.floor(lvl as number)));
    }
    p.skillLevels = levels;
    p.peakLevel = Math.max(p.level, Math.floor(state?.peakLevel ?? 0));
    this.updateAllBonuses();
  }

  /** Points to raise a skill from rank r to r + 1: r points (rank 1 is free at unlock). */
  skillPointCost(id: string): number {
    return Math.max(1, this.player.skillRank(id));
  }

  /** Points spent above the free first rank, across all skills (1 + 2 + ... + (rank - 1)). */
  spentSkillPoints(): number {
    return Object.values(this.player.skillLevels).reduce((sum, l) => {
      const r = Math.max(1, Math.floor(l));
      return sum + (r - 1) * r / 2;
    }, 0);
  }

  canSpendSkillPoint(id: string): boolean {
    const a = getAbility(id);
    const p = this.player;
    if (!a) return false;
    if (a.classId !== 'any' && a.classId !== p.classId) return false;
    const rank = p.skillRank(id);
    return rank > 0 && rank < a.maxLevel && p.skillPoints >= this.skillPointCost(id);
  }

  /** Spend one point to raise a skill's rank. Returns false when not allowed. */
  spendSkillPoint(id: string): boolean {
    if (!this.canSpendSkillPoint(id)) return false;
    const p = this.player;
    const cost = this.skillPointCost(id);
    p.skillLevels[id] = p.skillRank(id) + 1;
    p.skillPoints -= cost;
    this.updateAllBonuses();
    return true;
  }

  /** Resetting skills is not free (D8 spirit): it costs gold that grows with level. */
  get skillRespecCost(): number {
    return 100 * Math.max(1, this.player.level);
  }

  respecSkills(): boolean {
    const spent = this.spentSkillPoints();
    if (spent <= 0 || this.gold < this.skillRespecCost) return false;
    this.gold -= this.skillRespecCost;
    this.player.skillPoints += spent;
    this.player.skillLevels = {};
    this.updateAllBonuses();
    return true;
  }

  /** Spend every available point on the lowest-ranked unlocked skill (simulation and auto-play). */
  autoSpendSkillPoints(): void {
    let guard = 1000;
    while (this.player.skillPoints > 0 && guard-- > 0) {
      const options = abilitiesForClass(this.player.classId).filter(a => this.canSpendSkillPoint(a.id));
      if (!options.length) return;
      options.sort((a, b) => this.player.skillRank(a.id) - this.player.skillRank(b.id));
      this.spendSkillPoint(options[0].id);
    }
  }

  /**
   * The player's castable abilities and mana for the next fight. The single Skills gate:
   * no abilities (or class passives from skills) until the Skills unlock, so live combat,
   * the skill bar and the sim cannot drift apart.
   */
  fightAbilitySetup(): FightAbilitySetup {
    const p = this.player;
    const atk = this.attacks[0];
    const raw = this.playerSet.attacks[0];
    const passives = p.classPassives;
    const physicalHit = atk ? (atk.minDmg + atk.maxDmg) / 2 : p.level;
    const spellHit = raw
      ? (raw.minDmg + raw.maxDmg) / 2 * (1 + p.intellect / 1000) * (1 + passives.spellDamagePercent)
      : p.level;
    return {
      abilities: this.skillsUnlocked ? buildAbilitySpecs({
        classId: p.classId, level: p.level, skillLevels: this.effectiveSkillLevels(p),
        maxHp: p.maxHp, maxMana: p.maxMana, physicalHit, spellHit
      }) : [],
      mana: p.currentMana,
      maxMana: p.maxMana,
      manaRegenPerSecond: manaRegenPerSecond(p.level, p.spirit),
      classCritDmgBonus: passives.critDamage + this.setEffects.critDamage / 100
    };
  }

  removeSkillPoint() {
    this.player.skillPoints--;
  }

  upgradeWeapon() {
    const oldWeapon = this.playerSet.slots.get('Main Hand');
    if(oldWeapon) {
      const oldRarity = oldWeapon.rarity;

      // Climb the rarity ladder while there is ladder left; once the weapon is Mythic,
      // each rebirth raises its Reforge Rank instead so the loop never terminates.
      // (nextRarity never returns the old "Uncommon" default that used to silently
      // downgrade a Mythic weapon five tiers.)
      const promotedRarity = nextRarity(oldRarity);
      const newRarity = promotedRarity ?? "Mythic";
      const newReforgeRank = promotedRarity ? oldWeapon.reforgeRank : oldWeapon.reforgeRank + 1;

      // compute how many bonus levels to start at:
      const bonusRebirthLevels = this.rebirthBonusLevels(this.player.level);
      const startLevel = 1 + bonusRebirthLevels;

      // The weapon keeps its item level: the next run earns a guaranteed weapon drop once the
      // player reaches twice that level (see the loot roll in combat-manager and the sim).

      // Create new player with upgraded weapon
      const reforged = this.itemGeneratorService.upgradeWeapon(oldWeapon as Weapon, newRarity);
      reforged.reforgeRank = newReforgeRank;
      // Smithing stacks with reforging: the reforged weapon keeps the gold sunk into it.
      reforged.reinforceLevel = oldWeapon.reinforceLevel ?? 0;
      this.syncSetSmithingToVault();
      const old = this.player;
      this.player = new Player(new InventorySet([reforged]), startLevel);
      // D7: the class, skill ranks and unspent points survive a rebirth.
      this.player.classId = old.classId;
      this.player.skillLevels = { ...old.skillLevels };
      this.player.skillPoints = old.skillPoints;
      this.player.peakLevel = Math.max(old.peakLevel, this.player.level);

      // Auto-equip from the vault at the rebirth level, preferring complete sets
      this.equipFromVault(Math.floor(startLevel));
      this.updateAllBonuses();
      this.player.heal();
      this.player.healMana();

      this.gameEvents.emit({ type: 'rebirth', reforgeRank: newReforgeRank });
    }
  }

  /**
   * Equipped set pieces scale with the player: same set and slot, re-made at the player's
   * current level, keeping their smithing (+N). The vault keeps a copy at the highest level
   * reached, with the same smithing, so swaps and rebirths carry it forward.
   */
  scaleSetItemsToLevel(): void {
    this.normaliseSetArt();
    const level = Math.max(1, Math.floor(this.player.level));
    let changed = false;
    this.player.inventorySet.slots.forEach((item, slot) => {
      if (!item?.setId || !item.setName || Math.floor(item.level) === level) return;
      const scaled = this.itemGeneratorService.generateSetItem(level, item.setId, item.setName, slot, 'Mythic');
      scaled.reinforceLevel = item.reinforceLevel ?? 0;
      scaled.ancient = !!item.ancient;
      // Same piece, new level: keep its name; the art is fixed per set and slot.
      scaled.name = item.name;
      this.player.inventorySet.slots.set(slot, scaled);
      const sets = this.setVault?.sets;
      const vaulted = sets?.[item.setId]?.[slot];
      if (sets && vaulted && level > vaulted.level) {
        const vaultCopy = this.itemGeneratorService.generateSetItem(level, item.setId, item.setName, slot, 'Mythic');
        vaultCopy.name = item.name;
        vaultCopy.ancient = !!vaulted.ancient || !!item.ancient;
        sets[item.setId][slot] = vaultCopy;
      }
      const target = sets?.[item.setId]?.[slot];
      if (target) {
        target.reinforceLevel = Math.max(target.reinforceLevel ?? 0, scaled.reinforceLevel);
        if (scaled.ancient) target.ancient = true;
      }
      changed = true;
    });
    if (changed) this.player.inventorySet.updateObservable.next(true);
  }

  /**
   * Set pieces used to roll a random picture each time they were re-made, so the same piece
   * changed art on reload or level-up. Their art is now fixed per set and slot; this brings
   * pieces from older saves (equipped and in the vault) onto that fixed art.
   */
  private normaliseSetArt(): void {
    // Set pieces take their set's armour type, fixed art and icon-noun name; normal pieces get a
    // picture and name that fit their (unchanged) type and stats.
    const fix = (item: Item | undefined) => {
      if (!item) return;
      if (item.setId) this.itemGeneratorService.fitSetItem(item);
      else this.itemGeneratorService.fitItemArt(item);
    };
    this.player.inventorySet.slots.forEach(item => fix(item));
    const sets = this.setVault?.sets;
    if (sets) Object.values(sets).forEach(slots => Object.values(slots ?? {}).forEach(item => fix(item as Item)));
  }

  /** Copy each equipped set piece's smithing level into its vault entry (before a rebirth). */
  private syncSetSmithingToVault(): void {
    const sets = this.setVault?.sets;
    if (!sets) return;
    this.player.inventorySet.slots.forEach((item, slot) => {
      const target = item?.setId ? sets[item.setId]?.[slot] : undefined;
      if (target) target.reinforceLevel = Math.max(target.reinforceLevel ?? 0, item!.reinforceLevel ?? 0);
    });
  }

  /**
   * Fill the new run's gear slots from the vault. The set with the most owned pieces is
   * equipped first (so its bonuses complete), then each remaining slot takes the
   * highest-level piece from any other set.
   */
  private equipFromVault(level: number): void {
    const vault = this.setVault;
    const inventory = this.player.inventorySet;
    const slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Off Hand'];
    const owned = (setId: string) => slots.filter(s => !!vault.sets[setId]?.[s]);

    const setIds = Object.keys(vault.sets)
      .filter(id => owned(id).length > 0)
      .sort((x, y) => owned(y).length - owned(x).length);
    if (!setIds.length) return;

    const place = (slot: string, item: any) => {
      if (!item?.setId || !item?.setName) return;
      const placed = this.itemGeneratorService.generateSetItem(level, item.setId, item.setName, slot, 'Mythic');
      placed.reinforceLevel = item.reinforceLevel ?? 0;
      placed.ancient = !!item.ancient;
      placed.name = item.name;
      inventory.slots.set(slot, placed);
    };

    for (const slot of owned(setIds[0])) {
      place(slot, vault.sets[setIds[0]][slot]);
    }

    for (const slot of slots) {
      if (inventory.slots.has(slot)) continue;
      let best: any = null;
      for (const setId of setIds.slice(1)) {
        const item = vault.sets[setId]?.[slot];
        if (item && (!best || item.level > best.level)) best = item;
      }
      place(slot, best);
    }
  }

  /** Roster creature a monster name refers to (longest roster name it contains), or null. */
  static creatureFromName(monsterName: string): string | null {
    let best: string | null = null;
    for (const z of ZONES) {
      for (const c of z.creatures) {
        if (monsterName.includes(c) && (!best || c.length > best.length)) best = c;
      }
    }
    return best;
  }

  getCreatureKills(name: string): number {
    return this.creatureKills[name] ?? 0;
  }

  getBestiaryState(): { creatureKills: Record<string, number>; highestMonsterLevelKilled: number } {
    return { creatureKills: { ...this.creatureKills }, highestMonsterLevelKilled: this.highestMonsterLevelKilled };
  }

  restoreBestiaryState(state?: { creatureKills?: Record<string, number>; highestMonsterLevelKilled?: number } | null): void {
    const kills: Record<string, number> = {};
    for (const [k, v] of Object.entries(state?.creatureKills ?? {})) {
      if (typeof v === 'number' && isFinite(v) && v > 0) kills[k] = Math.floor(v);
    }
    this.creatureKills = kills;
  }

  /** Smithing calls this after a successful reinforce so retention can react. */
  notifyReinforced(newLevel: number): void {
    this.gameEvents.emit({ type: 'reinforce', newLevel });
  }

  registerMonsterKill(monsterName: string, monsterLevel: number): void {
    const creature = PlayerManagementService.creatureFromName(monsterName);
    if (creature) this.creatureKills[creature] = (this.creatureKills[creature] ?? 0) + 1;

    // Gold is no longer granted here: the combat engine calls addGold(base) with a
    // level-scaled base.

    // Anti-farming: only count kills above our previous best
    if (monsterLevel <= this.highestMonsterLevelKilled) return;

    const suffixMatch = Object.keys(MONSTER_AFFIX_BONUSES).find(suffix =>
      monsterName.includes(suffix)
    );

    if (!suffixMatch) return;

    // Update the highest level threshold
    this.highestMonsterLevelKilled = monsterLevel;

    // Increment the count for this affix
    if (!this.bestiary[suffixMatch]) {
      this.bestiary[suffixMatch] = 0;
    }

    this.bestiary[suffixMatch]++;
    this.player.applyBonuses(this.getAllBestiaryBonuses());
  }

  /**
   * Add gold from any source. `base` is the raw amount; this applies the relic gold %,
   * the Treasure Hunter research multiplier and the prestige gold %. Fractions are
   * rounded stochastically (floor, plus a chance of +1 equal to the fraction) so small
   * bonuses still count on small amounts.
   */
  addGold(base: number = 1): void {
    if (base < 0) {
      // A spend/penalty: no multipliers.
      this.gold += Math.round(base);
      return;
    }
    const total = base
      * (1 + this.relicService.totalGoldBonus)
      * this.getResearchGoldMultiplier()
      * (1 + this.setEffects.goldPercent / 100)
      * (1 + this.prestigeService.getTotals().gold);
    this.gold += PlayerManagementService.stochasticRound(total);
  }

  /** Floor plus a chance of +1 equal to the fractional part. */
  static stochasticRound(value: number, rng: () => number = Math.random): number {
    if (!isFinite(value) || value <= 0) return 0;
    const floor = Math.floor(value);
    return floor + (rng() < value - floor ? 1 : 0);
  }

  getBonusForStat(stat: MonsterBonus["stat"]): { flat: number; percent: number } {
    let flat = 0;
    let percent = 0;

    for (const suffix in this.bestiary) {
      const count = this.bestiary[suffix];
      const bonus = MONSTER_AFFIX_BONUSES[suffix];
      if (bonus?.stat === stat) {
        flat += bonus.flat * count;
        percent += bonus.percent * count;
      }
    }

    return { flat, percent };
  }

  getAllBestiaryBonuses(): Partial<Record<MonsterBonus["stat"], { flat: number; percent: number }>> {
    const bonuses: Partial<Record<MonsterBonus["stat"], { flat: number; percent: number }>> = {};

    for (const stat of ["Strength", "Stamina", "Agility", "Intellect", "Spirit", "Armor", "Crit", "Dodge"] as const) {
      bonuses[stat] = this.getBonusForStat(stat);
    }

    return bonuses;
  }

  /** Rebuild the relic block from scratch: the equipped relic plus every ascended one, at current levels. */
  private updatePlayerRelicBonuses() {
    const player = this.player;
    player.relicBonuses = {};

    // Main-hand reforge rank gates the second relic slot (the highest ever is remembered).
    const mainHand = player.inventorySet.slots.get('Main Hand');
    this.relicService.noteReforgeRank(mainHand?.reforgeRank ?? 0);
    this.relicService.getActiveRelics()
      .forEach(r => this.applyRelicBonus(player, r));
  }

  /** Map each relic → stat or other bonus */
  private applyRelicBonus(player: Player, r: Relic) {
    // Awakening adds +20% of the relic's bonus per level.
    const lvl = r.level * awakenMultiplier(r);

    switch (r.id) {
      case 'r1': // Totem of Precision: +0.10% Crit Chance per level
        this.accumulate(player.relicBonuses, 'Crit',  0, 0.001 * lvl);
        break;

      case 'r2': // Idol of Fortitude: +0.10% Armor per level
        this.accumulate(player.relicBonuses, 'Armor', 0, 0.001 * lvl);
        break;

      case 'r3': // Sunstone Relic: +0.5 Strength per level
        this.accumulate(player.relicBonuses, 'Strength', 0.5 * lvl, 0);
        break;

      case 'r4': // Moonlace Charm: +0.10% Dodge per level
        this.accumulate(player.relicBonuses, 'Dodge', 0, 0.001 * lvl);
        break;

      case 'r12': // Vial of Vitality: +0.50% Max HP per level → translates to Stamina bonus
        this.accumulate(player.relicBonuses, 'Stamina', 0, 0.005 * lvl);
        break;

      case 'r13': // Shard of Shielding: +0.10% DR per level → treat as Armor bonus
        this.accumulate(player.relicBonuses, 'Armor', 0, 0.001 * lvl);
        break;

      case 'r14': // Seal of Essence: +0.5 Spirit per level
        this.accumulate(player.relicBonuses, 'Spirit', 0.5 * lvl, 0);
        break;

      case 'r15': // Banner of Titans: +0.10% Stamina per level
        this.accumulate(player.relicBonuses, 'Stamina', 0, 0.001 * lvl);
        break;

      case 'r20': // Keystone of Mastery: +0.10% DPS per level → treat as Strength percent
        this.accumulate(player.relicBonuses, 'Strength', 0, 0.001 * lvl);
        break;

      // Non‐stat relics (r5, r8, r9, r10, r11, r16) you can handle elsewhere,
      // e.g. store goldBonus, expBonus, startLevelBonus, critDmgBonus, atkSpeedBonus, dropRateBonus...
    }
  }

    /** Helper to accumulate into a bonuses map */
  private accumulate(
    map: Partial<Record<string, {flat:number,percent:number}>>,
    key: string,
    flat: number,
    percent: number
  ) {
    const prev = map[key] || {flat:0,percent:0};
    map[key] = {
      flat:    prev.flat    + flat,
      percent: prev.percent + percent
    };
  }

  undoEquip() {
    if(this.playerSet.lastEquipedItem) {
      this.playerSet.addItem(this.playerSet.lastEquipedItem);
    }
  }

  /**
   * Award set tokens (from milestone boss kills)
   */
  awardSetTokens(amount: number): void {
    // Collector prestige options raise the token yield.
    amount = PlayerManagementService.stochasticRound(amount * (1 + this.prestigeService.getTotals().setTokens));
    this.setTokens += amount;
    console.log(`+${amount} Set Tokens! Total: ${this.setTokens}`);
  }

  /**
   * Award research credits (from all monster kills)
   */
  awardResearchCredits(amount: number): void {
    this.researchCredits += amount;
  }

  /**
   * Spend set tokens
   */
  spendSetTokens(amount: number): boolean {
    if (this.setTokens < amount) return false;
    this.setTokens -= amount;
    return true;
  }


  /**
   * Get cost for next level of a research upgrade
   */
  getResearchUpgradeCost(upgradeKey: string): number {
    return researchCost(this.researchUpgrades[upgradeKey] || 0);
  }

  getResearchLevel(upgradeKey: string): number {
    return this.researchUpgrades[upgradeKey] || 0;
  }

  isResearchMaxed(upgradeKey: string): boolean {
    return this.getResearchLevel(upgradeKey) >= MAX_RESEARCH_LEVEL;
  }

  /**
   * Purchase a research upgrade
   */
  purchaseResearchUpgrade(upgradeKey: string): boolean {
    if (this.getResearchLevel(upgradeKey) >= MAX_RESEARCH_LEVEL) return false;
    const cost = this.getResearchUpgradeCost(upgradeKey);
    if (this.researchCredits < cost) return false;

    this.researchCredits -= cost;
    this.researchUpgrades[upgradeKey] = (this.researchUpgrades[upgradeKey] || 0) + 1;

    // Apply the bonus to player
    this.updateAllBonuses();
    this.gameEvents.emit({ type: 'researchPurchased', key: upgradeKey, level: this.researchUpgrades[upgradeKey] });
    return true;
  }

  /**
   * Apply all research bonuses to player
   */
  private applyResearchBonuses(): void {
    const bonuses: Partial<Record<string, {flat: number, percent: number}>> = {};

    // Combat Mastery: +5% Strength and +5% Intellect per level
    const combatLevel = this.researchUpgrades['combatMastery'] || 0;
    if (combatLevel > 0) {
      this.accumulate(bonuses, 'Strength', 0, combatLevel * 0.05);
      this.accumulate(bonuses, 'Intellect', 0, combatLevel * 0.05);
    }

    // Defensive Training: +5% defense per level (armor and HP)
    const defenseLevel = this.researchUpgrades['defensiveTraining'] || 0;
    if (defenseLevel > 0) {
      this.accumulate(bonuses, 'Armor', 0, defenseLevel * 0.05);
      this.accumulate(bonuses, 'Stamina', 0, defenseLevel * 0.05);
    }

    // Treasure Hunter: +10% gold per level (applied in addGold)
    // Quick Learner: +10% exp per level (handled in combat rewards, not stat bonuses)

    this.player.researchBonuses = bonuses;
  }

  /**
   * Update player prestige bonuses
   * Called by PrestigeService when prestige changes
   */
  public updatePlayerPrestigeBonuses(_bonuses?: BonusBlock): void {
    this.updateAllBonuses();
  }

  /**
   * Get research bonus multiplier for gold
   */
  public getResearchGoldMultiplier(): number {
    const level = this.researchUpgrades['treasureHunter'] || 0;
    return 1 + (level * 0.10); // +10% per level
  }

  /**
   * Get research bonus multiplier for exp
   */
  public getResearchExpMultiplier(): number {
    const level = this.researchUpgrades['quickLearner'] || 0;
    // +10% per level; prestige XP % (Arcanist, Collector) rides on the same channel
    return 1 + (level * 0.10) + this.prestigeService.getTotals().xp + this.setEffects.xpPercent / 100;
  }
}
