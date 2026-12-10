import { Component, OnInit, OnDestroy, DoCheck, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import {PlayerManagementService} from "../../services/player-management.service";
import {Skill} from "../../models/skill.model";
import {AbilityDef, abilitiesForClass, manaCostFor} from "../../engine/abilities";

/** One row on the skills page. */
export interface SkillRow {
  def: AbilityDef;
  rank: number;
  locked: boolean;
  manaCost: number;
  canAdd: boolean;
  /** Points the next rank costs (rank r to r + 1 costs r). */
  cost: number;
}

/**
 * Skills page (D7): the current class skills plus the universal ones. A skill
 * unlocks at rank 1 for free at its level; points raise it to rank 10. Points are not
 * refundable one by one: a full reset costs gold (PlayerManagementService.respecSkills).
 */
@Component({
    selector: 'app-skills',
    templateUrl: './skills.component.html',
    styleUrls: ['./skills.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SkillsComponent implements OnInit, OnDestroy, DoCheck {
  private lastSignature = '';
  private refreshSub?: Subscription;

  constructor(private playerManagementService: PlayerManagementService, private cdr: ChangeDetectorRef) { }

  /**
   * PlayerManagementService has no skill stream, and ngDoCheck is not reliably called for a
   * routed component (browser check, fu-181 r2: the header stayed stale without a timer), so a
   * short timer compares a signature of everything the template shows and redraws when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged());
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow = true): void {
    const pms = this.playerManagementService;
    const sig = [pms.player.classId, pms.player.skillPoints, pms.spentSkillPoints(), pms.skillRespecCost,
      pms.gold >= pms.skillRespecCost,
      this.skills.map(r => [r.def.id, r.rank, r.locked, r.manaCost, r.canAdd, r.cost].join(':')).join(',')].join('|');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) {
        this.cdr.detectChanges();
      } else {
        this.cdr.markForCheck();
      }
    }
  }

  get availableSkillPoints(): number {
    return this.playerManagementService.player.skillPoints;
  }

  get className(): string {
    const id = this.playerManagementService.player.classId;
    return id.charAt(0).toUpperCase() + id.slice(1);
  }

  get skills(): SkillRow[] {
    const pms = this.playerManagementService;
    const p = pms.player;
    return abilitiesForClass(p.classId).map(def => ({
      def,
      rank: p.skillRank(def.id),
      locked: p.level < def.unlockLevel,
      manaCost: manaCostFor(def, p.level),
      canAdd: pms.canSpendSkillPoint(def.id),
      cost: pms.skillPointCost(def.id)
    }));
  }

  get respecCost(): number {
    return this.playerManagementService.skillRespecCost;
  }

  get canRespec(): boolean {
    const pms = this.playerManagementService;
    return pms.spentSkillPoints() > 0 && pms.gold >= pms.skillRespecCost;
  }

  addPoint(row: SkillRow): void {
    this.playerManagementService.spendSkillPoint(row.def.id);
  }

  // Points currently spent across all skills.
  get spentPoints(): number {
    return this.playerManagementService.spentSkillPoints();
  }

  // True after the first click on Reset; the second click confirms (Q-13).
  confirmingRespec = false;

  // Two-click inline confirm: first click arms, second refunds.
  respec(): void {
    if (!this.confirmingRespec) {
      this.confirmingRespec = true;
      return;
    }
    this.confirmingRespec = false;
    this.playerManagementService.respecSkills();
  }

  cancelRespec(): void {
    this.confirmingRespec = false;
  }

  trackById(_: number, row: SkillRow): string {
    return row.def.id;
  }

  setHoverSkill(row: SkillRow | undefined): void {
    if (!row) return;
    const d = row.def;
    const skill = new Skill(d.name, d.icon, d.maxLevel, d.description, !row.locked);
    skill.level = row.rank;
    skill.tooltipLines = [
      d.description,
      d.kind === 'passive' ? 'Passive' : `Mana ${row.manaCost} - Cooldown ${d.cooldown}s`,
      `Per rank: ${d.perLevel}`,
      row.locked ? `Unlocks at level ${d.unlockLevel}` : `Rank ${row.rank} / ${d.maxLevel}`
    ];
    this.playerManagementService._hoverSkill = skill;
    this.playerManagementService.showSkillTooltip = true;
  }

  removeHoverSkill(): void {
    this.playerManagementService.showSkillTooltip = false;
  }
}
