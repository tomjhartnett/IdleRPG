import { trackByIndex } from '../track-by';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DoCheck, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DisplayTickService } from '../../services/display-tick.service';
import {PlayerManagementService} from "../../services/player-management.service";
import {CombatManagerService} from "../../services/combat-manager.service";
import {compactNumber} from "../../pipes/compact-number.pipe";
import {attacksDps} from "../../engine/fight-engine";
import {OfflineProgressService} from "../../services/offline-progress.service";
import {RebirthPreviewComponent} from "../rebirth-preview/rebirth-preview.component";

/** Player level at which the Reforge bar first appears; matches the Reforge tutorial trigger. */
export const REFORGE_BAR_LEVEL = 25;

@Component({
    selector: 'app-player-stats',
    templateUrl: './player-stats.component.html',
    styleUrls: ['./player-stats.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PlayerStatsComponent implements OnInit, DoCheck, OnDestroy {
  readonly trackByIndex = trackByIndex;
  @ViewChild('rebirthPreview') rebirthPreview?: RebirthPreviewComponent;

  private reforgeSeen = false;

  /**
   * The Reforge bar stays hidden until the first real milestone: player level 25 (where the
   * Reforge tutorial step explains it), a capped weapon, or a weapon that already has stars.
   * Once shown it stays, so it does not vanish when a reforge restarts the run at level 1.
   */
  get showReforge(): boolean {
    if (!this.reforgeSeen && (this.level >= REFORGE_BAR_LEVEL || this.reforgeCapped || this.weaponStars > 0)) {
      this.reforgeSeen = true;
    }
    return this.reforgeSeen;
  }

  /** Tier the weapon would become, shown on the button so the reward is visible up front. */
  get nextWeaponTier(): string | null {
    return this.playerManagementService.nextWeaponTier?.label ?? null;
  }

  /** True when the main-hand Mythic weapon is at (or over) its star cap. */
  get reforgeCapped(): boolean {
    return !!this.playerManagementService.reforgeCapped;
  }

  /** Max Mythic stars the main-hand weapon can hold. */
  get reforgeRankCap(): number {
    return this.playerManagementService.reforgeRankCap ?? 0;
  }

  private get mainHand() {
    return this.playerManagementService.player.inventorySet.slots.get('Main Hand');
  }

  /** Stars the weapon actually has (can exceed the cap for grandfathered weapons). */
  get weaponStars(): number {
    return this.mainHand?.reforgeRank ?? 0;
  }

  get weaponLevel(): number {
    return Math.floor(this.mainHand?.level ?? 0);
  }

  get isMythicWeapon(): boolean {
    return this.mainHand?.rarity === 'Mythic';
  }

  /** Label for the locked button at the star cap. */
  get cappedLabel(): string {
    return `Star cap reached (Mythic ${Math.max(this.weaponStars, this.reforgeRankCap)} stars)`;
  }

  /** Visible second line at the star cap (the title alone is hover-only, invisible on touch). */
  get cappedHint(): string {
    return `Equip a level ${(this.reforgeRankCap + 1) * 10}+ weapon to go further`;
  }

  get cappedTitle(): string {
    const n = this.reforgeRankCap;
    return `Item level ${this.weaponLevel} allows at most ${n} stars; equip a level ${(n + 1) * 10}+ weapon to reforge further`;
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
    return this.fixed1(this.playerManagementService.player.critChance);
  }
  get dodgeChance(): string {
    return this.fixed1(this.playerManagementService.player.dodgeChance);
  }
  get avgDR(): string {
    return this.fixed1(Number(this.playerManagementService.player.avgDR));
  }
  get attacks(): { minDmg: number, maxDmg: number, attSpd: number }[] {
    return this.playerManagementService.attacks;
  }
  get skillPoints(): number {
    return this.playerManagementService.player.skillPoints ?? 0;
  }

  // Brief "+N skill point" note when points go up (e.g. after a Discard).
  skillNote = '';
  private lastSkillPoints: number | null = null;
  private noteTimer: ReturnType<typeof setTimeout> | undefined;

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * Every value shown is a read of player state with no stream behind it, and the 100 ms game tick runs
   * outside the zone. Under OnPush a short timer (and ngDoCheck, which runs whenever the parent is checked)
   * compares a signature of what the template shows and redraws only when it moved. Same pattern as
   * EncounterPanelComponent.
   */
  ngOnInit(): void {
    this.refreshSub = this.displayTick.tick$.subscribe(() => this.refreshIfChanged(true));
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const sp = this.skillPoints;
    if (this.lastSkillPoints !== null && sp > this.lastSkillPoints) {
      const d = sp - this.lastSkillPoints;
      this.skillNote = '+' + d + ' skill point' + (d === 1 ? '' : 's');
      clearTimeout(this.noteTimer);
      this.noteTimer = setTimeout(() => { this.skillNote = ''; this.cdr.markForCheck(); }, 2500);
    }
    this.lastSkillPoints = sp;

    const sig = this.signature();
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  /** Everything the template reads, joined; a change in any of it means the view is stale. */
  private signature(): string {
    return [
      this.level, this.currentXP, this.xpToNextLevel, this.restedXp, this.skillPoints, this.skillNote, this.goldValue,
      this.strength, this.agility, this.intellect, this.spirit, this.critChance,
      (this.attacks ?? []).map(a => a.minDmg + '-' + a.maxDmg + '@' + a.attSpd).join(','),
      this.currentHp, this.maxHp, this.currentMana, this.maxMana, this.stamina, this.armor, this.dodgeChance, this.avgDR, this.EHP,
      this.canUndoEquip, this.undoLabel,
      this.showReforge, this.canUpgradeWeapon, this.reforgeCapped, this.nextWeaponTier, this.isMythicWeapon,
      this.reforgeRankCap, this.weaponStars, this.weaponLevel, this.reforgeRequiredLevel, this.levelsUntilReforge,
    ].join('|');
  }

  ngOnDestroy(): void {
    clearTimeout(this.noteTimer);
    this.refreshSub?.unsubscribe();
  }

  get level(): number {
    return this.playerManagementService.player.level;
  }
  /** Compact on both sides of the XP line: 1684 shows as 1.7K, not exact next to 47.0K. */
  fmtXp(v: number): string {
    return isFinite(v) && Math.abs(v) >= 1000 && Math.abs(v) < 10000 ? (v / 1000).toFixed(1) + 'K' : compactNumber(v);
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
  get undoLabel(): string {
    const n = this.playerManagementService.lastReplacedItem?.name;
    return n ? 'Undo: restore ' + n : 'Undo Last Equip';
  }
  get EHP(): number {
    return this.playerManagementService.player.EHP;
  }
  get gold(): string {
    return this.playerManagementService.gold.toFixed(0);
  }
  get goldValue(): number {
    return this.playerManagementService.gold;
  }
  /** XP progress through the current level, 0-100, safe for a zero or invalid requirement. */
  get xpPercent(): number {
    const need = this.xpToNextLevel;
    if (!isFinite(need) || need <= 0 || !isFinite(this.currentXP)) return 0;
    return Math.max(0, Math.min(100, Math.floor((this.currentXP / need) * 100)));
  }

  /** Stored rested XP (bonus XP on kills until used up). */
  get restedXp(): number {
    const v = this.offlineProgress.restedXp;
    return isFinite(v) && v > 0 ? v : 0;
  }
  /** Width of the rested segment as a percent of the bar, starting where current XP ends. */
  get restedPercent(): number {
    const need = this.xpToNextLevel;
    if (!isFinite(need) || need <= 0 || this.restedXp <= 0) return 0;
    const filled = Math.min(100, (this.currentXP / need) * 100);
    return Math.max(0, Math.min(100 - filled, (this.restedXp / need) * 100));
  }

  private fixed1(v: number): string {
    return typeof v === 'number' && isFinite(v) ? v.toFixed(1) : '—';
  }
  attackSpeed(a: { attSpd: number }): string {
    return a.attSpd > 0 && isFinite(a.attSpd) ? a.attSpd.toFixed(2) : '—';
  }
  dps(a: { minDmg: number, maxDmg: number, attSpd: number }): string {
    if (!(a.attSpd > 0) || !isFinite(a.attSpd)) return '—';
    const v = attacksDps([a]);
    return isFinite(v) ? compactNumber(Math.round(v * 100) / 100, 2) : '—';
  }

  constructor(
    private playerManagementService: PlayerManagementService,
    private combatManagerService: CombatManagerService,
    private offlineProgress: OfflineProgressService,
    private cdr: ChangeDetectorRef,
    private displayTick: DisplayTickService
  ) { }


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
