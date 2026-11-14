import { trackByIndex } from '../track-by';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, OnDestroy, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { AdviceOption, WallAdvice, WallAdvisorService } from '../../services/wall-advisor.service';
import { EncounterService } from '../../services/encounter.service';
import { MONSTER_AFFIXES } from '../../models/monster-affix.model';
import { bossZoneForMilestone } from '../../engine/zones';
import { RebirthPreviewComponent } from '../rebirth-preview/rebirth-preview.component';

/** Card shown after repeated deaths on one boss gate: what beat you and ranked ways forward. */
@Component({
    selector: 'app-wall-advisor',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './wall-advisor.component.html',
    styleUrls: ['./wall-advisor.component.css'],
    standalone: false
})
export class WallAdvisorComponent implements OnDestroy {
  readonly trackByIndex = trackByIndex;
  /** Page id to open (research, smithing). */
  @Output() navigate = new EventEmitter<string>();
  @ViewChild('rebirthPreview') rebirthPreview?: RebirthPreviewComponent;
  advice: WallAdvice | null = null;
  private sub: Subscription;

  constructor(private advisor: WallAdvisorService, private encounters: EncounterService, private cdr: ChangeDetectorRef) {
    this.sub = advisor.advice$.subscribe(a => { this.advice = a; this.cdr.markForCheck(); });
  }

  // Gate boss for this level (advice.bossName can be the current regular monster).
  /** Icon for a counter description, matched back to its affix. */
  gateBossName(a: WallAdvice): string { return bossZoneForMilestone(a.gateLevel).bossName; }

  affixIcon(counters: string): string | null {
    const a = Object.values(MONSTER_AFFIXES).find(x => x.counters === counters);
    return a ? `assets/gen/ui/afx_${a.id}.webp` : null;
  }

  act(o: AdviceOption): void {
    switch (o.kind) {
      case 'reforge': this.rebirthPreview?.open(); break;
      case 'skills': this.navigate.emit('skills'); break;
      case 'relic': this.navigate.emit('relics'); break;
      case 'research': this.navigate.emit('research'); break;
      case 'smithing': this.navigate.emit('smithing'); break;
      case 'keep-pushing': break;
      case 'safer-policy':
        this.encounters.setPolicy('Safe');
        this.advisor.clear();
        break;
    }
  }

  dismiss(): void { this.advisor.clear(); }
  ngOnDestroy(): void { this.sub.unsubscribe(); }
}
