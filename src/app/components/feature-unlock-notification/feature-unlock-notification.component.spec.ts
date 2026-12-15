import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { FeatureUnlockNotificationComponent } from './feature-unlock-notification.component';
import { FeatureUnlockService, FeatureUnlockLevel } from '../../services/feature-unlock.service';
import { MatIconModule } from '@angular/material/icon';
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
      imports: [ MatIconModule ], // as app.module.ts: no MatButtonModule, or the button sizes differ from the game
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

  const make = (feature: any) => ({ feature, level: 1, name: 'X', description: 'd', icon: 'star' });
  const cases: [string, string][] = [['bestiary', 'bestiary'], ['relics', 'relics'], ['skills', 'skills'], ['smithing', 'smithing'],
    ['research', 'research'], ['prestige', 'prestige'], ['setMastery', 'sets'], ['awakening', 'relics'], ['paragon', 'prestige']];
  cases.forEach(([feature, page]) => {
    it('Open on ' + feature + ' emits ' + page + ' and dismisses', fakeAsync(() => {
      const emitted: string[] = [];
      component.navigate.subscribe((p: string) => emitted.push(p));
      unlockSubject.next(make(feature));
      tick();
      fixture.detectChanges();
      const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.open-button');
      expect(btn).toBeTruthy();
      btn.click();
      fixture.detectChanges();
      expect(emitted).toEqual([page]);
      expect(component.recentlyUnlocked).toBeNull();
      expect(featureUnlockServiceSpy.markDismissed).toHaveBeenCalled();
      flush();
    }));
  });

  it('shows no Open button for a feature without a page', fakeAsync(() => {
    unlockSubject.next(make('unknownThing'));
    tick();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.unlock-notification')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.open-button')).toBeNull();
    flush();
  }));

  it('Open and close buttons are at least 44 px in both directions', fakeAsync(() => {
    unlockSubject.next(make('bestiary'));
    tick();
    fixture.detectChanges();
    const open: HTMLElement = fixture.nativeElement.querySelector('.open-button');
    const close: HTMLElement = fixture.nativeElement.querySelector('.dismiss-button');
    expect(open).toBeTruthy();
    expect(close).toBeTruthy();
    [open, close].forEach(el => {
      const r = el.getBoundingClientRect();
      expect(r.width).toBeGreaterThanOrEqual(44);
      expect(r.height).toBeGreaterThanOrEqual(44);
    });
    flush();
  }));

  it('no element of the toast has an infinite animation', fakeAsync(() => {
    unlockSubject.next(make('bestiary'));
    tick();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement.querySelector('.unlock-notification');
    expect(root).toBeTruthy();
    const all: Element[] = [root, ...Array.from(root.querySelectorAll('*'))];
    expect(all.length).toBeGreaterThan(5);
    all.forEach(el => {
      const counts = getComputedStyle(el).animationIterationCount.split(',').map(c => c.trim());
      counts.forEach(c => expect(c).not.toBe('infinite'));
    });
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
