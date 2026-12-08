import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** A short animated banner: level up, zone change, boss clear. Shown while `text` is non-empty. */
@Component({
    selector: 'app-fx-banner',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (text) {
      <div class="banner" [ngClass]="'banner-' + kind" role="status">
        @if (icon) {
          <img [src]="icon" alt="" width="32" height="32">
        }
        <span>{{ text }}</span>
      </div>
    }`,
    styles: [`
    :host { display: block; pointer-events: none; }
    .banner { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 8px 16px; font-weight: 800;
      font-size: 20px; letter-spacing: 1px; border-radius: var(--border-radius, 8px); color: #fff;
      background: rgba(15, 23, 42, 0.92); border: 2px solid var(--accent, #f59e0b); animation: banner-in 0.4s ease-out; }
    .banner-levelup { color: var(--accent-light, #fbbf24); text-transform: uppercase; }
    .banner-zone { border-color: var(--info, #3b82f6); }
    .banner-boss { border-color: var(--danger, #ef4444); color: var(--accent-light, #fbbf24); }
    @media (min-width: 769px) and (max-width: 1440px), (min-width: 769px) and (max-height: 800px) { .banner { padding: 3px 12px; font-size: 15px; gap: 6px; } .banner img { width: 22px; height: 22px; } }
    @keyframes banner-in { from { opacity: 0; transform: scale(0.7) translateY(-12px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .banner { animation: none; } }
  `],
    standalone: false
})
export class FxBannerComponent {
  @Input() text = '';
  @Input() icon = '';
  @Input() kind: 'levelup' | 'zone' | 'boss' = 'levelup';
}
