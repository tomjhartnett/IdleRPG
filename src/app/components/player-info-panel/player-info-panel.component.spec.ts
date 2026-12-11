import { Component, Input, NO_ERRORS_SCHEMA, SimpleChange, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PlayerInfoPanelComponent } from './player-info-panel.component';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { RarityColorPipe, RarityLabelPipe } from '../../pipes/rarity.pipes';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { LootFeedService } from '../../services/loot-feed.service';
import { DefensiveItem, Item, Weapon } from '../../models/item.model';

@Component({
    selector: 'app-tooltip', template: '',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
class StubTooltipComponent { @Input() item: any; @Input() showPercents: any; @Input() mouseX: any; @Input() mouseY: any; }

@Component({
    template: '<app-player-info-panel [rewardItem]="item" [rewardEquivalent]="null" [combatActive]="false" [playerCurrentHP]="10"></app-player-info-panel>',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
class HostComponent { item: Item | null = null; }

@Component({
    template: '<app-player-info-panel [rewardItem]="null" [rewardEquivalent]="null" [combatActive]="false" [playerCurrentHP]="hp"></app-player-info-panel>',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
class HpHostComponent { hp = 10; }

describe('PlayerInfoPanelComponent hover tooltip', () => {
  let fixture: ComponentFixture<PlayerInfoPanelComponent>;
  let c: PlayerInfoPanelComponent;
  let a: Item;
  let b: Item;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PlayerInfoPanelComponent, StubTooltipComponent, HostComponent, HpHostComponent, CompactNumberPipe, RarityColorPipe, RarityLabelPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    const gen = TestBed.inject(ItemGeneratorService);
    a = gen.generateItem(5, 'Common', 'Head');
    b = gen.generateItem(6, 'Common', 'Head');
    fixture = TestBed.createComponent(PlayerInfoPanelComponent);
    c = fixture.componentInstance;
    c.rewardItem = a;
    c.rewardEquivalent = null;
    c.combatActive = false;
    c.playerCurrentHP = 10;
    fixture.detectChanges();
  });

  const tooltip = () => fixture.debugElement.query(By.css('app-tooltip'));
  const hover = () => {
    fixture.debugElement.query(By.css('.item-box')).triggerEventHandler('mouseenter', {});
    fixture.detectChanges();
  };
  // Mimics the parent changing an input binding.
  const change = (prop: 'rewardItem' | 'rewardEquivalent' | 'combatActive', value: any) => {
    const previousValue = (c as any)[prop];
    (c as any)[prop] = value;
    c.ngOnChanges({ [prop]: new SimpleChange(previousValue, value, false) });
    fixture.detectChanges();
  };

  it('shows the tooltip while hovering the reward', () => {
    hover();
    expect(tooltip()).toBeTruthy();
  });

  it('drops the tooltip when combat restarts under the pointer', () => {
    hover();
    change('combatActive', true);
    expect(tooltip()).toBeNull();
  });

  it('drops the tooltip when the reward changes under the pointer', () => {
    hover();
    change('rewardItem', b);
    expect(tooltip()).toBeNull();
  });

  it('hides the tooltip whenever the comparison is hidden, even without an input change event', () => {
    hover();
    c.combatActive = true;
    fixture.detectChanges();
    expect(tooltip()).toBeNull();
  });

  const focusEvt = (visible: boolean) => ({ target: { matches: (q: string) => q === ':focus-visible' && visible } });

  it('opens the tooltip on keyboard focus (focus-visible) but not on refocus after a click', () => {
    const box = fixture.debugElement.query(By.css('.item-box'));
    box.triggerEventHandler('focusin', focusEvt(false));
    fixture.detectChanges();
    expect(tooltip()).toBeNull();
    box.triggerEventHandler('focusin', focusEvt(true));
    fixture.detectChanges();
    expect(tooltip()).toBeTruthy();
  });

  it('clears the hover on window blur', () => {
    hover();
    c.onWindowBlur();
    fixture.detectChanges();
    expect(tooltip()).toBeNull();
  });

  it('clears the hover when the player HP drops to 0 so it does not return on restore', () => {
    hover();
    change('playerCurrentHP' as any, 0);
    change('playerCurrentHP' as any, 10);
    expect(tooltip()).toBeNull();
  });

  it('keeps the hover when HP changes but stays above 0', () => {
    hover();
    change('playerCurrentHP' as any, 7);
    expect(tooltip()).toBeTruthy();
  });

  describe('prize compare (fu-179)', () => {
    it('compares armor between two armor pieces', () => {
      expect(a instanceof DefensiveItem).toBeTrue();
      c.rewardItem = b;
      c.rewardEquivalent = a;
      const newArmor = (b as DefensiveItem).armor;
      const curArmor = (a as DefensiveItem).armor;
      expect(c.getNewArmor()).toBe(newArmor);
      expect(c.getCurrentArmor()).toBe(curArmor);
      expect(c.getArmorDiff()).toBe(newArmor - curArmor);
      expect(c.getNewDamage()).toBe('0-0');
    });

    it('compares damage between two weapons', () => {
      const gen = TestBed.inject(ItemGeneratorService);
      const w1 = gen.generateItem(5, 'Common', 'Main Hand');
      const w2 = gen.generateItem(9, 'Common', 'Main Hand');
      expect(w1 instanceof Weapon).toBeTrue();
      const x = w1 as Weapon;
      const y = w2 as Weapon;
      c.rewardItem = y;
      c.rewardEquivalent = x;
      expect(c.getNewDamage()).toBe(`${y.minDamage}-${y.maxDamage}`);
      expect(c.getCurrentDamage()).toBe(`${x.minDamage}-${x.maxDamage}`);
      expect(c.getDamageDiff()).toBe(Math.round((y.minDamage + y.maxDamage) / 2 - (x.minDamage + x.maxDamage) / 2));
      expect(c.getNewArmor()).toBe(0);
    });
  });

  describe('plain-object items as loaded from a save (fu-181)', () => {
    const plain = (i: Item) => JSON.parse(JSON.stringify(i)) as Item;

    it('shows the real armor of a plain-object armor piece', () => {
      const real = a as DefensiveItem;
      const p = plain(a);
      expect(p instanceof DefensiveItem).toBeFalse();
      expect(real.armor).toBeGreaterThan(0);
      c.rewardItem = p;
      c.rewardEquivalent = null;
      expect(c.getNewArmor()).toBe(real.armor);
    });

    it('shows the real damage of a plain-object weapon', () => {
      const w = TestBed.inject(ItemGeneratorService).generateItem(9, 'Common', 'Main Hand') as Weapon;
      const p = plain(w);
      expect(p instanceof Weapon).toBeFalse();
      c.rewardItem = p;
      expect(c.getNewDamage()).toBe(`${w.minDamage}-${w.maxDamage}`);
      expect(w.maxDamage).toBeGreaterThan(0);
    });
  });

  describe('focus and pointer (fu-77)', () => {
    const focusBox = () => {
      fixture.debugElement.query(By.css('.item-box')).triggerEventHandler('focusin', { target: { matches: () => true } });
      fixture.detectChanges();
    };
    const moveMouse = () => {
      c.mouseX = 50;
      c.ngOnChanges({ mouseX: new SimpleChange(0, 50, false) });
      fixture.detectChanges();
    };
    it('ignores a focusin that follows a window blur', () => {
      c.onWindowBlur();
      focusBox();
      expect(tooltip()).toBeNull();
    });
    it('shows on focusin again after a key press', () => {
      c.onWindowBlur();
      c.onUserInput();
      focusBox();
      expect(tooltip()).not.toBeNull();
    });
    it('closes when the pointer moves while not over the box', () => {
      focusBox();
      expect(tooltip()).not.toBeNull();
      moveMouse();
      expect(tooltip()).toBeNull();
    });
    it('stays open on pointer move while over the box', () => {
      hover();
      moveMouse();
      expect(tooltip()).not.toBeNull();
    });
  });

  describe('defeat message (fu-213)', () => {
    it('shows the auto-restart text once HP drops to 0', () => {
      const host = TestBed.createComponent(HpHostComponent);
      host.componentInstance.hp = 10;
      host.detectChanges();
      expect(host.nativeElement.querySelector('.loss-message')).toBeNull();
      host.componentInstance.hp = 0;
      host.detectChanges();
      const msg = host.nativeElement.querySelector('.loss-message') as HTMLElement;
      expect(msg.textContent!.trim()).toBe('You lose! The next fight starts on its own after a short recovery.');
    });
  });

  describe('OnPush redraw (fu-194)', () => {
    it('redraws when the loot feed settles the prize (auto-handled label)', () => {
      // Host-wrapped: the OnPush panel is a child, so it redraws only if it was marked for check.
      const host = TestBed.createComponent(HostComponent);
      host.componentInstance.item = a;
      host.detectChanges();
      expect(host.nativeElement.textContent).not.toContain('Auto-handled');
      const feed = TestBed.inject(LootFeedService) as any;
      feed.entries.next([{ item: { name: a.name, level: a.level, rarity: 'Common' }, outcome: 'equipped', jackpot: false, at: 0 }]);
      host.detectChanges();
      expect(host.nativeElement.textContent).toContain('Auto-handled');
    });
  });
});
