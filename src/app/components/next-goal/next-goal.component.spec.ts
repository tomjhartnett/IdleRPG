import { GoalContext, pickNextGoal } from './next-goal.component';
import { generateBounty } from '../../models/bounty.model';

describe('pickNextGoal priority', () => {
  const done = () => { const b = generateBounty({ level: 5, kind: 'bossClear' }); b.progress = 1; return b; };
  const base: GoalContext = {
    level: 1, claimable: null, canReforge: false, researchAffordable: false,
    nextUnlock: { name: 'Smithing', level: 100 }, closestBounty: generateBounty({ level: 1, kind: 'kills' }),
  };

  it('claimable bounty wins over everything', () => {
    const g = pickNextGoal({ ...base, level: 24, claimable: done(), canReforge: true, researchAffordable: true });
    expect(g!.page).toBe('journal');
    expect(g!.text).toContain('Claim');
  });

  it('boss gate next', () => {
    const g = pickNextGoal({ ...base, level: 20, canReforge: true });
    expect(g!.text).toBe('Boss in 5 levels: Gnarlfang the Gnoll Chieftain');
  });

  it('then reforge, research, unlock, closest bounty', () => {
    expect(pickNextGoal({ ...base, canReforge: true, researchAffordable: true })!.page).toBe('smithing');
    expect(pickNextGoal({ ...base, researchAffordable: true })!.page).toBe('research');
    expect(pickNextGoal(base)!.text).toContain('Smithing');
    expect(pickNextGoal({ ...base, nextUnlock: null })!.page).toBe('journal');
    expect(pickNextGoal({ ...base, nextUnlock: null, closestBounty: null })).toBeNull();
  });
});
