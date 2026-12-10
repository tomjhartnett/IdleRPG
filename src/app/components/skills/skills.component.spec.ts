import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { SkillsComponent } from './skills.component';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { PlayerManagementService } from '../../services/player-management.service';

describe('SkillsComponent', () => {
  let component: SkillsComponent;
  let fixture: ComponentFixture<SkillsComponent>;
  let pms: PlayerManagementService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SkillsComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    pms = TestBed.inject(PlayerManagementService);
    pms.selectClass('rogue');
    pms.player.level = 12;
    fixture = TestBed.createComponent(SkillsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists only the class skills plus the universal ones', () => {
    const ids = component.skills.map(r => r.def.id);
    expect(ids).toEqual(['backstab', 'poison_blade', 'evasive_maneuvers', 'keen_eye', 'shadowstep', 'healing_touch', 'smite']);
    expect(fixture.nativeElement.textContent).toContain('Backstab');
    expect(fixture.nativeElement.textContent).not.toContain('Fireball');
  });

  it('shows unlock levels for locked skills', () => {
    const shadow = component.skills.find(r => r.def.id === 'shadowstep')!;
    expect(shadow.locked).toBeTrue();
    expect(shadow.rank).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Unlocks at level 30');
  });

  it('shows a service-side change under OnPush without a manual refresh', fakeAsync(() => {
    // Fresh fixture inside fakeAsync so the component's refresh timer is virtual; no detectChanges after the first.
    fixture = TestBed.createComponent(SkillsComponent);
    fixture.detectChanges();
    pms.player.skillPoints = 0;
    tick(300);
    expect(fixture.nativeElement.querySelector('.skill-header strong').textContent).toBe('0');
    pms.player.skillPoints += 3;
    tick(300);
    expect(fixture.nativeElement.querySelector('.skill-header strong').textContent).toBe('3');
    discardPeriodicTasks();
  }));

  it('spends a point to raise a skill', () => {
    pms.player.skillPoints = 2;
    fixture.detectChanges();
    expect(component.skills.find(r => r.def.id === 'backstab')!.rank).toBe(1);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.add-point');
    button.click();
    fixture.detectChanges();
    expect(pms.player.skillRank('backstab')).toBe(2);
    expect(pms.player.skillPoints).toBe(1);
  });

  it('cannot raise a locked skill or go past rank 10', () => {
    pms.player.skillPoints = 50; // ranks 1->10 cost 1 + 2 + ... + 9 = 45
    expect(pms.spendSkillPoint('shadowstep')).toBeFalse();
    for (let i = 0; i < 15; i++) pms.spendSkillPoint('backstab');
    expect(pms.player.skillRank('backstab')).toBe(10);
    expect(pms.player.skillPoints).toBe(5);
  });

  it('charges gold to reset skills (no free refund)', () => {
    pms.player.skillPoints = 3;
    pms.spendSkillPoint('backstab');
    pms.spendSkillPoint('backstab');
    pms.gold = 0;
    expect(component.canRespec).toBeFalse();
    pms.gold = component.respecCost;
    component.respec(); // first click arms (CRAFT-11)
    expect(pms.gold).toBe(component.respecCost);
    component.respec();
    expect(pms.gold).toBe(0);
    expect(pms.player.skillPoints).toBe(3);
    expect(pms.player.skillRank('backstab')).toBe(1);
  });

  it('builds a tooltip skill on hover', () => {
    component.setHoverSkill(component.skills[0]);
    expect(pms._hoverSkill.name).toBe('Backstab');
    expect(pms.showSkillTooltip).toBeTrue();
  });

  it('shows a title, spent points and the earning rule', () => {
    const t = fixture.nativeElement.textContent;
    expect(t).toContain('Skills');
    expect(t).toContain('spent:');
    expect(t).toContain('highest level ever reached');
  });

  it('cancel disarms the reset confirmation', () => {
    component.respec();
    component.cancelRespec();
    expect(component.confirmingRespec).toBeFalse();
  });
});
