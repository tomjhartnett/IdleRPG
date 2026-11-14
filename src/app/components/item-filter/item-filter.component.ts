import { trackByValue, trackByIndex } from '../track-by';
import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {ItemFilterService, Stat} from "../../services/item-filter.service";
import {SaveSlotManagerService} from "../../services/save-slot-manager.service";

export type FilterPreset = 'DPS' | 'Tank' | 'Balanced';

/** Weight per stat for each preset. Stats not listed get 1. */
export const FILTER_PRESETS: Record<FilterPreset, Partial<Record<string, number>>> = {
  DPS:      { Strength: 3, Agility: 3, Intellect: 1, Stamina: 1, Spirit: 0, Armor: 0, MinDmg: 2, MaxDmg: 2, AttSpd: 1 },
  Tank:     { Strength: 1, Agility: 1, Intellect: 0, Stamina: 3, Spirit: 1, Armor: 3, MinDmg: 1, MaxDmg: 1, AttSpd: 1 },
  Balanced: {}
};

@Component({
    selector: 'app-item-filter',
    templateUrl: './item-filter.component.html',
    styleUrls: ['./item-filter.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ItemFilterComponent implements OnInit {
  readonly trackByValue = trackByValue;
  readonly trackByIndex = trackByIndex;
  title = 'Item Filter Settings';
  readonly presetNames: FilterPreset[] = ['DPS', 'Tank', 'Balanced'];
  weights: { stat: Stat, weight: number}[] = [];

  get autoFilterItems(): boolean {
    return this.itemFilterService.isFiltering;
  }

  get autoEquipItems(): boolean {
    return this.itemFilterService.isAutoEquiping;
  }

  get autoUpgradeSetItems(): boolean {
    return this.itemFilterService.autoUpgradeSetItems;
  }

  constructor(
    private itemFilterService: ItemFilterService,
    private saveSlotManager: SaveSlotManagerService
  ) { }

  ngOnInit(): void {
    this.weights = this.itemFilterService._weights;

    // Load saved settings
    const settings = this.saveSlotManager.getSettingsValue();
    if (settings.itemFilter) {
      // Apply saved auto-equip state
      this.itemFilterService.setAutoEquip(settings.itemFilter.onlyUpgrades || false);
      // Apply saved filtering state
      this.itemFilterService.setFiltering(settings.itemFilter.isFiltering || false);
      // Apply saved auto-upgrade set items state
      this.itemFilterService.setAutoUpgradeSetItems(settings.itemFilter.autoUpgradeSetItems ?? true);
    }
  }

  private presetWeight(preset: FilterPreset, stat: string): number {
    return FILTER_PRESETS[preset][stat] ?? 1;
  }

  /** Which preset the current weights match, or Custom. */
  get activePreset(): FilterPreset | 'Custom' {
    for (const p of this.presetNames) {
      if (this.weights.every(w => Number(w.weight) === this.presetWeight(p, w.stat))) return p;
    }
    return 'Custom';
  }

  applyPreset(preset: FilterPreset): void {
    this.weights.forEach(w => w.weight = this.presetWeight(preset, w.stat));
    this.itemFilterService.setWeights(this.weights);
  }

  autoEquip(): void {
    const newValue = !this.autoEquipItems;
    this.itemFilterService.setAutoEquip(newValue);

    // Save to settings
    this.saveSlotManager.updateItemFilter({ onlyUpgrades: newValue });
  }

  toggleAutoUpgradeSetItems(): void {
    const newValue = !this.autoUpgradeSetItems;
    this.itemFilterService.setAutoUpgradeSetItems(newValue);

    // Save to settings
    this.saveSlotManager.updateItemFilter({ autoUpgradeSetItems: newValue });
  }

  changeWeights(toggle = false): void {
    if(toggle) {
      const newValue = !this.autoFilterItems;
      this.itemFilterService.setFiltering(newValue);

      // Save filtering state
      this.saveSlotManager.updateItemFilter({ isFiltering: newValue });
    }
    this.weights.forEach(w => {
      const n = Number(w.weight);
      w.weight = Number.isFinite(n) ? Math.min(999, Math.max(0, Math.round(n))) : 0;
    });
    this.itemFilterService.setWeights(this.weights);
  }
}
