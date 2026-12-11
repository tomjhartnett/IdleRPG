import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { LootFeedComponent } from './loot-feed.component';
import { LootFeedEntry, LootFeedService } from '../../services/loot-feed.service';

function entry(over: Partial<LootFeedEntry> = {}): LootFeedEntry {
  return {
    item: { name: 'Iron Sword', rarity: 'Rare', level: 5, slot: 'Main Hand', iconPath: 'assets/x.webp' },
    outcome: 'equipped', upgradeDelta: 4.26, jackpot: false, at: 1, ...over
  };
}

describe('LootFeedComponent', () => {
  let fixture: ComponentFixture<LootFeedComponent>;
  let entries$: BehaviorSubject<LootFeedEntry[]>;
  let jackpot$: Subject<LootFeedEntry>;

  beforeEach(async () => {
    entries$ = new BehaviorSubject<LootFeedEntry[]>([]);
    jackpot$ = new Subject<LootFeedEntry>();
    await TestBed.configureTestingModule({
      declarations: [LootFeedComponent],
      providers: [{ provide: LootFeedService, useValue: { entries$, jackpot$ } }]
    }).compileComponents();
    fixture = TestBed.createComponent(LootFeedComponent);
    fixture.detectChanges();
  });

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('resolves item icon paths through assetUrl (gen art and legacy names)', () => {
    entries$.next([
      entry({ at: 1, item: { name: 'A', rarity: 'Rare', level: 1, slot: 'Head', iconPath: 'gen/items/a.webp' } }),
      entry({ at: 2, item: { name: 'B', rarity: 'Rare', level: 1, slot: 'Head', iconPath: 'Sword_1.jpg' } })
    ]);
    fixture.detectChanges();
    const srcs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('img.feed-icon')).map(i => i.getAttribute('src'));
    expect(srcs).toEqual(['/assets/gen/items/a.webp', '/assets/images/Sword_1.jpg']);
  });

  it('shows an empty message with no drops', () => {
    expect(text()).toContain('Nothing has dropped yet');
  });

  it('lists drops with outcome badge, delta and rarity colour', () => {
    entries$.next([entry(), entry({ at: 2, outcome: 'discarded', upgradeDelta: -2, item: { name: 'Rag', rarity: 'Common', level: 1, slot: 'Head', iconPath: '' } })]);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('[data-test="loot-row"]');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Equipped');
    expect(rows[0].textContent).toContain('+4.3');
    expect(rows[1].textContent).toContain('Discarded: worse');
    expect(rows[1].textContent).toContain('-2');
    expect(rows[0].querySelector('.feed-name').style.color).toContain('rarity-rare');
  });

  it('falls back to the common colour for an entry with no rarity (fu-228)', () => {
    const bad = entry({ item: { name: 'Ghost', level: 1, slot: 'Head', iconPath: '' } as any });
    entries$.next([bad]);
    expect(() => fixture.detectChanges()).not.toThrow();
    expect(fixture.componentInstance.color(bad)).toBe('var(--rarity-common)');
    expect(fixture.componentInstance.color(entry({ item: { ...entry().item, setId: 's1' } }))).toBe('var(--rarity-set)');
  });

  it('labels every outcome', () => {
    const c = fixture.componentInstance;
    expect(['equipped', 'discarded', 'absorbed', 'vaulted', 'pending'].map(o => c.label(o as any)))
      .toEqual(['Equipped', 'Discarded: worse', 'Absorbed', 'Vaulted', 'Waiting']);
  });

  it('relabels a discard that carries a positive delta (RWD-3)', () => {
    expect(fixture.componentInstance.label('discarded', entry({ outcome: 'discarded', upgradeDelta: 12 }))).toContain('too small');
    expect(fixture.componentInstance.label('discarded', entry({ outcome: 'discarded', upgradeDelta: -2 }))).toBe('Discarded: worse');
  });

  it('omits the delta when there is none', () => {
    expect(fixture.componentInstance.delta(entry({ upgradeDelta: undefined }))).toBe('');
  });

  it('shows the jackpot banner briefly', fakeAsync(() => {
    jackpot$.next(entry({ jackpot: true, item: { name: 'Doomblade', rarity: 'Epic', level: 9, slot: 'Main Hand', iconPath: '' } }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="jackpot"]').textContent).toContain('Doomblade');
    tick(LootFeedComponent.BANNER_MS + 10);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="jackpot"]')).toBeNull();
  }));
});
