import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export type EncounterTier = 'Weak' | 'Standard' | 'Strong' | 'Elite' | 'Nemesis';

export type GameEvent =
  | { type: 'kill'; monsterLevel: number; rarity: string; tier: EncounterTier | null; affixes: string[]; zoneId: string; isBoss: boolean }
  | { type: 'death' }
  | { type: 'levelUp'; level: number }
  | { type: 'bossClear'; level: number; firstClear: boolean }
  | { type: 'rebirth'; reforgeRank: number }
  | { type: 'reinforce'; newLevel: number }
  | { type: 'setPieceGained'; setId: string }
  | { type: 'researchPurchased'; key: string; level: number }
  | { type: 'relicAscended'; id: string }
  | { type: 'loot'; item: LootItemInfo; outcome: LootOutcome; upgradeDelta?: number };

export type LootOutcome = 'equipped' | 'discarded' | 'absorbed' | 'vaulted' | 'pending';

export interface LootItemInfo {
  name: string;
  rarity: string;
  level: number;
  slot: string;
  setId?: string;
  iconPath: string;
}

/** Typed event bus. The engine emits; retention services subscribe. */
@Injectable({ providedIn: 'root' })
export class GameEventsService {
  private subject = new Subject<GameEvent>();
  readonly events$: Observable<GameEvent> = this.subject.asObservable();

  emit(e: GameEvent): void {
    this.subject.next(e);
  }
}
