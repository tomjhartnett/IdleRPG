import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FeatureUnlockService, FeatureUnlockLevel } from '../../services/feature-unlock.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-feature-unlock-notification',
    templateUrl: './feature-unlock-notification.component.html',
    styleUrls: ['./feature-unlock-notification.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class FeatureUnlockNotificationComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  recentlyUnlocked: FeatureUnlockLevel | null = null;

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

