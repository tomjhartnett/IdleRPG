import { Component, EventEmitter, Output, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FeatureUnlockService, FeatureUnlockLevel } from '../../services/feature-unlock.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

/** fu-297: in-game page opened by each unlock (AppComponent page names; the router has no feature routes). */
export const UNLOCK_PAGES: Partial<Record<string, string>> = {
  bestiary: 'bestiary', relics: 'relics', skills: 'skills', smithing: 'smithing', research: 'research',
  prestige: 'prestige', setMastery: 'sets', awakening: 'relics', paragon: 'prestige'
};

@Component({
    selector: 'app-feature-unlock-notification',
    templateUrl: './feature-unlock-notification.component.html',
    styleUrls: ['./feature-unlock-notification.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class FeatureUnlockNotificationComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  /** Emits the page name to open (wired to AppComponent.goToPage). */
  @Output() navigate = new EventEmitter<string>();
  recentlyUnlocked: FeatureUnlockLevel | null = null;

  get openPage(): string | null {
    return this.recentlyUnlocked ? UNLOCK_PAGES[this.recentlyUnlocked.feature] ?? null : null;
  }

  open(): void {
    const page = this.openPage;
    if (!page) return;
    this.navigate.emit(page);
    this.dismiss();
  }

  constructor(private featureUnlockService: FeatureUnlockService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.featureUnlockService.getRecentlyUnlocked().pipe(
      takeUntil(this.destroy$)
    ).subscribe(unlock => {
      this.recentlyUnlocked = unlock;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  dismiss(): void {
    this.recentlyUnlocked = null;
    this.cdr.markForCheck();
    this.featureUnlockService.markDismissed();
  }
}

