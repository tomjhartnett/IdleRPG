import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { MONSTER_AFFIX_BONUSES } from '../../models/entity.model';
import { ALL_ZONES, ZoneDef, zoneForLevel } from '../../engine/zones';
import { creatureImageUrl } from '../../data/creature-art';
import { compactNumber } from '../../pipes/compact-number.pipe';

export interface CreatureCard {
  name: string;
  discovered: boolean;
  kills: number;
  image: string;
  /** Level at which this creature first appears. */
  unlockLevel: number;
}

export interface ZoneView {
  zone: ZoneDef;
  locked: boolean;
  current: boolean;
  creatures: CreatureCard[];
  discoveredCount: number;
  bossLevel: number;
  bossImage: string;
  bossDefeated: boolean;
  bossSeen: boolean;
  bossKills: number;
  // Set by the search filter when the boss card should be hidden.
  bossHidden?: boolean;
}

export interface CreatureDetail {
  name: string;
  zoneName: string;
  boss: boolean;
  minLevel: number;
  maxLevel: number;
  kills: number;
  discovered: boolean;
  image: string;
  milestone: string;
}

@Component({
    selector: 'app-player-bestiary',
    templateUrl: './player-bestiary.component.html',
    styleUrls: ['./player-bestiary.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PlayerBestiaryComponent implements OnInit, OnDestroy, DoCheck {

  // Name search, zone jump target and the card currently opened for detail.
  // Setters mark the view: specs and handlers write these directly, and OnPush would not redraw otherwise.
  private _search = '';
  private _zoneFilter = 'all';
  private _selected: CreatureDetail | null = null;
  get search(): string { return this._search; }
  set search(v: string) { this._search = v; this.cdr.markForCheck(); }
  get zoneFilter(): string { return this._zoneFilter; }
  set zoneFilter(v: string) { this._zoneFilter = v; this.cdr.markForCheck(); }
  get selected(): CreatureDetail | null { return this._selected; }
  set selected(v: CreatureDetail | null) { this._selected = v; this.cdr.markForCheck(); }

  private lastSignature = '';
  private refreshSub?: Subscription;

  constructor(
    public playerManagementService: PlayerManagementService,
    public combatManager: CombatManagerService,
    private cdr: ChangeDetectorRef
  ) { }

  /**
   * Kills have no event stream, so a short timer (and ngDoCheck) compares a signature of the kill
   * tables, boss clears and level, and redraws when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const pms = this.playerManagementService;
    const affixes = pms.bestiary ?? {};
    let affixTotal = 0;
    for (const k in affixes) affixTotal += affixes[k];
    const sig = (this.zoneStateKey() ?? 'none') + '#' + affixTotal + '#' + Object.keys(affixes).length;
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  get bestiaryLevel(): number {
    return this.playerManagementService.bestiaryKillCount;
  }

  /** Best level reached: the higher of the current level and the highest level killed. */
  get bestLevel(): number {
    const pms = this.playerManagementService;
    return Math.max(pms.player?.level ?? 1, pms.highestMonsterLevelKilled ?? 0, 1);
  }

  // Cached derived views (CODEUI-4 / META-15): rebuilt only when the cheap state key changes, not on every change detection.
  private _zoneKey = '';
  private _zoneCache: ZoneView[] = [];
  private _optionsFor: ZoneView[] | null = null;
  private _optionsCache: { id: string; name: string }[] = [];
  private _totalFor: ZoneView[] | null = null;
  private _totalCache = 0;
  private _visibleKey: { views: ZoneView[]; q: string; filter: string } | null = null;
  private _visibleCache: ZoneView[] = [];
  private _dataKey = '';
  private _dataFor: object | null = null;
  private _dataCache: { suffix: string; count: number; bonus: (typeof MONSTER_AFFIX_BONUSES)[string] }[] = [];

  // Cheap key over everything zoneViews reads: levels, kill counts, boss clears.
  private zoneStateKey(): string | null {
    const pms = this.playerManagementService;
    // No kill table to key on (a stubbed service): no key, so the views are rebuilt every time.
    if (!pms.creatureKills) return null;
    let kills = 0;
    for (const k in pms.creatureKills) kills += pms.creatureKills[k];
    return [
      this.bestLevel, pms.player?.level ?? 1, kills, Object.keys(pms.creatureKills).length,
      this.combatManager.bossFirstClears?.length ?? 0, this.combatManager.bossesClearedThisRun?.length ?? 0
    ].join('|');
  }

  get zoneViews(): ZoneView[] {
    const key = this.zoneStateKey();
    if (key === null || key !== this._zoneKey) {
      this._zoneKey = key ?? '';
      this._zoneCache = this.buildZoneViews();
    }
    return this._zoneCache;
  }

  private buildZoneViews(): ZoneView[] {
    const best = this.bestLevel;
    const currentId = zoneForLevel(this.playerManagementService.player?.level ?? 1).zone.id;
    const clears = this.combatManager.bossFirstClears ?? [];
    const cleared = this.combatManager.bossesClearedThisRun ?? [];
    return ALL_ZONES.map(def => {
      // Corrupted rosters (level 150+) are listed after the six home zones, under their full name.
      const zone: ZoneDef = def.id.startsWith('corrupt-') ? { ...def, name: 'Corrupted ' + def.name } : def;
      const locked = zone.minLevel > best;
      const step = Math.floor((zone.maxLevel - zone.minLevel + 1) / zone.creatures.length);
      const creatures = zone.creatures.map((name, i) => {
        const unlockLevel = zone.minLevel + i * step;
        const kills = this.playerManagementService.getCreatureKills(name);
        const discovered = kills > 0;
        return { name, discovered, kills, image: creatureImageUrl(name), unlockLevel };
      });
      const bossLevel = zone.maxLevel + 1;
      return {
        zone, locked, creatures,
        current: zone.id === currentId,
        discoveredCount: creatures.filter(c => c.discovered).length,
        bossLevel,
        bossImage: creatureImageUrl(zone.boss),
        bossDefeated: clears.includes(bossLevel),
        bossKills: this.playerManagementService.getCreatureKills(zone.boss),
        bossSeen: best >= zone.maxLevel || cleared.includes(bossLevel) || this.playerManagementService.getCreatureKills(zone.boss) > 0
      };
    });
  }

  get totalDiscovered(): number {
    const views = this.zoneViews;
    if (this._totalFor !== views) {
      this._totalFor = views;
      this._totalCache = views.reduce((s, z) => s + z.discoveredCount + (z.bossDefeated ? 1 : 0), 0);
    }
    return this._totalCache;
  }

  get totalCount(): number {
    return ALL_ZONES.reduce((s, z) => s + z.creatures.length + 1, 0);
  }

  fmt(n: number): string {
    return compactNumber(n);
  }

  get zoneOptions(): { id: string; name: string }[] {
    const views = this.zoneViews;
    if (this._optionsFor !== views) {
      this._optionsFor = views;
      this._optionsCache = views.map(z => ({ id: z.zone.id, name: z.zone.name }));
    }
    return this._optionsCache;
  }

  get noMatch(): boolean { return this.visibleZones.length === 0; }
  clearSearch(): void { this.search = ''; this.zoneFilter = 'all'; }

  // Zones and creatures that match the search text and zone filter.
  get visibleZones(): ZoneView[] {
    const q = this.search.trim().toLowerCase();
    const views = this.zoneViews;
    const k = this._visibleKey;
    if (k && k.views === views && k.q === q && k.filter === this.zoneFilter) return this._visibleCache;
    this._visibleKey = { views, q, filter: this.zoneFilter };
    this._visibleCache = this.buildVisibleZones(views, q);
    return this._visibleCache;
  }

  private buildVisibleZones(views: ZoneView[], q: string): ZoneView[] {
    return views
      .filter(z => this.zoneFilter === 'all' || z.zone.id === this.zoneFilter)
      .map(z => {
        if (!q) return z;
        const nameMatch = z.zone.name.toLowerCase().includes(q);
        const creatures = nameMatch ? z.creatures : z.creatures.filter(c => c.discovered && !z.locked && c.name.toLowerCase().includes(q));
        const bossMatch = nameMatch || (z.bossSeen && !z.locked && z.zone.boss.toLowerCase().includes(q));
        return { ...z, creatures, bossHidden: !bossMatch } as ZoneView;
      })
      .filter(z => !q || z.creatures.length > 0 || !z.bossHidden);
  }

  creatureDetail(z: ZoneView, c: CreatureCard): CreatureDetail {
    const idx = z.creatures.findIndex(x => x.name === c.name);
    const next = z.creatures[idx + 1];
    return {
      name: c.name, zoneName: z.zone.name, boss: false, minLevel: c.unlockLevel, maxLevel: z.zone.maxLevel,
      kills: c.kills, discovered: c.discovered && !z.locked, image: c.image,
      milestone: next ? 'Next creature in this zone appears at level ' + next.unlockLevel + '.' : 'Boss of this zone appears at level ' + z.bossLevel + '.'
    };
  }
  bossDetail(z: ZoneView): CreatureDetail {
    return {
      name: z.zone.boss, zoneName: z.zone.name, boss: true, minLevel: z.bossLevel, maxLevel: z.bossLevel,
      kills: z.bossKills, discovered: z.bossSeen && !z.locked, image: z.bossImage,
      milestone: z.bossDefeated ? 'First clear done.' : 'Defeat it at level ' + z.bossLevel + ' for the first-clear reward.'
    };
  }
  open(d: CreatureDetail): void { this.selected = d; }
  close(): void { this.selected = null; }

  trackZone(_: number, z: ZoneView): string { return z.zone.id; }

  trackSuffix(_: number, e: { suffix: string }): string { return e.suffix; }
  trackOptionId(_: number, o: { id: string }): string { return o.id; }
  trackCreature(_: number, c: CreatureCard): string { return c.name; }

  get bestiaryData() {
    const src = this.playerManagementService.bestiary;
    let total = 0;
    for (const k in src) total += src[k];
    const key = Object.keys(src).length + '|' + total;
    if (this._dataFor !== src || this._dataKey !== key) {
      this._dataFor = src;
      this._dataKey = key;
      this._dataCache = this.buildBestiaryData();
    }
    return this._dataCache;
  }

  private buildBestiaryData() {
    return Object.entries(this.playerManagementService.bestiary)
      .map(([suffix, count]) => ({
        suffix,
        count,
        bonus: MONSTER_AFFIX_BONUSES[suffix]
      }))
      .filter(e => !!e.bonus)
      .sort((a, b) => a.bonus.stat.localeCompare(b.bonus.stat));
  }
}
