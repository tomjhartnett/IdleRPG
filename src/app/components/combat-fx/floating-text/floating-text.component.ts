import { Component, DoCheck, Input, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { FxEvent, FxKind, NewEventTracker, floatText } from '../combat-log';

interface Float { id: number; text: string; kind: FxKind; x: number; }

/**
 * Wraps a portrait: floats damage numbers over it and flashes/shakes it when the given side is hit.
 * Events name the side that was hit in `source`.
 */
@Component({
    selector: 'app-floating-text',
    template: `
    <div class="fx-wrap" [ngClass]="hitClass">
      <ng-content></ng-content>
      @for (f of floats; track track($index, f)) {
        <span class="float" [ngClass]="'float-' + f.kind" [style.left.%]="f.x">{{ f.text }}</span>
      }
    </div>`,
    styles: [`
    :host { display: block; }
    .fx-wrap { position: relative; display: inline-block; max-width: 100%; }
    .float { position: absolute; top: 45%; transform: translateX(-50%); font-weight: 800; font-size: 22px; color: #fff;
      text-shadow: 0 0 4px #000, 0 2px 2px #000; pointer-events: none; animation: float-up 0.8s ease-out forwards; white-space: nowrap; z-index: 3; will-change: transform, opacity; }
    .float-crit { font-size: 32px; color: var(--accent-light, #fbbf24); }
    .float-dodge { font-size: 16px; color: var(--text-muted, #94a3b8); font-style: italic; }
    .float-heal { color: var(--success, #10b981); }
    .float-other { font-size: 16px; color: var(--info, #3b82f6); }
    .hit-a { animation: hit-shake-a 0.3s; }
    .hit-b { animation: hit-shake-b 0.3s; }
    @keyframes float-up { from { opacity: 1; transform: translate(-50%, 0); } to { opacity: 0; transform: translate(-50%, -36px); } }
    /* Hit flash: brightness only, no movement, so the portrait never shifts layout or position */
    @keyframes hit-shake-a { 0%,100% { filter: none; } 25% { filter: brightness(2) saturate(0.5) drop-shadow(0 0 6px #ef4444); } 60% { filter: brightness(1.3); } }
    @keyframes hit-shake-b { 0%,100% { filter: none; } 25% { filter: brightness(2) saturate(0.5) drop-shadow(0 0 6px #ef4444); } 60% { filter: brightness(1.3); } }
    @media (prefers-reduced-motion: reduce) {
      .float { animation: fade-only 0.8s linear forwards; }
      .hit-a, .hit-b { animation: none; }
      @keyframes fade-only { from { opacity: 1; } to { opacity: 0; } }
    }
  `],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class FloatingTextComponent implements DoCheck, OnDestroy {
  /** Which side this portrait is: events with this `source` are shown here. */
  @Input() side: 'player' | 'monster' = 'monster';
  @Input() events: readonly FxEvent[] | null = [];

  floats: Float[] = [];
  hitClass = '';
  private tracker = new NewEventTracker();
  private nextId = 1;
  private flip = false;
  private timers = new Set<any>();
  private cdr = inject(ChangeDetectorRef);

  ngDoCheck(): void {
    let changed = false;
    for (const e of this.tracker.take(this.events)) {
      if (e.source !== this.side) continue;
      const t = floatText(e);
      if (!t) continue;
      changed = true;
      const id = this.nextId++;
      this.floats = [...this.floats.slice(-7), { id, text: t.text, kind: t.kind, x: 30 + ((id * 37) % 40) }];
      if (t.kind === 'damage' || t.kind === 'crit') {
        this.flip = !this.flip;
        this.hitClass = this.flip ? 'hit-a' : 'hit-b';
      }
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        this.floats = this.floats.filter(f => f.id !== id);
        this.cdr.markForCheck();
      }, 800);
      this.timers.add(timer);
    }
    // ngDoCheck runs even when OnPush skips the view: mark it dirty only when new floats arrived.
    if (changed) this.cdr.markForCheck();
  }

  track(_: number, f: Float): number { return f.id; }

  ngOnDestroy(): void {
    this.timers.forEach(t => clearTimeout(t));
    this.timers.clear();
  }
}
