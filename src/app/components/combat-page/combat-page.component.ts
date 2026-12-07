import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { RecordsService, PaceComparison } from "../../services/records.service";
import { AchievementService } from "../../services/achievement.service";
import {PlayerManagementService} from "../../services/player-management.service";
import {CombatManagerService} from "../../services/combat-manager.service";
import {Item} from "../../models/item.model";
import {rarityColor} from "../../pipes/rarity";
import {bossZoneForMilestone, zoneForLevel} from "../../engine/zones";
import {SaveSlotManagerService} from "../../services/save-slot-manager.service";
import {AudioService} from "../../services/audio.service";

@Component({
    selector: 'app-combat-page',
    templateUrl: './combat-page.component.html',
    styleUrls: ['./combat-page.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CombatPageComponent {
  @Input() mouseX: number = 0;
  @Input() mouseY: number = 0;

  /** Hero art id; another lane binds the player's class here once classes exist. */
  private heroOverride?: string;
  /** Hero art id: the player's class unless a parent overrides it. */
  @Input() set heroClassId(v: string) { this.heroOverride = v; }
  get heroClassId(): string { return this.heroOverride ?? this.playerManagementService.player?.classId ?? 'warrior'; }
  /** Page id the advisor wants opened. */
  @Output() navigate = new EventEmitter<string>();

  get selectedTitle(): string | null { return this.achievements.selectedTitle; }
  /** This run versus the record pace for the boss just cleared. */
  get vsBest(): PaceComparison | null {
    const c = this.lastBossClear;
    return c ? this.records.vsBest(c.level) : null;
  }
  vsBestText(p: PaceComparison): string {
    if (p.delta === null || p.currentSeconds === null) return '';
    const s = Math.round(Math.abs(p.delta));
    const t = s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
    if (p.delta === 0) return 'Best pace';
    return p.delta > 0 ? `${t} ahead of your best` : `${t} behind your best`;
  }

  get phase(): string { return this.combatManagerService.phase; }
  get recoveryRemaining(): number { return this.combatManagerService.recoveryRemaining; }
  get isBossGated(): boolean { return this.combatManagerService.isBossGated; }
  get playerLevel(): number { return this.playerManagementService.player.level; }
  get gateBossName(): string { return bossZoneForMilestone(this.playerLevel).bossName; }
  get zoneName(): string { return zoneForLevel(this.playerLevel).name; }
  get lastBossClear() { return this.combatManagerService.lastBossClear; }
  lootKey = 0;
  get rewardColor(): string { return this.rewardItem ? rarityColor(this.rewardItem) : 'transparent'; }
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
  // Status icon ids for combat-display (sts_* art). Engine kinds without art (dodge) or not exposed (poison DoT) are omitted.
  private static readonly STATUS_ICON: Record<string, string> = { shield: 'shielded', haste: 'hasted', slow: 'frozen' };
  private statusCache = new Map<string, string[]>();
  private statusIds(side: 'player' | 'monster'): string[] {
    const engine = this.combatManagerService.engine;
    const kinds = side === 'player' ? ['shield', 'haste'] : ['slow'];
    const ids = this.combatManagerService.phase === 'fighting' && engine
      ? kinds.filter(k => (engine.statuses as Record<string, unknown>)[k]).map(k => CombatPageComponent.STATUS_ICON[k])
      : [];
    const key = side + ':' + ids.join(',');
    let arr = this.statusCache.get(key);
    if (!arr) { arr = ids; this.statusCache.set(key, arr); }   // stable identity while unchanged
    return arr;
  }
  get playerStatuses(): string[] { return this.statusIds('player'); }
  get monsterStatuses(): string[] { return this.statusIds('monster'); }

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
    private saveSlotManager: SaveSlotManagerService,
    private records: RecordsService,
    private achievements: AchievementService,
    private audio: AudioService
  ) { }


  async equip() {
    if(this.combatManagerService._rewardItem) {
      // Clear reward FIRST to prevent comparison flash
      const itemToEquip = this.combatManagerService._rewardItem;
      this.combatManagerService._rewardItem = undefined;

      // Now equip the item
      this.playerManagementService.player.equipItem(itemToEquip);
      this.audio.cue('equip');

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
