import { Injectable } from '@angular/core';
import {Item, Weapon, nextRarity} from "../models/item.model";
import {MONSTER_AFFIX_BONUSES, MonsterBonus, Player} from "../models/entity.model";
import {InventorySet} from "../models/inventory-set.model";
import {ItemGeneratorService} from "./item-generator.service";
import {Skill} from "../models/skill.model";
import {Subject} from "rxjs";
import {Relic, RelicManagerService} from "./relic-manager.service";
import {createEmptyVault, SetVault} from "../models/set-vault.model";
import {TutorialService} from "./tutorial.service";
import {RebirthPreview, estimateRecoverySeconds} from "../models/rebirth-preview.model";
import {PrestigeService} from "./prestige.service";
import {FeatureUnlockService, FeatureUnlocks} from "./feature-unlock.service";
import {calculateSetStatBonuses, getActiveSetBonuses, ITEM_SETS} from "../models/item-set.model";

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

  private unlockSubject = new Subject<'smithing'|'relics'|'prestige'>();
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
    return { rarity: 'Mythic', reforgeRank: rank, label: `Mythic +${rank}` };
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
      'Bestiary kill bonuses'
    ];

    const lost: string[] = [
      `Character level (back to ${projectedStartingLevel})`,
      'All equipped gear except the weapon',
      `Gold (${Math.floor(this.gold).toLocaleString()})`,
      'Item reinforcements on lost gear'
    ];

    return {
      currentWeaponTier: weapon.tierLabel,
      nextWeaponTier: nextTier.label,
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
    private featureUnlock: FeatureUnlockService = new FeatureUnlockService()
  ) {
    let items: Item[] = [];
    items.push(itemGeneratorService.generateItem(3, "Epic", "Main Hand"));
    this.player = new Player(new InventorySet(items));

    // Any relic level-up, equip or ascension, and any prestige change, rebuilds every block.
    this.relicService.changed$.subscribe(() => this.updateAllBonuses());
    this.prestigeService.changed$.subscribe(() => this.updateAllBonuses());

    // Initialize bonuses
    this.updateAllBonuses();
  }

  /**
   * Update all player bonuses from all sources
   * Call this after any prestige, research, or other system change
   */
  public updateAllBonuses(): void {
    this.applyResearchBonuses();
    this.updateSetBonuses();
    this.updatePlayerRelicBonuses();
    this.player.prestigeBonuses = this.prestigeService.calculatePrestigeBonuses();
    this.player.applyBonuses(this.getAllBestiaryBonuses());
  }

  /**
   * Calculate and apply set bonuses from currently equipped items
   */
  private updateSetBonuses(): void {
    // Get active set bonuses
    const activeBonuses = getActiveSetBonuses(this.player.inventorySet.slots, ITEM_SETS);

    // Calculate stat bonuses
    const statBonuses = calculateSetStatBonuses(activeBonuses);

    // Convert Map to our bonus format
    const setBonuses: Partial<Record<string, {flat: number, percent: number}>> = {};
    statBonuses.forEach((value: {flat: number, percent: number}, stat: string) => {
      setBonuses[stat] = value;
    });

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
    this.featureUnlock.checkAndUnlock(this.player.level);
    const after = this.featureUnlock.getSaveData();
    if (!before.smithing && after.smithing) this.unlockSubject.next('smithing');
    if (!before.relics && after.relics) this.unlockSubject.next('relics');
    if (!before.prestige && after.prestige) this.unlockSubject.next('prestige');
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

      // Create new player with upgraded weapon
      const reforged = this.itemGeneratorService.upgradeWeapon(oldWeapon as Weapon, newRarity);
      reforged.reforgeRank = newReforgeRank;
      this.player = new Player(new InventorySet([reforged]), startLevel);

      // Auto-equip from the vault at the rebirth level, preferring complete sets
      this.equipFromVault(Math.floor(startLevel));
      this.updateAllBonuses();
      this.player.heal();
      this.player.healMana();

      console.log(`REBIRTH! Auto-equipped set items at level ${Math.floor(startLevel)}`);
    }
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
      inventory.slots.set(slot, this.itemGeneratorService.generateSetItem(level, item.setId, item.setName, slot, 'Mythic'));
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

  registerMonsterKill(monsterName: string, monsterLevel: number): void {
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

    const equipId = this.relicService.getEquippedSync();
    this.relicService.getRelicsSync()
      .filter(r => r.ascended || r.id === equipId)
      .forEach(r => this.applyRelicBonus(player, r));
  }

  /** Map each relic → stat or other bonus */
  private applyRelicBonus(player: Player, r: Relic) {
    const lvl = r.level;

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
    const level = this.researchUpgrades[upgradeKey] || 0;
    // Exponential cost: 5 * 2^level
    return 5 * Math.pow(2, level);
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
    return 1 + (level * 0.10) + this.prestigeService.getTotals().xp;
  }
}
