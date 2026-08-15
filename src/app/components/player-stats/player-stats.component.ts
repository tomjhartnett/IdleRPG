import { Component, OnInit, ViewChild } from '@angular/core';
import {PlayerManagementService} from "../../services/player-management.service";
import {CombatManagerService} from "../../services/combat-manager.service";
import {RebirthPreviewComponent} from "../rebirth-preview/rebirth-preview.component";

@Component({
  selector: 'app-player-stats',
  templateUrl: './player-stats.component.html',
  styleUrls: ['./player-stats.component.css']
})
export class PlayerStatsComponent implements OnInit {
  @ViewChild('rebirthPreview') rebirthPreview?: RebirthPreviewComponent;

  /** Tier the weapon would become, shown on the button so the reward is visible up front. */
  get nextWeaponTier(): string | null {
    return this.playerManagementService.nextWeaponTier?.label ?? null;
  }

  /** Player level needed before a reforge is allowed. */
  get reforgeRequiredLevel(): number {
    return this.playerManagementService.reforgeRequiredLevel;
  }

  /** Levels still to go before reforging unlocks. */
  get levelsUntilReforge(): number {
    return this.playerManagementService.levelsUntilReforge;
  }


  get currentHp(): number {
    return this.playerManagementService.player.currentHp;
  }
  get maxHp(): number {
    return this.playerManagementService.player.maxHp;
  }
  get currentMana(): number {
    return this.playerManagementService.player.currentMana;
  }
  get maxMana(): number {
    return this.playerManagementService.player.maxMana;
  }
  get strength(): number {
    return this.playerManagementService.player.strength;
  }
  get stamina(): number {
    return this.playerManagementService.player.stamina;
  }
  get agility(): number {
    return this.playerManagementService.player.agility;
  }
  get intellect(): number {
    return this.playerManagementService.player.intellect;
  }
  get spirit(): number {
    return this.playerManagementService.player.spirit;
  }
  get armor(): number {
    return this.playerManagementService.player.totalArmor;
  }
  get critChance(): string {
    return this.playerManagementService.player.critChance.toFixed(2);
  }
  get dodgeChance(): string {
    return this.playerManagementService.player.dodgeChance.toFixed(2);
  }
  get avgDR(): string {
    return this.playerManagementService.player.avgDR;
  }
  get attacks(): { minDmg: number, maxDmg: number, attSpd: number }[] {
    return this.playerManagementService.attacks;
  }
  get level(): number {
    return this.playerManagementService.player.level;
  }
  get currentXP(): number {
    return this.playerManagementService.player.xp;
  }
  get xpToNextLevel(): number {
    return this.playerManagementService.player.xpToNextLevel;
  }
  get canUpgradeWeapon(): boolean {
    return this.playerManagementService.canUpgradeWeapon;
  }
  get canUndoEquip(): boolean {
    return !!this.playerManagementService.lastReplacedItem
  }
  get EHP(): string {
    return this.playerManagementService.player.EHP.toFixed(0);
  }
  get gold(): string {
    return this.playerManagementService.gold.toFixed(0);
  }

  constructor(
    private playerManagementService: PlayerManagementService,
    private combatManagerService: CombatManagerService
  ) { }

  ngOnInit(): void {
  }

  /**
   * Open the Reforge and Rebirth preview.
   *
   * This replaces a bare confirm() whose only explanation was a wall of text. The panel
   * shows the actual numbers - weapon before/after, projected starting DPS, estimated
   * recovery time, and exactly what is kept versus lost - so the reset reads as
   * progression rather than as data loss.
   */
  openRebirthPreview() {
    this.rebirthPreview?.open();
  }

  undoEquip() {
    if(confirm("Are you sure you want to revert your last equip? You can always click this again to get your original item back.")) {
      this.playerManagementService.undoEquip();
    }
  }
}
