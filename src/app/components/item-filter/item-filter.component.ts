import {Component, OnInit} from '@angular/core';
import {ItemFilterService, Stat} from "../../services/item-filter.service";
import {SaveSlotManagerService} from "../../services/save-slot-manager.service";

@Component({
  selector: 'app-item-filter',
  templateUrl: './item-filter.component.html',
  styleUrls: ['./item-filter.component.css']
})
export class ItemFilterComponent implements OnInit {
  title = 'Item Filter Settings';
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
    this.itemFilterService.setWeights(this.weights);
  }
}
