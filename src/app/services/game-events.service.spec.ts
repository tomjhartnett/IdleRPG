import { GameEvent, GameEventsService } from './game-events.service';

describe('GameEventsService', () => {
  it('delivers emitted events to every subscriber in order', () => {
    const svc = new GameEventsService();
    const a: GameEvent[] = [];
    const b: GameEvent[] = [];
    svc.events$.subscribe(e => a.push(e));
    svc.events$.subscribe(e => b.push(e));

    svc.emit({ type: 'death' });
    svc.emit({ type: 'levelUp', level: 5 });

    expect(a).toEqual([{ type: 'death' }, { type: 'levelUp', level: 5 }]);
    expect(b).toEqual(a);
  });

  it('does not replay past events to late subscribers', () => {
    const svc = new GameEventsService();
    svc.emit({ type: 'death' });
    const seen: GameEvent[] = [];
    svc.events$.subscribe(e => seen.push(e));
    expect(seen.length).toBe(0);
  });

  it('stops delivering after unsubscribe', () => {
    const svc = new GameEventsService();
    const seen: GameEvent[] = [];
    const sub = svc.events$.subscribe(e => seen.push(e));
    svc.emit({ type: 'death' });
    sub.unsubscribe();
    svc.emit({ type: 'death' });
    expect(seen.length).toBe(1);
  });
});
