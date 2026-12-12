import { ChangeDetectionStrategy, Component, DOCUMENT } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Router } from '@angular/router';
import { fixedClock } from '../../testing/fixed-clock';
import { createCombatManagerServiceMock } from '../../testing/mock-services';
import { DevPageComponent } from './dev-page.component';
import { CombatManagerService } from '../../services/combat-manager.service';
import { FormsModule } from '@angular/forms';

// The dev page is OnPush. A root fixture's detectChanges always redraws, so the stale-value specs wrap it in an
// Eager host: only the page's own markForCheck calls in runTests can redraw it.
@Component({ selector: 'app-dev-page-host', standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '<app-dev-page></app-dev-page>' })
class DevPageHostComponent {}

describe('DevPageComponent', () => {
  let component: DevPageComponent;
  let fixture: ComponentFixture<DevPageComponent>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockCombat: jasmine.SpyObj<CombatManagerService>;

  beforeEach(() => fixedClock.install());
  afterEach(() => fixedClock.uninstall());

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockCombat = createCombatManagerServiceMock(['setSpeed']);

    await TestBed.configureTestingModule({
      declarations: [ DevPageComponent, DevPageHostComponent ],
      imports: [ FormsModule ],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: CombatManagerService, useValue: mockCombat }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DevPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default config', () => {
    expect(component.config.targetLevel).toBe(200);
    expect(component.config.headlessMode).toBe(true);
    expect(component.config.testWarrior).toBe(true);
    expect(component.config.testRogue).toBe(true);
    expect(component.config.testMage).toBe(true);
  });

  it('should randomize seed', () => {
    const oldSeed = component.config.rngSeed;
    component.randomizeSeed();
    expect(component.config.rngSeed).not.toBe(oldSeed);
  });

  it('should navigate to menu', () => {
    component.returnToMenu();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/menu']);
  });

  it('should calculate progress percentage', () => {
    component.currentProgress.set('warrior', 100);
    component.config.targetLevel = 200;
    expect(component.getProgressPercentage('warrior')).toBe(50);
  });

  it('should format elapsed time', () => {
    component.startTime = Date.now() - 125000; // 2:05 elapsed
    component.isRunning = true;
    expect(component.getElapsedTime()).toMatch(/^2:05$/);
  });

  it('downloads the markdown report through the injected document', () => {
    const link: any = { href: '', download: '', click: jasmine.createSpy('click') };
    spyOn(TestBed.inject(DOCUMENT), 'createElement').and.returnValue(link);
    spyOn(URL, 'createObjectURL').and.returnValue('blob:x');
    spyOn(URL, 'revokeObjectURL');
    component.downloadMarkdownReport();
    expect(link.click).toHaveBeenCalled();
    expect(link.download.startsWith('balance_report_')).toBeTrue();
  });

  it('should generate markdown report', () => {
    component.results = [{
      className: 'warrior',
      timeElapsed: 45.2,
      targetLevel: 200,
      finalLevel: 200,
      highestLevel: 200,
      totalKills: 2000,
      killRate: 44.25,
      averageDPS: 450,
      deathCount: 0,
      rebirths: 3,
      goldEarned: 12000,
      finalStats: {
        strength: 100,
        agility: 50,
        intellect: 50,
        stamina: 60,
        spirit: 40
      },
      gearDistribution: {
        'Common': 10,
        'Uncommon': 8,
        'Rare': 5
      },
      skillPoints: 40,
      relicLevels: [10, 8, 5],
      warnings: [],
      computeMs: 12
    }];

    const markdown = component.generateMarkdownReport();
    expect(markdown).toContain('# Balance Test Report');
    expect(markdown).toContain('warrior');
    expect(markdown).toContain('45.2');
  });

  it('turbo button sets 1000x as a dev speed, reset returns to 1x', () => {
    fixture.nativeElement.querySelector('.turbo-on').click();
    expect(mockCombat.setSpeed).toHaveBeenCalledWith(1000, { dev: true });
    fixture.nativeElement.querySelector('.turbo-off').click();
    expect(mockCombat.setSpeed).toHaveBeenCalledWith(1);
  });

  describe('OnPush refresh (Eager host)', () => {
    let host: ComponentFixture<DevPageHostComponent>;
    let page: DevPageComponent;
    beforeEach(() => {
      host = TestBed.createComponent(DevPageHostComponent);
      host.detectChanges();
      page = host.debugElement.children[0].componentInstance;
      page.config.targetLevel = 3;
      page.config.testRogue = false;
      page.config.testMage = false;
    });
    afterEach(() => host.destroy());

    it('shows the pause button while a run is in progress (markForCheck per class)', async () => {
      expect(host.nativeElement.querySelector('.btn-warning:not(.turbo-on)')).toBeNull();
      const run = page.runTests();
      host.detectChanges();
      expect(host.nativeElement.querySelector('.btn-warning:not(.turbo-on)')).not.toBeNull();
      await run;
    });

    it('shows the results and the Run button again when the run finishes', async () => {
      await page.runTests();
      host.detectChanges();
      expect(host.nativeElement.querySelector('.results-table')).not.toBeNull();
      expect(host.nativeElement.querySelector('.btn-primary')).not.toBeNull();
      expect(host.nativeElement.querySelector('.btn-warning:not(.turbo-on)')).toBeNull();
    });
  });
});
