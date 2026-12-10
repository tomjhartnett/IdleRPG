import { trackByIndex } from '../track-by';
import { AudioService } from '../../services/audio.service';
import {Component, OnDestroy, OnInit, Optional, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck} from '@angular/core';
import {Relic, RelicManagerService, SECOND_SLOT_REFORGE_RANK, AWAKEN_BONUS_PER_LEVEL} from "../../services/relic-manager.service";
import {PlayerManagementService} from "../../services/player-management.service";
import {Subscription} from "rxjs";
import {relicIconPath, assetUrl} from "../../data/art";

@Component({
    selector: 'app-relic-page',
    templateUrl: './relic-page.component.html',
    styleUrls: ['./relic-page.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class RelicPageComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackByIndex = trackByIndex;
  relics: Relic[] = [];
  equippedId: string | null = null;
  equippedId2: string | null = null;
  readonly secondSlotRank = SECOND_SLOT_REFORGE_RANK;
  readonly awakenPct = AWAKEN_BONUS_PER_LEVEL * 100;
  private subs = new Subscription();

  constructor(private relicService: RelicManagerService, @Optional() private playerService?: PlayerManagementService, @Optional() private audio?: AudioService, private cdr?: ChangeDetectorRef) {}

  // Service values read by getters with no stream (materials, unlocks, peak level): mark dirty when the signature moves.
  private sig = '';
  ngDoCheck(): void {
    const sig = [this.materials, this.secondSlotUnlocked, this.awakeningUnlocked, this.awakeningUnlockLevel, this.peakLevel].join('|');
    if (sig !== this.sig) { this.sig = sig; this.cdr?.markForCheck(); }
  }

  get allAscended(): boolean { return this.relics.length > 0 && this.relics.every(r => r.ascended); }
  get peakLevel(): number {
    const p = this.playerService?.player;
    return Math.max(p?.peakLevel ?? 0, p?.level ?? 0);
  }

  ngOnInit() {
    this.subs.add(
      this.relicService.getRelics().subscribe(r => { this.relics = r; this.cdr?.markForCheck(); })
    );
    this.subs.add(
      this.relicService.getEquipped().subscribe(id => { this.equippedId = id; this.cdr?.markForCheck(); })
    );
    this.subs.add(
      this.relicService.getEquipped2?.().subscribe(id => { this.equippedId2 = id; this.cdr?.markForCheck(); })
    );
    this.subs.add(this.relicService.changed$?.subscribe(() => this.cdr?.markForCheck()));
    // Example: flash header on ascension
    this.subs.add(
      this.relicService.ascended$.subscribe(r => {
        console.log('Relic ascended!', r.name);
        // trigger your header-flash logic here
      })
    );
  }

  get materials(): number { return this.relicService.relicMaterials ?? 0; }
  get secondSlotUnlocked(): boolean { return !!this.relicService.secondSlotUnlocked; }

  iconFor(id: string): string | undefined {
    const p = relicIconPath(id);
    return p ? assetUrl(p) : undefined;
  }

  nameOf(id: string | null): string {
    return this.relics.find(r => r.id === id)?.name ?? 'Empty';
  }

  // Last action feedback, shown in a live region.
  notice = '';
  // Relic id whose Awaken button is armed (second click confirms).
  confirmingId: string | null = null;

  isEquipped(r: Relic): boolean { return r.id === this.equippedId || r.id === this.equippedId2; }
  stateLabel(r: Relic): string {
    if (r.ascended) return 'Ascended (always active)';
    if (r.id === this.equippedId) return 'Equipped, slot 1';
    if (r.id === this.equippedId2) return 'Equipped, slot 2';
    return 'Idle (no XP)';
  }

  // Click a relic: equips it to slot 1; clicking an equipped relic unequips it (XP is kept).
  onEquip(r: Relic) {
    this.confirmingId = null;
    if (r.ascended) {
      this.notice = r.name + ' is ascended: it is always active and cannot be equipped or unequipped.';
      return;
    }
    if (this.isEquipped(r)) {
      (this.relicService as any).unequipRelic?.(r.id);
      this.notice = r.name + ' unequipped. It keeps its XP but gains none while idle.';
    } else {
      this.relicService.equipRelic(r.id);
      this.audio?.cue('relicEquip');
      this.notice = r.name + ' equipped. Only equipped relics gain XP.';
    }
  }

  onEquipSlot2(r: Relic, ev: Event) {
    ev.stopPropagation();
    this.confirmingId = null;
    if (!r.ascended && this.secondSlotUnlocked) {
      this.relicService.equipRelic(r.id, 2);
      this.audio?.cue('relicEquip');
      this.notice = r.name + ' equipped in slot 2. Only equipped relics gain XP.';
    }
  }

  get awakeningUnlocked(): boolean { return this.relicService.awakeningUnlocked; }
  get awakeningUnlockLevel(): number { return this.relicService.awakeningUnlockLevel; }
  floor(n: number): number { return Math.floor(n); }

  /** Effect at the current level; small values keep enough precision not to read as 0. */
  effectValue(r: Relic): string {
    const v = r.level * r.perLevel * (1 + 0.2 * (r.awakening || 0));
    if (!isFinite(v)) return "—";
    const abs = Math.abs(v);
    const d = abs >= 100 ? 0 : abs >= 0.01 ? 2 : 4;
    return String(Number(v.toFixed(d)));
  }

  cost(r: Relic): number { return this.relicService.nextAwakenCost(r.id); }
  canAwaken(r: Relic): boolean { return this.relicService.canAwaken(r.id); }

  awakenReason(r: Relic): string {
    if (this.canAwaken(r)) return "";
    const need = this.cost(r) - this.relicService.relicMaterials;
    return need > 0 ? "Need " + need + " more relic materials" : "Cannot awaken right now";
  }

  // Two-click confirm: first click arms, second awakens.
  onAwaken(r: Relic, ev: Event) {
    ev.stopPropagation();
    if (this.confirmingId !== r.id) {
      this.confirmingId = r.id;
      this.notice = "Click Awaken again to confirm (" + this.cost(r) + " materials).";
      return;
    }
    this.confirmingId = null;
    if (this.relicService.awaken(r.id)) this.notice = r.name + " awakened.";
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }
}
