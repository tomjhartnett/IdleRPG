import { Component, HostListener, OnDestroy, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck } from '@angular/core';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { AbilitySpec } from '../../engine/fight-engine';
import { getAbility } from '../../engine/abilities';

export interface SkillTip { title: string; detail: string; left: number; top: number; }

export interface SkillSlot {
  id: string;
  name: string;
  icon: string;
  manaCost: number;
  cooldown: number;
  /** Seconds until ready (game time). */
  remaining: number;
  /** 0..1 share of the cooldown still to run, for the sweep. */
  sweep: number;
  affordable: boolean;
  justCast: boolean;
}

/** How long a cast flash lasts (real ms). */
const CAST_FLASH_MS = 450;

/**
 * WoW-style action bar under the hero: the class skills the engine auto-casts, each with a
 * cooldown sweep, a countdown, a dim state when mana is short, and a flash when it fires.
 * Passive skills are not shown; they have no cooldown to watch.
 */
@Component({
    selector: 'app-skill-bar',
    templateUrl: './skill-bar.component.html',
    styleUrls: ['./skill-bar.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SkillBarComponent implements OnInit, OnDestroy, DoCheck {
  constructor(private combat: CombatManagerService, private players: PlayerManagementService, private cdr?: ChangeDetectorRef) {}

  // Cooldowns, mana and cast flashes live in the engine with no stream: compare a signature on every check
  // and mark the view dirty when it moves.
  private sig = '';
  ngDoCheck(): void {
    const sig = this.slots.map(s => `${s.id}:${Math.round(s.remaining * 2)}:${Math.round(s.sweep * 360)}:${s.affordable}:${s.justCast}`).join('|')
      + (this.players.skillsUnlocked ? '+' : '-');
    if (sig !== this.sig) { this.sig = sig; this.cdr?.markForCheck(); }
  }

  private readonly clear = () => { this.tip = null; };

  ngOnInit(): void {
    // Scroll and toggle do not bubble, so listen in capture: any scroll or popover open clears the tip.
    document.addEventListener('scroll', this.clear, true);
    document.addEventListener('toggle', this.clear, true);
  }

  ngOnDestroy(): void {
    document.removeEventListener('scroll', this.clear, true);
    document.removeEventListener('toggle', this.clear, true);
  }

  get slots(): SkillSlot[] {
    if (!this.players.skillsUnlocked) return [];
    const engine = this.combat.engine;
    const specs: AbilitySpec[] = engine ? engine.abilities : this.idleSpecs();
    const now = Date.now();
    const lastCast: Record<string, number> = {};
    for (const e of this.combat.recentAbilityEvents ?? []) {
      if (e.type === 'ability' && !e.tick) lastCast[e.id] = Math.max(lastCast[e.id] ?? 0, e.timestamp);
    }
    return specs
      .filter(a => !a.passive && !!a.effects?.length)
      .map(a => {
        const def = getAbility(a.id);
        const remaining = engine ? Math.max(0, (engine.abilityReadyAt[a.id] ?? 0) - engine.elapsed) : 0;
        const cooldown = Math.max(0.001, a.cooldownSeconds);
        return {
          id: a.id,
          name: def?.name ?? a.name ?? a.id,
          icon: def?.icon ?? `assets/gen/abilities/abl_${a.id}.webp`,
          manaCost: a.manaCost,
          cooldown: a.cooldownSeconds,
          remaining,
          sweep: Math.min(1, remaining / cooldown),
          affordable: engine ? engine.mana >= a.manaCost : true,
          justCast: now - (lastCast[a.id] ?? 0) < CAST_FLASH_MS
        };
      });
  }

  private idleSpecs(): AbilitySpec[] {
    try {
      return this.players.fightAbilitySetup().abilities;
    } catch (e) {
      console.error('skill-bar: fightAbilitySetup failed', e);
      return [];
    }
  }

  sweepStyle(s: SkillSlot): string {
    if (s.sweep <= 0) return 'none';
    const deg = Math.round(s.sweep * 360);
    return `conic-gradient(rgba(0, 0, 0, 0.68) ${deg}deg, transparent ${deg}deg)`;
  }

  label(s: SkillSlot): string {
    const def = getAbility(s.id);
    const desc = def ? ` - ${def.description}` : '';
    return `${s.name}: ${s.manaCost} mana, ${s.cooldown.toFixed(1)}s cooldown${desc}`;
  }

  tip: SkillTip | null = null;

  /** Show the empty-state hint only once Skills are unlocked. */
  get showEmptyHint(): boolean { return !!this.players.skillsUnlocked && this.slots.length === 0; }

  showTip(s: SkillSlot, ev: Event): void {
    // One tooltip owner: drop the item tooltip while a skill tip shows.
    this.players.showTooltip = false;
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    const def = getAbility(s.id);
    this.tip = {
      title: s.name,
      detail: `${s.manaCost} mana${s.affordable ? '' : ' (not enough mana)'}, ${s.cooldown.toFixed(1)}s cooldown${def ? '. ' + def.description : ''}`,
      left: Math.min(Math.max(r.left + r.width / 2, 130), window.innerWidth - 130),
      top: r.top - 6
    };
  }

  /** Focus shows the tip only for keyboard focus; refocusing the window after a click must not open it. */
  onSlotFocus(s: SkillSlot, ev: Event): void {
    if (this.windowRefocus) return;
    let visible = true;
    try { visible = (ev.target as Element).matches(':focus-visible'); } catch { visible = true; }
    if (visible) this.showTip(s, ev);
  }

  /** True from a window blur until the next key or pointer press: a focusin in between is the window regaining focus. */
  private windowRefocus = false;

  @HostListener('window:blur')
  onWindowBlur(): void { this.tip = null; this.windowRefocus = true; }

  @HostListener('document:keydown')
  @HostListener('document:pointerdown')
  onUserInput(): void { this.windowRefocus = false; }

  hideTip(): void { this.tip = null; }

  trackById(_: number, s: SkillSlot): string {
    return s.id;
  }

  hideBroken(event: Event): void {
    (event.target as HTMLImageElement).style.visibility = 'hidden';
  }
}
