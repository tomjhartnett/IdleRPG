import { TestBed } from '@angular/core/testing';
import { PlayerManagementService } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { BonusAggregatorService } from './bonus-aggregator.service';

describe('PlayerManagementService relic bonuses', () => {
  let service: PlayerManagementService;
  let relics: RelicManagerService;
  let gen: ItemGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PlayerManagementService, ItemGeneratorService, RelicManagerService]
    });
    service = TestBed.inject(PlayerManagementService);
    relics = TestBed.inject(RelicManagerService);
    gen = TestBed.inject(ItemGeneratorService);
  });

  it('counts an equipped relic once when a new highest reforge rank fires changed$', () => {
    relics.equipRelic('r1');
    const weapon = gen.generateItem(5, 'Common', 'Main Hand');
    weapon.reforgeRank = 3;
    service.player.inventorySet.slots.set('Main Hand', weapon);

    service.updateAllBonuses();

    const expected = new BonusAggregatorService().relicBonuses(relics.getActiveRelics());
    expect(Object.keys(expected).length).toBeGreaterThan(0);
    expect(service.player.relicBonuses).toEqual(expected);
  });
});
