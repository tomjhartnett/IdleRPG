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
}

@Component({
  selector: 'app-player-bestiary',
  templateUrl: './player-bestiary.component.html',
  styleUrls: ['./player-bestiary.component.css']
})
export class PlayerBestiaryComponent {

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
