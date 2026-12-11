import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ResearchBankComponent } from './research-bank.component';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { PlayerManagementService } from '../../services/player-management.service';
import { createAudioServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';

@Component({
  template: `<app-research-bank></app-research-bank>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class ResearchBankHostComponent {}

describe('ResearchBankComponent', () => {
  let component: ResearchBankComponent;
  let fixture: ComponentFixture<ResearchBankComponent>;
  let playerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    const playerSpy = createPlayerManagementServiceMock([
      'awardResearchCredits',
      'purchaseResearchUpgrade',
      'getResearchUpgradeCost',
      'isResearchMaxed'
    ], {
      researchCredits: 100,
      researchUpgrades: {
        combatMastery: 1,
        defensiveTraining: 2,
        treasureHunter: 0,
        quickLearner: 1,
        exp: 0
      }
    });

    await TestBed.configureTestingModule({
      declarations: [ ResearchBankComponent, CompactNumberPipe, ResearchBankHostComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: playerSpy }
      ]
    })
    .compileComponents();

    playerService = TestBed.inject(PlayerManagementService) as jasmine.SpyObj<PlayerManagementService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ResearchBankComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have upgrade bonuses defined', () => {
    expect(component.upgrades).toBeDefined();
    const upgradeKeys = Object.keys(component.upgrades);
    expect(upgradeKeys.length).toBeGreaterThan(0);
  });

  it('should calculate upgrade bonus', () => {
    const bonus = component.getUpgradeBonus('combatMastery');
    expect(bonus).toBeGreaterThanOrEqual(0);
  });

  it('uses one name for the currency and previews the next level', () => {
    fixture.detectChanges();
    const t = fixture.nativeElement.textContent;
    expect(t).toContain('Research credits');
    expect(t).not.toContain('Kill Credits');
    expect(component.getNextBonus('combatMastery')).toBe(10);
    expect(component.getNextBonus('treasureHunter')).toBe(10);
  });

  it('title shows the research image icon and no emoji', () => {
    const header: HTMLElement = fixture.nativeElement.querySelector('.card-header');
    const img = header.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toMatch(/cur_research\.webp$/);
    expect(img.getAttribute('alt')).toBe('');
    expect(header.textContent).toContain('Research Bank');
    expect(header.textContent).not.toContain('\u{1F52C}');
  });

  it('purchase cue fires only on success', () => {
    const audio = createAudioServiceMock(['cue']);
    (component as any).audio = audio;
    playerService.purchaseResearchUpgrade.and.returnValue(false);
    component.purchaseUpgrade('combatMastery');
    expect(audio.cue).not.toHaveBeenCalled();
    playerService.purchaseResearchUpgrade.and.returnValue(true);
    component.purchaseUpgrade('combatMastery');
    expect(audio.cue).toHaveBeenCalledWith('purchase');
  });

  it('gives feedback on purchase success and failure', () => {
    playerService.purchaseResearchUpgrade.and.returnValue(true);
    component.purchaseUpgrade('combatMastery');
    expect(component.feedback).toContain('Combat Mastery');
    expect(component.feedbackOk).toBeTrue();
    playerService.purchaseResearchUpgrade.and.returnValue(false);
    component.purchaseUpgrade('combatMastery');
    expect(component.feedbackOk).toBeFalse();
  });

  it('explains why an upgrade is disabled', () => {
    playerService.getResearchUpgradeCost.and.returnValue(150);
    expect(component.disabledReason('combatMastery')).toContain('50 more');
  });

  it('re-renders under OnPush when levels change through the service', () => {
    // The OnPush component sits under an Eager host, so host.detectChanges() only redraws it if it was marked.
    const host = TestBed.createComponent(ResearchBankHostComponent);
    host.detectChanges();
    expect(host.nativeElement.textContent).toContain('Level: 1 / 10');
    // createSpyObj properties are getter spies whose setter does not store, so plain assignment never
    // reaches the view; change what the getter returns, as the real service's field would.
    const current = (playerService as any).researchUpgrades;
    (Object.getOwnPropertyDescriptor(playerService, 'researchUpgrades')!.get as jasmine.Spy).and.returnValue({ ...current, combatMastery: 4 });
    host.detectChanges();
    expect(host.nativeElement.textContent).toContain('Level: 4 / 10');
  });
});
