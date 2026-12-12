import { Injectable, NgZone, OnDestroy, isDevMode } from '@angular/core';
import { BehaviorSubject, Subscription } from 'rxjs';
import { GameEvent, GameEventsService } from './game-events.service';
import { AchievementService } from './achievement.service';
import { CombatManagerService } from './combat-manager.service';
import { random } from '../utils/rng';

export type SoundKind =
  | 'hit' | 'crit' | 'dodge' | 'monsterDeath' | 'playerDeath' | 'levelUp' | 'loot' | 'boss'
  | 'lootRare' | 'lootEpic' | 'equip' | 'bounty' | 'purchase' | 'relicEquip'
  | 'achievement' | 'reforge' | 'fire' | 'frost' | 'heal' | 'ability';

const STORAGE_KEY = 'idleRpg_audio';
const DEFAULT_ENABLED = true;
const DEFAULT_VOLUME = 0.4;
const MAX_HITS_PER_SECOND = 6;
const POLL_MS = 100;

/** Small synthesized sound layer (Web Audio, no asset files). A no-op without AudioContext. */
@Injectable({ providedIn: 'root' })
export class AudioService implements OnDestroy {
  readonly enabled$ = new BehaviorSubject<boolean>(DEFAULT_ENABLED);
  readonly volume$ = new BehaviorSubject<number>(DEFAULT_VOLUME);

  /** Replaceable clock (ms) so specs can drive rate limiting. */
  now: () => number = () => Date.now();

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gestureSeen = false;
  private hitTimes: number[] = [];
  private seen = new WeakSet<object>();
  private primed = false;
  private subs = new Subscription();
  private timer: ReturnType<typeof setInterval> | null = null;
  private gestureHandler = () => this.onGesture();

  constructor(
    events: GameEventsService,
    achievements: AchievementService,
    private combat: CombatManagerService,
    ngZone: NgZone
  ) {
    this.load();
    this.subs.add(events.events$.subscribe(e => this.onGameEvent(e)));
    this.subs.add(achievements.unlockedNow$.subscribe(() => this.play('achievement')));
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.gestureHandler, true);
      window.addEventListener('keydown', this.gestureHandler, true);
      // PERF-3: poll outside the zone; it only plays sounds and never needs change detection.
      ngZone.runOutsideAngular(() => { this.timer = setInterval(() => this.poll(), POLL_MS); });
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.timer) clearInterval(this.timer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.gestureHandler, true);
      window.removeEventListener('keydown', this.gestureHandler, true);
    }
  }

  get enabled(): boolean { return this.enabled$.value; }
  get volume(): number { return this.volume$.value; }

  // Header mute button: flips enabled and persists.
  toggleMute(): void { this.setEnabled(!this.enabled); }

  // Public cue entry for callers without a game event (bounty claim, purchase, relic equip).
  cue(kind: 'bounty' | 'purchase' | 'relicEquip' | 'equip'): void { this.play(kind); }

  setEnabled(v: boolean): void {
    this.enabled$.next(!!v);
    this.applyVolume();
    this.save();
  }

  setVolume(v: number): void {
    const n = Number(v);
    this.volume$.next(Math.min(1, Math.max(0, isFinite(n) ? n : DEFAULT_VOLUME)));
    this.applyVolume();
    this.save();
  }

  /** Called on the first pointerdown/keydown. Creates the context lazily. */
  onGesture(): void {
    this.gestureSeen = true;
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      try { void this.ctx.resume(); } catch { /* ignore */ }
    }
  }

  /** Maps a game event to a sound. */
  onGameEvent(e: GameEvent): void {
    switch (e.type) {
      case 'kill': this.play('monsterDeath'); break;
      case 'death': this.play('playerDeath'); break;
      case 'levelUp': this.play('levelUp'); break;
      case 'bossClear':
      case 'rebirth': this.play('boss'); break;
      case 'reinforce': this.play('reforge'); break;
      case 'setPieceGained':
      case 'researchPurchased':
      case 'relicAscended': this.play('loot'); break;
      case 'loot': this.lootCue(e); break;
    }
  }

  // Loot drop cue scaled by rarity; discarded/absorbed drops are silent. Rate limited like hits.
  // An auto-equipped drop (outcome 'equipped') plays the 'equip' cue INSTEAD of a loot cue, so one
  // drop never sounds twice.
  private lootCue(e: Extract<GameEvent, { type: 'loot' }>): void {
    if (e.outcome === 'discarded' || e.outcome === 'absorbed') return;
    const r = (e.item?.rarity ?? '').toLowerCase();
    const kind: SoundKind = e.outcome === 'equipped' ? 'equip'
      : /legend|mythic|unique|epic/.test(r) ? 'lootEpic'
      : /rare/.test(r) ? 'lootRare' : 'loot';
    this.limited(kind);
  }

  /** Polls the combat manager's recent arrays; each entry sounds once. */
  poll(): void {
    const attacks = this.combat?.recentAttacks ?? [];
    const abilities = this.combat?.recentAbilityEvents ?? [];
    if (!this.primed) {
      // Entries present at startup are history, not new sound.
      attacks.forEach(a => this.seen.add(a));
      abilities.forEach(a => this.seen.add(a));
      this.primed = true;
      return;
    }
    for (const a of attacks) {
      if (this.seen.has(a)) continue;
      this.seen.add(a);
      this.hitSound(a.damage <= 0 ? 'dodge' : a.wasCrit ? 'crit' : 'hit');
    }
    for (const ev of abilities) {
      if (this.seen.has(ev)) continue;
      this.seen.add(ev);
      if (ev.type === 'ability' && !ev.tick) this.abilitySound(ev.id, ev.name);
    }
  }

  abilitySound(id: string, name = ''): void {
    const s = `${id} ${name}`.toLowerCase();
    if (/fire|flame|burn|inferno|meteor/.test(s)) this.play('fire');
    else if (/frost|ice|freez|chill|blizzard/.test(s)) this.play('frost');
    else if (/heal|cure|mend|regrowth|restor/.test(s)) this.play('heal');
    else this.play('ability');
  }

  private hitSound(kind: SoundKind): void { this.limited(kind); }

  private limited(kind: SoundKind): void {
    const speed = this.combat?.speed ?? 1;
    if (speed >= 1000) return;
    if (speed > 1) {
      const t = this.now();
      this.hitTimes = this.hitTimes.filter(x => t - x < 1000);
      if (this.hitTimes.length >= MAX_HITS_PER_SECOND) return;
      this.hitTimes.push(t);
    }
    this.play(kind);
  }

  /** Plays a sound if enabled, a gesture happened and an AudioContext exists. */
  protected play(kind: SoundKind): void {
    if (!this.enabled || !this.gestureSeen) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try { this.synth(ctx, this.master, kind); } catch (e) { if (isDevMode()) console.debug('audio: playback failed', e); }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (!this.gestureSeen) return null;
    try {
      const w: (typeof window & { webkitAudioContext?: typeof AudioContext }) | null =
        typeof window !== 'undefined' ? window : null;
      const Ctor = w ? (w.AudioContext || w.webkitAudioContext) : null;
      if (!Ctor) return null;
      this.ctx = new Ctor() as AudioContext;
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
    } catch { this.ctx = null; this.master = null; }
    return this.ctx;
  }

  private applyVolume(): void {
    if (this.master) this.master.gain.value = this.enabled ? this.volume : 0;
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (typeof p.enabled === 'boolean') this.enabled$.next(p.enabled);
      if (typeof p.volume === 'number' && isFinite(p.volume)) {
        this.volume$.next(Math.min(1, Math.max(0, p.volume)));
      }
    } catch { /* ignore */ }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: this.enabled, volume: this.volume }));
    } catch { /* ignore */ }
  }

  // ---- synthesis ----
  private tone(ctx: AudioContext, out: AudioNode, o: {
    type?: OscillatorType; f0: number; f1?: number; at?: number; dur: number; gain?: number;
  }): void {
    const t = ctx.currentTime + (o.at ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.3, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + o.dur + 0.02);
  }

  private noise(ctx: AudioContext, out: AudioNode, o: {
    at?: number; dur: number; gain?: number; freq: number; q?: number; filter?: BiquadFilterType;
  }): void {
    const t = ctx.currentTime + (o.at ?? 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * o.dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = o.filter ?? 'bandpass';
    f.frequency.value = o.freq;
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.gain ?? 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t);
  }

  private synth(ctx: AudioContext, out: AudioNode, kind: SoundKind): void {
    const arp = (notes: number[], step: number, type: OscillatorType, dur: number, gain = 0.2) =>
      notes.forEach((f, i) => this.tone(ctx, out, { type, f0: f, at: i * step, dur, gain }));
    switch (kind) {
      case 'hit':
        this.noise(ctx, out, { dur: 0.08, freq: 900, gain: 0.25 });
        this.tone(ctx, out, { type: 'square', f0: 220, f1: 110, dur: 0.08, gain: 0.12 });
        break;
      case 'crit':
        this.noise(ctx, out, { dur: 0.12, freq: 3000, q: 2, gain: 0.3 });
        this.tone(ctx, out, { type: 'sawtooth', f0: 700, f1: 300, dur: 0.14, gain: 0.18 });
        break;
      case 'dodge':
        this.noise(ctx, out, { dur: 0.22, freq: 1500, q: 0.8, gain: 0.15 });
        break;
      case 'monsterDeath':
        this.tone(ctx, out, { f0: 140, f1: 40, dur: 0.3, gain: 0.45 });
        this.noise(ctx, out, { dur: 0.15, freq: 300, filter: 'lowpass', gain: 0.2 });
        break;
      case 'playerDeath':
        this.tone(ctx, out, { type: 'triangle', f0: 440, f1: 90, dur: 0.9, gain: 0.35 });
        break;
      case 'levelUp': arp([523, 659, 784, 1047], 0.09, 'triangle', 0.25); break;
      case 'loot': arp([1319, 1760, 2349], 0.06, 'sine', 0.2, 0.15); break;
      case 'boss':
        this.tone(ctx, out, { type: 'sawtooth', f0: 196, dur: 0.6, gain: 0.25 });
        this.tone(ctx, out, { type: 'sawtooth', f0: 294, at: 0.35, dur: 0.8, gain: 0.25 });
        break;
      case 'achievement':
        arp([523, 659, 784], 0.12, 'square', 0.2, 0.12);
        this.tone(ctx, out, { type: 'square', f0: 1047, at: 0.36, dur: 0.5, gain: 0.15 });
        break;
      case 'reforge':
        this.noise(ctx, out, { dur: 0.1, freq: 2500, gain: 0.35 });
        this.tone(ctx, out, { type: 'square', f0: 880, dur: 0.5, gain: 0.15 });
        this.tone(ctx, out, { type: 'square', f0: 1318, dur: 0.4, gain: 0.1 });
        break;
      case 'fire':
        this.noise(ctx, out, { dur: 0.4, freq: 600, q: 0.6, gain: 0.3 });
        this.tone(ctx, out, { type: 'sawtooth', f0: 200, f1: 500, dur: 0.3, gain: 0.12 });
        break;
      case 'frost':
        arp([2093, 1760, 2637], 0.05, 'sine', 0.3, 0.12);
        this.noise(ctx, out, { dur: 0.25, freq: 6000, filter: 'highpass', gain: 0.1 });
        break;
      case 'lootRare': arp([1175, 1568, 2093], 0.06, 'sine', 0.22, 0.18); break;
      case 'lootEpic':
        arp([1047, 1319, 1568, 2093], 0.07, 'triangle', 0.3, 0.2);
        this.tone(ctx, out, { type: 'sine', f0: 3136, at: 0.3, dur: 0.4, gain: 0.1 });
        break;
      case 'equip':
        this.noise(ctx, out, { dur: 0.07, freq: 1800, gain: 0.2 });
        this.tone(ctx, out, { type: 'triangle', f0: 330, f1: 520, dur: 0.1, gain: 0.15 });
        break;
      case 'bounty': arp([659, 880, 1175], 0.07, 'square', 0.18, 0.1); break;
      case 'purchase':
        this.tone(ctx, out, { type: 'sine', f0: 1568, dur: 0.08, gain: 0.15 });
        this.tone(ctx, out, { type: 'sine', f0: 2093, at: 0.07, dur: 0.15, gain: 0.15 });
        break;
      case 'relicEquip':
        this.tone(ctx, out, { type: 'triangle', f0: 392, f1: 784, dur: 0.35, gain: 0.2 });
        this.tone(ctx, out, { type: 'sine', f0: 1175, at: 0.2, dur: 0.4, gain: 0.12 });
        break;
      case 'heal': arp([587, 740, 880], 0.08, 'sine', 0.3, 0.2); break;
      default:
        this.tone(ctx, out, { type: 'triangle', f0: 400, f1: 800, dur: 0.2, gain: 0.2 });
    }
  }
}
