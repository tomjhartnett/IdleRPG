import { TestBed } from '@angular/core/testing';
import { SmithingComponent } from './smithing.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { PrestigeService } from '../../services/prestige.service';
import { TutorialService } from '../../services/tutorial.service';
import { createTutorialServiceMock } from '../../testing/tutorial-service.mock';

describe('SmithingComponent purchase integrity', () => {
  let component: SmithingComponent;
  let players: PlayerManagementService;
  let gen: ItemGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    players = TestBed.inject(PlayerManagementService);
    gen = TestBed.inject(ItemGeneratorService);
    component = new SmithingComponent(players, TestBed.inject(PrestigeService));
  });

  it('upgrades and charges for the item now in the selected slot, not a stale copy', () => {
    const first = gen.generateItem(5, 'Common', 'Head');
    players.player.inventorySet.addItem(first);
    component.selectItem(first);

    // The slot's item changes while selected (auto-equip, set rescale, swap).
    const replacement = gen.generateItem(40, 'Common', 'Head');
    replacement.reinforceLevel = 0;
    players.player.inventorySet.slots.set('Head', replacement);

    const cost = component.getUpgradeCost(replacement);
    players.gold = cost;
    expect(component.upgradeSelectedItemBy(1)).toBe(1);
    expect(replacement.reinforceLevel).toBe(1);
    expect(players.gold).toBe(0);
  });

  it('prices a set piece at the highest level it has reached, not its scaled-down level', () => {
    const vaulted = gen.generateSetItem(80, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    players.setVault.sets['berserker_rage'] = { Head: vaulted };
    const lowCopy = gen.generateSetItem(1, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    const level80 = gen.generateSetItem(80, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    expect(component.getUpgradeCost(lowCopy)).toBe(component.getUpgradeCost(level80));
  });
});
