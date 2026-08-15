import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { DevPageComponent } from './dev-page.component';
import { FormsModule } from '@angular/forms';

describe('DevPageComponent', () => {
  let component: DevPageComponent;
  let fixture: ComponentFixture<DevPageComponent>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      declarations: [ DevPageComponent ],
      imports: [ FormsModule ],
      providers: [
        { provide: Router, useValue: mockRouter }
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
    const time = component.getElapsedTime();
    expect(time).toMatch(/2:0[45]/); // Allow for slight timing variations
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
});

