// Shared typed spec builders (TEST-7). Use these instead of per-spec createSpyObj blocks and `as any` casts.
import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from '../services/combat-manager.service';
import { ItemFilterService } from '../services/item-filter.service';
import { PlayerManagementService } from '../services/player-management.service';
import { PrestigeService, ParagonStat } from '../services/prestige.service';
import { TutorialService } from '../services/tutorial.service';
import { createTutorialServiceMock } from './tutorial-service.mock';

/** Typed stand-in for PrestigeService as the prestige page and other consumers read it. */
export type PrestigeStub = jasmine.SpyObj<PrestigeService> & {
  paragonLevel: number;
  paragonPoints: number;
  paragonXp: number;
  paragonXpToNext: number;
  allTiersBought: boolean;
};

export function buildPrestigeStub(state: Partial<{
  paragonLevel: number; paragonPoints: number; paragonXp: number; paragonXpToNext: number;
  allTiersBought: boolean; totalXp: number; availableXp: number; paragonSpent: Partial<Record<ParagonStat, number>>;
}> = {}): PrestigeStub {
  const spy = jasmine.createSpyObj<PrestigeService>('PrestigeService', [
    'getTotalPrestigeXP', 'getAvailableXP', 'calculatePrestigeBonuses', 'getSelectedOptions', 'getRefundFor',
    'paragonPointsSpent', 'getParagonStat'
  ]);
  const spent = state.paragonSpent ?? {};
  spy.getTotalPrestigeXP.and.returnValue(state.totalXp ?? 0);
  spy.getAvailableXP.and.returnValue(state.availableXp ?? 0);
  spy.calculatePrestigeBonuses.and.returnValue({} as ReturnType<PrestigeService['calculatePrestigeBonuses']>);
  spy.getSelectedOptions.and.returnValue([]);
  spy.getRefundFor.and.returnValue(0);
  spy.paragonPointsSpent.and.callFake(() => Object.values(spent).reduce((a, b) => a + (b ?? 0), 0));
  spy.getParagonStat.and.callFake((id: ParagonStat) => spent[id] ?? 0);
  return Object.assign(spy, {
    paragonLevel: state.paragonLevel ?? 0,
    paragonPoints: state.paragonPoints ?? 0,
    paragonXp: state.paragonXp ?? 0,
    paragonXpToNext: state.paragonXpToNext ?? 500,
    allTiersBought: state.allTiersBought ?? false
  }) as PrestigeStub;
}

export interface CombatSetup {
  combat: CombatManagerService;
  players: PlayerManagementService;
  prestige: PrestigeService;
}

/**
 * Configures TestBed with a tutorial mock, injects the real combat manager with its loop stopped and
 * gear filtering off (so auto-equip does not shift XP between fights). Caller must call combat.destroy() in afterEach.
 */
export function setupCombatManager(): CombatSetup {
  TestBed.configureTestingModule({
    providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
  });
  const combat = TestBed.inject(CombatManagerService);
  combat.stopLoop();
  const filter = TestBed.inject(ItemFilterService);
  filter._isFiltering = false;
  filter._isAutoEquiping = false;
  return { combat, players: TestBed.inject(PlayerManagementService), prestige: TestBed.inject(PrestigeService) };
}

/** Real player from the injected PlayerManagementService with optional state applied. */
export function buildPlayerState(
  players: PlayerManagementService,
  state: { hpFraction?: number; currentHp?: number } = {}
): PlayerManagementService['player'] {
  const p = players.player;
  if (state.currentHp !== undefined) p.currentHp = state.currentHp;
  else if (state.hpFraction !== undefined) p.currentHp = Math.max(0, Math.floor(p.maxHp * state.hpFraction));
  return p;
}
