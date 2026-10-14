import {Component, OnDestroy, OnInit, Optional} from '@angular/core';
import {Relic, RelicManagerService, SECOND_SLOT_REFORGE_RANK, AWAKEN_BONUS_PER_LEVEL} from "../../services/relic-manager.service";
import {PlayerManagementService} from "../../services/player-management.service";
import {Subscription} from "rxjs";
import {relicIconPath, assetUrl} from "../../data/art";

@Component({
  selector: 'app-relic-page',
  templateUrl: './relic-page.component.html',
  styleUrls: ['./relic-page.component.css']
})
export class RelicPageComponent implements OnInit, OnDestroy {
  relics: Relic[] = [];
  equippedId: string | null = null;
  equippedId2: string | null = null;
  readonly secondSlotRank = SECOND_SLOT_REFORGE_RANK;
  readonly awakenPct = AWAKEN_BONUS_PER_LEVEL * 100;
  private subs = new Subscription();

  constructor(private relicService: RelicManagerService, @Optional() private playerService?: PlayerManagementService) {}

  get allAscended(): boolean { return this.relics.length > 0 && this.relics.every(r => r.ascended); }
  get peakLevel(): number {
    const p = this.playerService?.player;
    return Math.max(p?.peakLevel ?? 0, p?.level ?? 0);
  }

  ngOnInit() {
    this.subs.add(
      this.relicService.getRelics().subscribe(r => (this.relics = r))
    );
    this.subs.add(
      this.relicService.getEquipped().subscribe(id => (this.equippedId = id))
    );
    this.subs.add(
      this.relicService.getEquipped2?.().subscribe(id => (this.equippedId2 = id))
    );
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

  /** Click a relic: fills slot 1, or slot 2 if slot 1 is already that relic and slot 2 is open. */
  onEquip(r: Relic) {
    if (r.ascended) return;
    if (this.secondSlotUnlocked && this.equippedId === r.id) {
      this.relicService.equipRelic(r.id, 2);
    } else {
      this.relicService.equipRelic(r.id);
    }
  }

  onEquipSlot2(r: Relic, ev: Event) {
    ev.stopPropagation();
    if (!r.ascended && this.secondSlotUnlocked) this.relicService.equipRelic(r.id, 2);
  }

  get awakeningUnlocked(): boolean { return this.relicService.awakeningUnlocked; }
  get awakeningUnlockLevel(): number { return this.relicService.awakeningUnlockLevel; }
  cost(r: Relic): number { return this.relicService.nextAwakenCost(r.id); }
  canAwaken(r: Relic): boolean { return this.relicService.canAwaken(r.id); }

  onAwaken(r: Relic, ev: Event) {
    ev.stopPropagation();
    this.relicService.awaken(r.id);
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }
}
