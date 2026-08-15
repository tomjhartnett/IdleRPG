import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface FeatureUnlocks {
  smithing: boolean;
  relics: boolean;
  bestiary: boolean;
  research: boolean;
  sets: boolean;
  prestige: boolean;
}

export interface FeatureUnlockLevel {
  feature: keyof FeatureUnlocks;
  level: number;
  name: string;
  description: string;
  icon: string;
}

@Injectable({
  providedIn: 'root'
})
export class FeatureUnlockService implements OnDestroy {
  /** Pending notification-dismiss timers, cleared on destroy so specs terminate. */
  private pendingTimers = new Set<any>();

  ngOnDestroy(): void {
    this.pendingTimers.forEach(t => clearTimeout(t));
    this.pendingTimers.clear();
  }

  private readonly UNLOCK_LEVELS: FeatureUnlockLevel[] = [
    { feature: 'smithing', level: 5, name: 'Smithing', description: 'Upgrade your gear!', icon: 'construction' },
    { feature: 'relics', level: 10, name: 'Relics', description: 'Powerful passive bonuses', icon: 'auto_awesome' },
    { feature: 'bestiary', level: 15, name: 'Bestiary', description: 'Track your monster kills', icon: 'menu_book' },
    { feature: 'research', level: 20, name: 'Research', description: 'Permanent upgrades', icon: 'science' },
    { feature: 'sets', level: 25, name: 'Item Sets', description: 'Collect powerful set pieces', icon: 'diamond' },
    { feature: 'prestige', level: 50, name: 'Prestige', description: 'Ultimate power awaits!', icon: 'stars' }
  ];

  private unlocksSubject = new BehaviorSubject<FeatureUnlocks>(this.getDefaultUnlocks());
  private recentlyUnlockedSubject = new BehaviorSubject<FeatureUnlockLevel | null>(null);

  constructor() {
    this.loadUnlocks();
  }

  getUnlocks(): Observable<FeatureUnlocks> {
    return this.unlocksSubject.asObservable();
  }

  getRecentlyUnlocked(): Observable<FeatureUnlockLevel | null> {
    return this.recentlyUnlockedSubject.asObservable();
  }

  isUnlocked(feature: keyof FeatureUnlocks): boolean {
    return this.unlocksSubject.value[feature];
  }

  getUnlockLevel(feature: keyof FeatureUnlocks): number {
    const unlock = this.UNLOCK_LEVELS.find(u => u.feature === feature);
    return unlock ? unlock.level : 1;
  }

  getFeatureInfo(feature: keyof FeatureUnlocks): FeatureUnlockLevel | undefined {
    return this.UNLOCK_LEVELS.find(u => u.feature === feature);
  }

  checkAndUnlock(currentLevel: number): void {
    const unlocks = this.unlocksSubject.value;
    let anyUnlocked = false;

    for (const unlock of this.UNLOCK_LEVELS) {
      if (!unlocks[unlock.feature] && currentLevel >= unlock.level) {
        console.log(`🔓 Feature unlocked: ${unlock.name} at level ${currentLevel}`);
        unlocks[unlock.feature] = true;
        this.recentlyUnlockedSubject.next(unlock);
        anyUnlocked = true;

        // Clear the notification after 5 seconds
        const timer = setTimeout(() => {
          this.pendingTimers.delete(timer);
          if (this.recentlyUnlockedSubject.value?.feature === unlock.feature) {
            this.recentlyUnlockedSubject.next(null);
          }
        }, 5000);
        this.pendingTimers.add(timer);
      }
    }

    if (anyUnlocked) {
      this.unlocksSubject.next(unlocks);
      this.saveUnlocks();
    }
  }

  unlockAll(): void {
    const unlocks: FeatureUnlocks = {
      smithing: true,
      relics: true,
      bestiary: true,
      research: true,
      sets: true,
      prestige: true
    };
    this.unlocksSubject.next(unlocks);
    this.saveUnlocks();
  }

  resetUnlocks(): void {
    this.unlocksSubject.next(this.getDefaultUnlocks());
    this.recentlyUnlockedSubject.next(null);
    this.saveUnlocks();
  }

  private getDefaultUnlocks(): FeatureUnlocks {
    return {
      smithing: false,
      relics: false,
      bestiary: false,
      research: false,
      sets: false,
      prestige: false
    };
  }

  /**
   * Unlocks are persisted as part of the per-slot save payload (see GameSaveService),
   * not in a global localStorage key - otherwise a new character would start with
   * the previous character's features already unlocked.
   */
  private loadUnlocks(): void {
    // Intentionally empty: state arrives via loadSaveData() when a slot loads.
  }

  private saveUnlocks(): void {
    // Intentionally empty: state is written by the slot autosave.
  }

  // Get save/load data
  getSaveData(): FeatureUnlocks {
    return { ...this.unlocksSubject.value };
  }

  loadSaveData(data: FeatureUnlocks): void {
    this.unlocksSubject.next(data);
    this.saveUnlocks();
  }
}

