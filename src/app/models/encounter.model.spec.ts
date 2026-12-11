import {
  ENCOUNTER_TIERS,
  TIER_ORDER,
  RISK_POLICIES,
  RiskPolicy,
  estimateWinChance,
  dangerFromWinChance,
  expectedLootRate,
  rollTier,
  rollAffixes,
  planEncounter,
  allowedTiersAfterDeaths
} from './encounter.model';
import { ALL_AFFIX_IDS, affixDangerWeight, affixLootBonus } from './monster-affix.model';
import { withSeededRandom } from '../utils/combat-math';

/** Deterministic RNG for tests that need a specific stream. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Encounter tiers', () => {
  it('increase power and loot together', () => {
    for (let i = 1; i < TIER_ORDER.length; i++) {
      const previous = ENCOUNTER_TIERS[TIER_ORDER[i - 1]];
      const current = ENCOUNTER_TIERS[TIER_ORDER[i]];

      expect(current.powerMultiplier).toBeGreaterThan(previous.powerMultiplier);
      expect(current.lootMultiplier).toBeGreaterThan(previous.lootMultiplier);
    }
  });

  it('keeps most encounters comfortable', () => {
    // The idle loop should stay comfortable; danger is the exception, not the rule.
    const total = TIER_ORDER.reduce((sum, t) => sum + ENCOUNTER_TIERS[t].baseWeight, 0);
    const safe = ENCOUNTER_TIERS['Weak'].baseWeight + ENCOUNTER_TIERS['Standard'].baseWeight;

    expect(safe / total).toBeGreaterThan(0.7);
  });

  it('describes enemy strength relative to the player, not the outcome', () => {
    const expected: Record<string, string> = {
      Weak: 'Much weaker than you.',
      Standard: 'About your level.',
      Strong: 'Stronger than you.',
      Elite: 'Much stronger than you.',
      Nemesis: 'Far stronger than you.'
    };
    for (const t of TIER_ORDER) {
      const text = ENCOUNTER_TIERS[t].description;
      expect(text).toBe(expected[t]);
      expect(text).not.toMatch(/win|loss|lose|die|death|danger|risk|always|safe/i);
    }
  });

  it('gives only the harder tiers affixes', () => {
    expect(ENCOUNTER_TIERS['Weak'].affixCount).toBe(0);
    expect(ENCOUNTER_TIERS['Standard'].affixCount).toBe(0);
    expect(ENCOUNTER_TIERS['Strong'].affixCount).toBeGreaterThan(0);
    expect(ENCOUNTER_TIERS['Nemesis'].affixCount)
      .toBeGreaterThan(ENCOUNTER_TIERS['Strong'].affixCount);
  });
});

describe('Win chance estimation', () => {
  it('is near certain when the player massively outclasses the monster', () => {
    expect(estimateWinChance(1000, 5000, 100, 5)).toBeGreaterThan(0.95);
  });

  it('is near hopeless when the monster massively outclasses the player', () => {
    expect(estimateWinChance(10, 100, 5000, 500)).toBeLessThan(0.05);
  });

  it('is roughly even when both sides need the same time to kill', () => {
    // 1000 hp / 100 dps = 10s to kill; 1000 ehp / 100 dps = 10s to die.
    const chance = estimateWinChance(100, 1000, 1000, 100);
    expect(chance).toBeGreaterThan(0.4);
    expect(chance).toBeLessThan(0.6);
  });

  it('never returns a value outside 0..1', () => {
    const samples = [
      estimateWinChance(0, 100, 100, 10),
      estimateWinChance(100, 0, 100, 10),
      estimateWinChance(100, 100, 0, 10),
      estimateWinChance(100, 100, 100, 0),
      estimateWinChance(1e9, 1e9, 1, 1)
    ];
    samples.forEach(chance => {
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    });
  });

  it('drops when affixes are present', () => {
    const plain = estimateWinChance(100, 1000, 900, 100, []);
    const affixed = estimateWinChance(100, 1000, 900, 100, ['brutal', 'frenzied']);

    expect(affixed).toBeLessThan(plain);
  });
});

describe('Danger rating', () => {
  it('buckets win chance into three bands', () => {
    expect(dangerFromWinChance(0.95)).toBe('Favored');
    expect(dangerFromWinChance(0.70)).toBe('Even');
    expect(dangerFromWinChance(0.20)).toBe('Dangerous');
  });

  it('is monotonic', () => {
    const order = ['Dangerous', 'Even', 'Favored'];
    let lastIndex = -1;
    for (let chance = 0; chance <= 1.0001; chance += 0.05) {
      const index = order.indexOf(dangerFromWinChance(Math.min(1, chance)));
      expect(index).toBeGreaterThanOrEqual(lastIndex);
      lastIndex = index;
    }
  });
});

describe('Expected loot rate', () => {
  it('prefers the safe fight when the risky one is a coin flip', () => {
    // The scenario from the design notes: a 95%/1x/5s fight versus a 40%/2x/12s fight.
    const standard = expectedLootRate(0.95, 1.0, 5, 5);
    const elite = expectedLootRate(0.40, 2.0, 12, 5);

    expect(standard).toBeGreaterThan(elite);
  });

  it('prefers the risky fight when the player can actually win it', () => {
    const standard = expectedLootRate(0.98, 1.0, 5, 5);
    const elite = expectedLootRate(0.85, 2.0, 6, 5);

    expect(elite).toBeGreaterThan(standard);
  });

  it('punishes losses through recovery time', () => {
    const noRecovery = expectedLootRate(0.5, 2.0, 10, 0);
    const withRecovery = expectedLootRate(0.5, 2.0, 10, 20);

    expect(withRecovery).toBeLessThan(noRecovery);
  });

  it('is zero when the player cannot win', () => {
    expect(expectedLootRate(0, 3.0, 10, 5)).toBe(0);
  });

  it('means no single risk tier is optimal for every build', () => {
    // Elite costs ~1.9x the fight time for 2x the loot, so it is close to break-even by
    // design and the win chance decides it. The property that matters is that Elite gets
    // relatively *better* as the build improves - if the ranking were the same for every
    // build, the risk choice would be decoration.
    const weakBuild = {
      Standard: expectedLootRate(0.90, 1.0, 6, 8),
      Elite: expectedLootRate(0.25, 2.0, 11.4, 8)
    };
    const strongBuild = {
      Standard: expectedLootRate(0.99, 1.0, 2, 8),
      Elite: expectedLootRate(0.97, 2.0, 3.8, 8)
    };

    // A weak build is clearly better off staying safe.
    expect(weakBuild.Standard).toBeGreaterThan(weakBuild.Elite);

    // A strong build closes the gap and pulls ahead.
    const weakRatio = weakBuild.Elite / weakBuild.Standard;
    const strongRatio = strongBuild.Elite / strongBuild.Standard;

    expect(strongRatio).toBeGreaterThan(weakRatio);
    expect(strongRatio).toBeGreaterThan(1);
  });
});

describe('Tier rolling', () => {
  it('is deterministic for a given stream', () => {
    const a = Array.from({ length: 30 }, (_, i) => rollTier('Balanced', seeded(7 + i)));
    const b = Array.from({ length: 30 }, (_, i) => rollTier('Balanced', seeded(7 + i)));
    expect(a).toEqual(b);
  });

  it('never rolls Nemesis under the Safe policy', () => {
    const random = seeded(99);
    for (let i = 0; i < 500; i++) {
      expect(rollTier('Safe', random)).not.toBe('Nemesis');
    }
  });

  it('skews safe under Safe and risky under Reckless', () => {
    function distribution(policy: RiskPolicy) {
      const random = seeded(2024);
      const counts: Record<string, number> = {};
      for (let i = 0; i < 3000; i++) {
        const tier = rollTier(policy, random);
        counts[tier] = (counts[tier] ?? 0) + 1;
      }
      return counts;
    }

    const safe = distribution('Safe');
    const reckless = distribution('Reckless');

    const safeEasy = (safe['Weak'] ?? 0) + (safe['Standard'] ?? 0);
    const recklessEasy = (reckless['Weak'] ?? 0) + (reckless['Standard'] ?? 0);

    expect(safeEasy).toBeGreaterThan(recklessEasy);
    expect(reckless['Elite'] ?? 0).toBeGreaterThan(safe['Elite'] ?? 0);
  });

  it('respects a restricted tier list', () => {
    const random = seeded(5);
    for (let i = 0; i < 200; i++) {
      const tier = rollTier('Reckless', random, ['Weak', 'Standard']);
      expect(['Weak', 'Standard']).toContain(tier);
    }
  });
});

describe('Affix rolling', () => {
  it('returns the requested number of distinct affixes', () => {
    const random = seeded(11);
    for (let count = 0; count <= 4; count++) {
      const affixes = rollAffixes(count, random);
      expect(affixes.length).toBe(count);
      expect(new Set(affixes).size).toBe(count);
    }
  });

  it('cannot ask for more affixes than exist', () => {
    const affixes = rollAffixes(999, seeded(3));
    expect(affixes.length).toBe(ALL_AFFIX_IDS.length);
  });

  it('makes every affix contribute both danger and loot', () => {
    ALL_AFFIX_IDS.forEach(id => {
      expect(affixDangerWeight([id])).toBeGreaterThan(0);
      expect(affixLootBonus([id])).toBeGreaterThan(0);
    });
  });
});

describe('Encounter planning', () => {
  const strongPlayer = {
    playerDps: 1000,
    playerEhp: 8000,
    baseMonsterHp: 600,
    baseMonsterDps: 60
  };
  // Deliberately *marginal*, not hopeless: comfortable at Weak, in trouble at Nemesis.
  // A hopeless build would rate every tier Dangerous, so the policy could not matter.
  const marginalPlayer = {
    playerDps: 100,
    playerEhp: 900,
    baseMonsterHp: 800,
    baseMonsterDps: 90
  };

  it('scales loot with the tier and its affixes', () => {
    withSeededRandom(4, () => {
      for (let i = 0; i < 200; i++) {
        const plan = planEncounter('Balanced', Math.random, strongPlayer);
        expect(plan.lootMultiplier)
          .toBeGreaterThanOrEqual(ENCOUNTER_TIERS[plan.tier].lootMultiplier);
      }
    });
  });

  it('gives a strong player mostly favourable encounters', () => {
    const random = seeded(21);
    let favored = 0;
    const total = 400;

    for (let i = 0; i < total; i++) {
      if (planEncounter('Balanced', random, strongPlayer).danger === 'Favored') favored++;
    }

    expect(favored / total).toBeGreaterThan(0.6);
  });

  it('steers a marginal player away from danger under the Safe policy', () => {
    function dangerousShare(policy: RiskPolicy) {
      const random = seeded(33);
      let dangerous = 0;
      const total = 400;
      for (let i = 0; i < total; i++) {
        if (planEncounter(policy, random, marginalPlayer).danger === 'Dangerous') dangerous++;
      }
      return dangerous / total;
    }

    expect(dangerousShare('Safe')).toBeLessThan(dangerousShare('Reckless'));
  });

  it('still terminates when every encounter is dangerous', () => {
    // A hopeless build under Safe must not spin forever looking for a winnable fight.
    const hopeless = {
      playerDps: 1,
      playerEhp: 10,
      baseMonsterHp: 100000,
      baseMonsterDps: 10000
    };

    const random = seeded(77);
    for (let i = 0; i < 100; i++) {
      const plan = planEncounter('Safe', random, hopeless);
      expect(plan).toBeTruthy();
      expect(TIER_ORDER).toContain(plan.tier);
    }
  });
});

describe('Death fallback', () => {
  it('does not restrict tiers until deaths pile up', () => {
    expect(allowedTiersAfterDeaths(0)).toEqual(TIER_ORDER);
    expect(allowedTiersAfterDeaths(1)).toEqual(TIER_ORDER);
  });

  it('narrows to safer tiers as deaths accumulate', () => {
    expect(allowedTiersAfterDeaths(2).length).toBeLessThan(TIER_ORDER.length);
    expect(allowedTiersAfterDeaths(3).length).toBeLessThan(allowedTiersAfterDeaths(2).length);
    expect(allowedTiersAfterDeaths(5)).toEqual(['Weak']);
  });

  it('always leaves at least one winnable tier', () => {
    for (let deaths = 0; deaths <= 20; deaths++) {
      const allowed = allowedTiersAfterDeaths(deaths);
      expect(allowed.length).toBeGreaterThan(0);
      expect(allowed).toContain('Weak');
    }
  });
});

describe('Risk policies', () => {
  it('define a bias for every tier', () => {
    Object.values(RISK_POLICIES).forEach(policy => {
      TIER_ORDER.forEach(tier => {
        expect(policy.tierBias[tier]).toBeDefined();
        expect(policy.tierBias[tier]).toBeGreaterThanOrEqual(0);
      });
    });
  });

  it('only Safe avoids encounters outright', () => {
    expect(RISK_POLICIES['Safe'].avoidAtOrAbove).toBe('Dangerous');
    expect(RISK_POLICIES['Balanced'].avoidAtOrAbove).toBeNull();
    expect(RISK_POLICIES['Aggressive'].avoidAtOrAbove).toBeNull();
    expect(RISK_POLICIES['Reckless'].avoidAtOrAbove).toBeNull();
  });
});
