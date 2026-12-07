import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FloatingTextComponent } from './floating-text.component';
import { FxEvent } from '../combat-log';

@Component({
  template: `<app-floating-text [side]="side" [events]="events"><span>portrait</span></app-floating-text>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class HostComponent {
  side: 'player' | 'monster' = 'monster';
  events: FxEvent[] = [];
}

describe('FloatingTextComponent (OnPush rendering)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [FloatingTextComponent, HostComponent],
    }).compileComponents();
  });

  it('renders a new hit as a floating number, then removes it after expiry', fakeAsync(() => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('.float').length).toBe(0);

    fixture.componentInstance.events = [{ source: 'monster', damage: 42 }];
    fixture.detectChanges();
    const floats = el.querySelectorAll('.float');
    expect(floats.length).toBe(1);
    expect(floats[0].textContent).toContain('42');
    expect(el.querySelector('.fx-wrap')?.className).toMatch(/hit-/);

    // A second hit: a further number appears alongside the first.
    fixture.componentInstance.events = [...fixture.componentInstance.events, { source: 'monster', damage: 7, wasCrit: true }];
    fixture.detectChanges();
    expect(el.querySelectorAll('.float').length).toBe(2);

    tick(800);
    fixture.detectChanges();
    expect(el.querySelectorAll('.float').length).toBe(0);
  }));

  it('ignores events for the other side', fakeAsync(() => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    fixture.componentInstance.events = [{ source: 'player', damage: 9 }];
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.float').length).toBe(0);
  }));
});
