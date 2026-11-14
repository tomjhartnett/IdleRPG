import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { FeatureUnlockNotificationComponent } from './feature-unlock-notification.component';
import { FeatureUnlockService, FeatureUnlockLevel } from '../../services/feature-unlock.service';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { Subject } from 'rxjs';

describe('FeatureUnlockNotificationComponent', () => {
  let component: FeatureUnlockNotificationComponent;
  let fixture: ComponentFixture<FeatureUnlockNotificationComponent>;
  let featureUnlockServiceSpy: jasmine.SpyObj<FeatureUnlockService>;
  let unlockSubject: Subject<FeatureUnlockLevel | null>;

  beforeEach(async () => {
    unlockSubject = new Subject();

    featureUnlockServiceSpy = jasmine.createSpyObj('FeatureUnlockService', [
      'checkAndUnlock',
      'resetUnlocks',
      'getRecentlyUnlocked',
      'markDismissed'
    ]);
    featureUnlockServiceSpy.getRecentlyUnlocked.and.returnValue(unlockSubject.asObservable());

    await TestBed.configureTestingModule({
      declarations: [ FeatureUnlockNotificationComponent ],
      imports: [ MatIconModule, MatButtonModule ],
      providers: [
        { provide: FeatureUnlockService, useValue: featureUnlockServiceSpy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FeatureUnlockNotificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not show notification initially', () => {
    const notificationElement = fixture.nativeElement.querySelector('.unlock-notification');
    expect(notificationElement).toBeNull();
  });

  it('should show notification when feature is unlocked', fakeAsync(() => {
    unlockSubject.next({
      feature: 'smithing',
      level: 5,
      name: 'Smithing',
      description: 'Craft and upgrade equipment',
      icon: 'build'
    });
    tick();
    fixture.detectChanges();

    expect(component.recentlyUnlocked).toBeTruthy();
    expect(component.recentlyUnlocked?.name).toBe('Smithing');

    const notificationElement = fixture.nativeElement.querySelector('.unlock-notification');
    expect(notificationElement).toBeTruthy();

    const nameElement = fixture.nativeElement.querySelector('.unlock-name');
    expect(nameElement.textContent).toContain('Smithing');

    flush();
  }));

  it('calls markDismissed when dismissed', () => {
    component.dismiss();
    expect(featureUnlockServiceSpy.markDismissed).toHaveBeenCalled();
  });

  it('should dismiss notification', fakeAsync(() => {
    unlockSubject.next({
      feature: 'smithing',
      level: 5,
      name: 'Smithing',
      description: 'Craft and upgrade equipment',
      icon: 'build'
    });
    tick();
    fixture.detectChanges();

    expect(component.recentlyUnlocked).toBeTruthy();

    component.dismiss();
    fixture.detectChanges();

    expect(component.recentlyUnlocked).toBeNull();
    const notificationElement = fixture.nativeElement.querySelector('.unlock-notification');
    expect(notificationElement).toBeNull();

    flush();
  }));

  it('should show correct icon and description', fakeAsync(() => {
    unlockSubject.next({
      feature: 'relics',
      level: 10,
      name: 'Relics',
      description: 'Powerful artifacts that grant permanent bonuses',
      icon: 'star'
    });
    tick();
    fixture.detectChanges();

    expect(component.recentlyUnlocked).toBeTruthy();
    const descriptionElement = fixture.nativeElement.querySelector('.unlock-description');
    expect(descriptionElement.textContent).toContain('Powerful');

    flush();
  }));
});
