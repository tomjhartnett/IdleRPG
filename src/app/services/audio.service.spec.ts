import { NgZone } from '@angular/core';
import { Subject } from 'rxjs';
import { AudioService, SoundKind } from './audio.service';
import { GameEventsService } from './game-events.service';

class TestAudio extends AudioService {
  played: SoundKind[] = [];
  protected override play(kind: SoundKind): void { this.played.push(kind); super.play(kind); }
}

describe('AudioService', () => {
  let events: GameEventsService;
  let unlocked: Subject<any>;
  let combat: any;
  let svc: TestAudio;
  let clock: number;

  const atk = (damage = 1, wasCrit = false) =>
    ({ damage, source: 'monster', timestamp: 1, wasCrit });

  beforeEach(() => {
    localStorage.removeItem('idleRpg_audio');
    events = new GameEventsService();
    unlocked = new Subject();
    combat = { speed: 1, recentAttacks: [], recentAbilityEvents: [] };
    clock = 0;
    svc = new TestAudio(events, { unlockedNow$: unlocked } as any, combat, new NgZone({}));
    svc.now = () => clock;
  });
  afterEach(() => svc.ngOnDestroy());

  it('defaults to enabled at 0.4 and persists settings', () => {
    expect(svc.enabled).toBeTrue();
    expect(svc.volume).toBe(0.4);
    svc.setEnabled(false); svc.setVolume(0.7);
    expect(JSON.parse(localStorage.getItem('idleRpg_audio')!)).toEqual({ enabled: false, volume: 0.7 });
    const other = new TestAudio(events, { unlockedNow$: unlocked } as any, combat, new NgZone({}));
    expect(other.enabled).toBeFalse();
    expect(other.volume).toBe(0.7);
    other.ngOnDestroy();
  });

  it('creates no context before a gesture', () => {
    events.emit({ type: 'levelUp', level: 2 });
    expect((svc as any).ctx).toBeNull();
    expect((svc as any).gestureSeen).toBeFalse();
  });

  it('maps events to sounds', () => {
    events.emit({ type: 'death' });
    events.emit({ type: 'levelUp', level: 2 });
    events.emit({ type: 'bossClear', level: 5, firstClear: true });
    events.emit({ type: 'setPieceGained', setId: 'x' });
    events.emit({ type: 'reinforce', newLevel: 3 });
    unlocked.next({});
    expect(svc.played).toEqual(['playerDeath', 'levelUp', 'boss', 'loot', 'reforge', 'achievement']);
  });

  it('logs a dev-mode debug line and does not throw when synth fails', () => {
    const debug = spyOn(console, 'debug');
    (svc as any).gestureSeen = true;
    (svc as any).ctx = {};
    (svc as any).master = {};
    (svc as any).synth = () => { throw new Error('boom'); };
    expect(() => svc.abilitySound('cleave')).not.toThrow();
    expect(debug).toHaveBeenCalledTimes(1);
    expect(debug.calls.mostRecent().args[0]).toBe('audio: playback failed');
  });

  it('picks ability flavours by id', () => {
    svc.abilitySound('fireball'); svc.abilitySound('frost_nova');
    svc.abilitySound('healing_touch'); svc.abilitySound('cleave');
    expect(svc.played).toEqual(['fire', 'frost', 'heal', 'ability']);
  });

  it('plays each polled entry once, with crit and dodge', () => {
    svc.poll();
    combat.recentAttacks.push(atk(5), atk(9, true), atk(0));
    svc.poll(); svc.poll();
    expect(svc.played).toEqual(['hit', 'crit', 'dodge']);
  });

  it('rate limits hits above 1x and skips them at 1000x', () => {
    svc.poll();
    combat.speed = 5;
    for (let i = 0; i < 20; i++) combat.recentAttacks.push(atk());
    svc.poll();
    expect(svc.played.length).toBe(6);
    clock = 1500;
    combat.recentAttacks.push(atk());
    svc.poll();
    expect(svc.played.length).toBe(7);
    combat.speed = 1000;
    combat.recentAttacks.push(atk());
    svc.poll();
    expect(svc.played.length).toBe(7);
  });

  const drop = (rarity: string, outcome: string) => ({
    type: 'loot', item: { name: 'x', rarity, level: 1, slot: 'weapon', iconPath: '' }, outcome } as any);

  it('scales loot cues by rarity and silences discarded drops', () => {
    events.emit(drop('Common', 'vaulted'));
    events.emit(drop('Rare', 'pending'));
    events.emit(drop('Epic', 'vaulted'));
    events.emit(drop('Epic', 'equipped'));
    events.emit(drop('Epic', 'discarded'));
    events.emit(drop('Epic', 'absorbed'));
    expect(svc.played).toEqual(['loot', 'lootRare', 'lootEpic', 'equip']);
  });

  it('plays the equip cue once for an equipped drop, and nothing when muted', () => {
    svc.onGesture();
    const synth = spyOn<any>(svc, 'synth');
    events.emit(drop('Rare', 'equipped'));
    expect(svc.played).toEqual(['equip']);
    expect(synth).toHaveBeenCalledTimes(1);
    svc.setEnabled(false);
    events.emit(drop('Rare', 'equipped'));
    expect(synth).toHaveBeenCalledTimes(1);
  });

  it('rate limits loot cues above 1x', () => {
    combat.speed = 5;
    for (let i = 0; i < 20; i++) events.emit(drop('Epic', 'vaulted'));
    expect(svc.played.length).toBe(6);
    combat.speed = 1000;
    clock = 5000;
    events.emit(drop('Epic', 'vaulted'));
    expect(svc.played.length).toBe(6);
  });

  it('cue plays caller sounds and toggleMute flips and persists', () => {
    svc.cue('bounty'); svc.cue('purchase'); svc.cue('relicEquip');
    expect(svc.played).toEqual(['bounty', 'purchase', 'relicEquip']);
    svc.toggleMute();
    expect(svc.enabled).toBeFalse();
    expect(JSON.parse(localStorage.getItem('idleRpg_audio')!).enabled).toBeFalse();
    svc.toggleMute();
    expect(svc.enabled).toBeTrue();
  });

  it('is a safe no-op without AudioContext', () => {
    const w = window as any;
    const saved = [w.AudioContext, w.webkitAudioContext];
    w.AudioContext = undefined; w.webkitAudioContext = undefined;
    try {
      svc.onGesture();
      expect(() => events.emit({ type: 'levelUp', level: 2 })).not.toThrow();
      expect((svc as any).ctx).toBeNull();
    } finally { [w.AudioContext, w.webkitAudioContext] = saved; }
  });
});
