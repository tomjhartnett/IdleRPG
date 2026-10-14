import { NewEventTracker, floatText, logLine } from './combat-log';

describe('combat log formatting', () => {
  it('formats player and monster hits', () => {
    expect(logLine({ source: 'monster', damage: 118, wasCrit: true }, 'Timber Wolf')).toBe('You hit Timber Wolf for 118 (crit)');
    expect(logLine({ source: 'player', damage: 18 }, 'Timber Wolf')).toBe('Timber Wolf hits you for 18');
    expect(logLine({ source: 'monster', damage: 12345 }, 'Imp')).toBe('You hit Imp for 12.3K');
  });
  it('formats dodges and heals', () => {
    expect(logLine({ source: 'player', damage: 0 }, 'Imp')).toBe("You dodge Imp's attack");
    expect(floatText({ source: 'player', type: 'heal', amount: 40 })).toEqual({ kind: 'heal', text: '+40' });
  });
  it('degrades gracefully on unknown events', () => {
    expect(floatText({ source: 'monster', type: 'ability', name: 'Cleave', amount: 50 })).toEqual({ kind: 'other', text: 'Cleave 50' });
    expect(logLine({ source: 'monster', type: 'status', name: 'Burning' }, 'Imp')).toBe('Burning');
    expect(floatText({ source: 'monster', type: 'mystery' })).toBeNull();
    expect(floatText(null)).toBeNull();
  });
  it('crit floats are marked', () => {
    expect(floatText({ source: 'monster', damage: 9, wasCrit: true })).toEqual({ kind: 'crit', text: '9!' });
  });
  it('tracker returns each event once', () => {
    const t = new NewEventTracker();
    const a = { source: 'monster', damage: 1 };
    expect(t.take([a]).length).toBe(1);
    expect(t.take([a, { source: 'player', damage: 2 }]).length).toBe(1);
  });
});
