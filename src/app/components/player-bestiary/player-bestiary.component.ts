import { Component } from '@angular/core';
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
  styleUrls: ['./player-bestiary.component.css']
})
export class PlayerBestiaryComponent {

  // Name search, zone jump target and the card currently opened for detail.
  search = '';
  zoneFilter = 'all';
  selected: CreatureDetail | null = null;

  constructor(
    public playerManagementService: PlayerManagementService,
    public combatManager: CombatManagerService
  ) { }

  get bestiaryLevel(): number {
    return this.playerManagementService.bestiaryKillCount;
  }

  /** Best level reached: the higher of the current level and the highest level killed. */
  get bestLevel(): number {
    const pms = this.playerManagementService;
    return Math.max(pms.player?.level ?? 1, pms.highestMonsterLevelKilled ?? 0, 1);
  }

  get zoneViews(): ZoneView[] {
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
    return this.zoneViews.reduce((s, z) => s + z.discoveredCount + (z.bossDefeated ? 1 : 0), 0);
  }

  get totalCount(): number {
    return ALL_ZONES.reduce((s, z) => s + z.creatures.length + 1, 0);
  }

  fmt(n: number): string {
    return compactNumber(n);
  }

  get zoneOptions(): { id: string; name: string }[] {
    return this.zoneViews.map(z => ({ id: z.zone.id, name: z.zone.name }));
  }

  // Zones and creatures that match the search text and zone filter.
  get visibleZones(): ZoneView[] {
    const q = this.search.trim().toLowerCase();
    return this.zoneViews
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

  get bestiaryData() {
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
