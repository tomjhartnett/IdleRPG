import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { FeatureUnlockService, FeatureUnlockLevel } from '../../services/feature-unlock.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-feature-unlock-notification',
    templateUrl: './feature-unlock-notification.component.html',
    styleUrls: ['./feature-unlock-notification.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class FeatureUnlockNotificationComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  recentlyUnlocked: FeatureUnlockLevel | null = null;

  constructor(private featureUnlockService: FeatureUnlockService) {}

  ngOnInit(): void {
    this.featureUnlockService.getRecentlyUnlocked().pipe(
      takeUntil(this.destroy$)
    ).subscribe(unlock => {
      this.recentlyUnlocked = unlock;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  dismiss(): void {
    this.recentlyUnlocked = null;
    this.featureUnlockService.markDismissed();
  }
}

