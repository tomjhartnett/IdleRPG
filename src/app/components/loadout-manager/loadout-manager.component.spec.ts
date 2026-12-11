import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LoadoutManagerComponent } from './loadout-manager.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { GameSaveService } from '../../services/game-save.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PrestigeService } from '../../services/prestige.service';
import { ItemFilterService } from '../../services/item-filter.service';
import { addOrUpgradeSetItem } from '../../models/set-vault.model';

describe('LoadoutManagerComponent - Set Vault Integration', () => {
  let component: LoadoutManagerComponent;
  let playerService: PlayerManagementService;
  let itemGenerator: ItemGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LoadoutManagerComponent],
      providers: [
        PlayerManagementService,
        RelicManagerService,
        ItemGeneratorService,
        GameSaveService,
        CombatManagerService,
        PrestigeService,
        ItemFilterService
      ]
    });

    const fixture = TestBed.createComponent(LoadoutManagerComponent);
    component = fixture.componentInstance;
    playerService = TestBed.inject(PlayerManagementService);
    itemGenerator = TestBed.inject(ItemGeneratorService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should get vault from player service', () => {
    expect(component.vault).toBeDefined();
    expect(component.vault.sets).toBeDefined();
  });

  it('should get equipped item in slot', () => {
    const mainHand = playerService.player.inventorySet.slots.get('Main Hand');
    const equipped = component.getEquippedItem('Main Hand');
    expect(equipped).toEqual(mainHand || null);
  });

  it('should get vaulted items for slot', () => {
    // Add a set item to vault
    const item = itemGenerator.generateItem(10, 'Epic', 'Main Hand');
    item.setId = 'test_set';
    item.setName = 'Test Set';
    addOrUpgradeSetItem(playerService.setVault, item);

    const vaulted = component.getVaultedItemsForSlot('Main Hand');
    expect(vaulted.length).toBe(1);
    expect(vaulted[0].setId).toBe('test_set');
  });

  it('should swap vaulted and equipped items', () => {
    // Add a set item to vault
    const vaultedItem = itemGenerator.generateItem(15, 'Epic', 'Main Hand');
    vaultedItem.setId = 'swap_set';
    vaultedItem.setName = 'Swap Set';
    addOrUpgradeSetItem(playerService.setVault, vaultedItem);

    // Equip different item
    const equippedItem = itemGenerator.generateItem(10, 'Rare', 'Main Hand');
    equippedItem.setId = 'equipped_set';
    equippedItem.setName = 'Equipped Set';
    playerService.player.inventorySet.addItem(equippedItem);

    // Swap
    component.swapItem('swap_set', 'Main Hand');

    // Verify swap occurred
    const newEquipped = component.getEquippedItem('Main Hand');
    expect(newEquipped?.setId).toBe('swap_set');
  });

  it('should identify equipped items', () => {
    const item = itemGenerator.generateItem(10, 'Epic', 'Main Hand');
    item.setId = 'check_set';
    playerService.player.inventorySet.addItem(item);

    const isEquipped = component.isEquipped('check_set', 'Main Hand');
    expect(isEquipped).toBe(true);

    const notEquipped = component.isEquipped('other_set', 'Main Hand');
    expect(notEquipped).toBe(false);
  });

  it('should get active set bonuses', () => {
    // This will depend on what's equipped
    const bonuses = component.getActiveSetBonuses();
    expect(Array.isArray(bonuses)).toBe(true);
  });

  it('should count total vaulted items', () => {
    const initialCount = component.getTotalVaultedItems();

    // Add items
    const item1 = itemGenerator.generateItem(10, 'Epic', 'Head');
    item1.setId = 'count_set';
    addOrUpgradeSetItem(playerService.setVault, item1);

    const item2 = itemGenerator.generateItem(10, 'Epic', 'Chest');
    item2.setId = 'count_set';
    addOrUpgradeSetItem(playerService.setVault, item2);

    const newCount = component.getTotalVaultedItems();
    expect(newCount).toBe(initialCount + 2);
  });
});

@Component({
  template: `<app-loadout-manager></app-loadout-manager>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class StaleCheckHostComponent {}

describe('LoadoutManagerComponent - OnPush refresh', () => {
  it('redraws when the vault changes through the service', () => {
    TestBed.configureTestingModule({
      declarations: [LoadoutManagerComponent, StaleCheckHostComponent],
      providers: [PlayerManagementService, RelicManagerService, ItemGeneratorService, GameSaveService,
        CombatManagerService, PrestigeService, ItemFilterService]
    });
    const fixture = TestBed.createComponent(StaleCheckHostComponent);
    const playerService = TestBed.inject(PlayerManagementService);
    const itemGenerator = TestBed.inject(ItemGeneratorService);
    fixture.detectChanges();
    const before = fixture.nativeElement.textContent as string;
    expect(before).not.toContain('Stale Check Set');

    const item = itemGenerator.generateItem(12, 'Epic', 'Main Hand');
    item.setId = 'stale_set';
    item.setName = 'Stale Check Set';
    addOrUpgradeSetItem(playerService.setVault, item);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(item.name);
  });
});

