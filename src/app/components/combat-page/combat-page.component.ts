import { Component, OnInit, Input } from '@angular/core';
import {PlayerManagementService} from "../../services/player-management.service";
import {CombatManagerService} from "../../services/combat-manager.service";
import {Item} from "../../models/item.model";
import {bossZoneForMilestone, zoneForLevel} from "../../engine/zones";
import {SaveSlotManagerService} from "../../services/save-slot-manager.service";

@Component({
  selector: 'app-combat-page',
  templateUrl: './combat-page.component.html',
  styleUrls: ['./combat-page.component.css']
})
export class CombatPageComponent implements OnInit {
  @Input() mouseX: number = 0;
  @Input() mouseY: number = 0;

  /** Hero art id; another lane binds the player's class here once classes exist. */
  private heroOverride?: string;
  /** Hero art id: the player's class unless a parent overrides it. */
  @Input() set heroClassId(v: string) { this.heroOverride = v; }
  get heroClassId(): string { return this.heroOverride ?? this.playerManagementService.player?.classId ?? 'warrior'; }
  readonly speeds = [1, 2, 5];

  get speed(): number { return this.combatManagerService.speed; }
  setSpeed(n: number): void { this.combatManagerService.setSpeed(n); }
  get phase(): string { return this.combatManagerService.phase; }
  get recoveryRemaining(): number { return this.combatManagerService.recoveryRemaining; }
  get isBossGated(): boolean { return this.combatManagerService.isBossGated; }
  get playerLevel(): number { return this.playerManagementService.player.level; }
  get gateBossName(): string { return bossZoneForMilestone(this.playerLevel).bossName; }
  get zoneName(): string { return zoneForLevel(this.playerLevel).name; }
  get lastBossClear() { return this.combatManagerService.lastBossClear; }
  get monsterRarity(): string { return this.combatManagerService._currentMonster.rarity; }

  get combatActive(): boolean {
    return this.combatManagerService.combatActive;
  }
  get showPercents(): boolean {
    return this.combatManagerService.showPercents;
  }
  get playerName(): string {
    return this.playerManagementService.player.name;
  }
  get playerCurrentHP(): number {
    return this.playerManagementService.player.currentHp;
  }
  get playerMaxHP(): number {
    return this.playerManagementService.player.maxHp;
  }
  get playerCurrentMana(): number {
    return this.playerManagementService.player.currentMana;
  }
  get playerMaxMana(): number {
    return this.playerManagementService.player.maxMana;
  }
  get monsterLevel(): string {
    return this.combatManagerService._currentMonster.level.toFixed(0);
  }
  get monsterName(): string {
    return this.combatManagerService._currentMonster.name;
  }
  get monsterImage(): string {
    return this.combatManagerService._currentMonster.image;
  }
  get monsterCurrentHP(): number {
    return this.combatManagerService._currentMonster.currentHp;
  }
  get monsterMaxHP(): number {
    return this.combatManagerService._currentMonster.maxHp;
  }
  get recentAttacks(): { damage: number, source: 'player' | 'monster', timestamp: number, wasCrit: boolean }[] {
    return this.combatManagerService.recentAttacks;
  }

  get playerHealthPercentage(): number {
    return (this.playerCurrentHP / this.playerMaxHP) * 100;
  }

  get playerManaPercentage(): number {
    return (this.playerCurrentMana / this.playerMaxMana) * 100;
  }

  get monsterHealthPercentage(): number {
    return (this.monsterCurrentHP / this.monsterMaxHP) * 100;
  }

  get rewardItem(): Item | undefined {
    return this.combatManagerService._rewardItem;
  }

  get rewardEquivalent(): Item | undefined {
    if (this.rewardItem) {
      return this.playerManagementService.player.inventorySet.slots.get(this.rewardItem.slot);
    }
    return undefined;
  }

  get recentAttacksDisplay(): { damage: number, source: 'player' | 'monster', timestamp: number, wasCrit: boolean }[] {
    return this.recentAttacks
      .slice()
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-5);
  }

  get monsterBorderColor(): string {
    return this.combatManagerService._currentMonster.color;
  }

  constructor(
    private playerManagementService: PlayerManagementService,
    private combatManagerService: CombatManagerService,
    private saveSlotManager: SaveSlotManagerService
  ) { }

  ngOnInit(): void {
  }

  async equip() {
    if(this.combatManagerService._rewardItem) {
      // Clear reward FIRST to prevent comparison flash
      const itemToEquip = this.combatManagerService._rewardItem;
      this.combatManagerService._rewardItem = undefined;

      // Now equip the item
      this.playerManagementService.player.equipItem(itemToEquip);

      // Save after equipping item (await to ensure it completes)
      await this.saveSlotManager.saveCurrentSlot();
    }
    this.combatManagerService.generateMonster();
  }

  discardForSkill() {
    this.playerManagementService.addSkillPoint();
    // Clear reward item immediately
    this.combatManagerService._rewardItem = undefined;
    this.retry();
  }

  retry() {
    this.playerManagementService.player.heal();
    this.playerManagementService.player.healMana();
    this.combatManagerService.generateMonster();
  }
}
