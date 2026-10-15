import { TestBed } from '@angular/core/testing';
import { SaveSlotManagerService } from './save-slot-manager.service';

describe('SaveSlotManagerService settings', () => {
  const KEY = 'idleRpg_settings';

  afterEach(() => localStorage.removeItem(KEY));

  function load(): SaveSlotManagerService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    return TestBed.inject(SaveSlotManagerService);
  }

  function itemFilter(service: SaveSlotManagerService) {
    let settings: any;
    service.getSettings().subscribe(s => settings = s).unsubscribe();
    return settings.itemFilter;
  }

  it('turns loot filtering and auto-equip on by default', () => {
    localStorage.removeItem(KEY);
    const filter = itemFilter(load());
    expect(filter.isFiltering).toBeTrue();
    expect(filter.onlyUpgrades).toBeTrue();
  });

  it('migrates pre-v2 settings that stored filtering off, so the game does not stop at every drop', () => {
    localStorage.setItem(KEY, JSON.stringify({ itemFilter: { isFiltering: false, onlyUpgrades: false } }));
    const filter = itemFilter(load());
    expect(filter.isFiltering).toBeTrue();
    expect(filter.onlyUpgrades).toBeTrue();
  });

  it('ignores the old fastMode key: fast mode loads off', () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, fastMode: true }));
    let settings: any;
    load().getSettings().subscribe(s => settings = s).unsubscribe();
    expect(settings.fastModeOn).toBeFalse();
    expect(settings.fastMode).toBeUndefined();
  });

  it('keeps a v2 player choice to turn filtering off', () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, itemFilter: { isFiltering: false, onlyUpgrades: false } }));
    const filter = itemFilter(load());
    expect(filter.isFiltering).toBeFalse();
  });
});
