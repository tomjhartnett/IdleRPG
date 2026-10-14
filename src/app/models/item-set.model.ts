/**
 * Item Set System v1
 *
 * Item sets provide bonuses when wearing multiple pieces from the same set
 * - 2-piece, 4-piece, and 6-piece bonuses
 * - Sets use tags to interact with skills/relics
 * - Low drop weight + slot-based pity system
 */

export interface ItemSetBonus {
  pieces: number;           // Number of pieces required (2, 4, or 6)
  modifiers: SetModifier[]; // Bonuses granted
}

export interface SetModifier {
  type: 'stat' | 'damage' | 'skill' | 'special';
  stat?: string;            // For stat bonuses (e.g., 'strength', 'armor')
  value: number;            // Flat or percentage value
  isPercentage: boolean;    // True for % bonuses, false for flat
  description: string;      // User-friendly description
  tags?: string[];          // Tags for interactions (e.g., 'Physical', 'AOE')
}

export interface ItemSet {
  id: string;
  name: string;
  description: string;
  tier: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  bonuses: ItemSetBonus[];  // 2-piece, 4-piece, 6-piece bonuses
  slots: string[];          // Which slots are part of this set
  armorType?: 'Cloth' | 'Leather' | 'Mail' | 'Plate'; // Armour type of every armour piece in the set

  // Drop mechanics
  baseDropWeight: number;   // Base chance to drop
  pityCounter: number;      // Tracks drops without set piece
}

/**
 * Get active set bonuses for currently equipped items
 */
export function getActiveSetBonuses(
  equippedItems: Map<string, { setId?: string }>,
  allSets: ItemSet[]
): { setId: string; bonus: ItemSetBonus }[] {
  // Count pieces per set
  const setCounts = new Map<string, number>();

  equippedItems.forEach(item => {
    if (item.setId) {
      setCounts.set(item.setId, (setCounts.get(item.setId) || 0) + 1);
    }
  });

  // Determine active bonuses
  const activeBonuses: { setId: string; bonus: ItemSetBonus }[] = [];

  setCounts.forEach((count, setId) => {
    const set = allSets.find(s => s.id === setId);
    if (!set) return;

    // Get all bonuses that are active (have enough pieces)
    set.bonuses
      .filter(bonus => count >= bonus.pieces)
      .forEach(bonus => {
        activeBonuses.push({ setId, bonus });
      });
  });

  return activeBonuses;
}

/**
 * Calculate total stat bonuses from all active sets
 */
export function calculateSetStatBonuses(
  activeBonuses: { setId: string; bonus: ItemSetBonus }[]
): Map<string, { flat: number; percent: number }> {
  const bonuses = new Map<string, { flat: number; percent: number }>();

  activeBonuses.forEach(({ bonus }) => {
    bonus.modifiers
      .filter(mod => mod.type === 'stat' && mod.stat)
      .forEach(mod => {
        const stat = mod.stat!;
        const current = bonuses.get(stat) || { flat: 0, percent: 0 };

        if (mod.isPercentage) {
          current.percent += mod.value;
        } else {
          current.flat += mod.value;
        }

        bonuses.set(stat, current);
      });
  });

  return bonuses;
}

/** Non-player-stat effects a set can grant (percent values; skillLevels is flat levels). */
export const SET_EFFECT_STATS = ['critDamage', 'goldPercent', 'xpPercent', 'skillLevels'] as const;

export interface SetEffects { critDamage: number; goldPercent: number; xpPercent: number; skillLevels: number; }

/** Sum the effect (non-player-stat) modifiers of the active bonuses. */
export function calculateSetEffects(
  activeBonuses: { setId: string; bonus: ItemSetBonus }[]
): SetEffects {
  const out: SetEffects = { critDamage: 0, goldPercent: 0, xpPercent: 0, skillLevels: 0 };
  activeBonuses.forEach(({ bonus }) => bonus.modifiers.forEach(m => {
    if (m.type === 'stat' && m.stat && (SET_EFFECT_STATS as readonly string[]).includes(m.stat)) {
      out[m.stat as keyof SetEffects] += m.value;
    }
  }));
  return out;
}

/**
 * Check if a specific set bonus is active
 */
export function isSetBonusActive(
  setId: string,
  pieces: number,
  activeBonuses: { setId: string; bonus: ItemSetBonus }[]
): boolean {
  return activeBonuses.some(
    ab => ab.setId === setId && ab.bonus.pieces === pieces
  );
}

/**
 * Get all modifiers with a specific tag
 */
export function getModifiersByTag(
  activeBonuses: { setId: string; bonus: ItemSetBonus }[],
  tag: string
): SetModifier[] {
  const modifiers: SetModifier[] = [];

  activeBonuses.forEach(({ bonus }) => {
    bonus.modifiers
      .filter(mod => mod.tags?.includes(tag))
      .forEach(mod => modifiers.push(mod));
  });

  return modifiers;
}

/**
 * Update pity counter for set drops
 */
export function updateSetPity(
  set: ItemSet,
  droppedSetPiece: boolean
): void {
  if (droppedSetPiece) {
    set.pityCounter = 0;
  } else {
    set.pityCounter++;
  }
}

/**
 * Calculate drop weight with pity bonus
 */
export function getDropWeightWithPity(set: ItemSet): number {
  // Every 10 drops without a piece increases weight by 10%
  const pityBonus = Math.floor(set.pityCounter / 10) * 0.1;
  return set.baseDropWeight * (1 + pityBonus);
}

/**
 * Item set database
 */
export const ITEM_SETS: ItemSet[] = [
  // === WARRIOR SETS ===
  {
    id: 'berserker_rage',
    armorType: 'Plate',
    name: "Berserker's Rage",
    description: 'Forged in the heat of battle, this armor channels raw fury into devastating power.',
    tier: 'Epic',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'strength',
            value: 20,
            isPercentage: false,
            description: '+20 Strength'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'strength',
            value: 15,
            isPercentage: true,
            description: '+15% Strength'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'critDamage',
            value: 25,
            isPercentage: true,
            description: '+25% Critical Damage'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'],
    baseDropWeight: 0.05,
    pityCounter: 0
  },

  {
    id: 'guardian_bulwark',
    armorType: 'Plate',
    name: "Guardian's Bulwark",
    description: 'Ancient plates blessed by protectors, offering unbreakable defense.',
    tier: 'Epic',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'armor',
            value: 50,
            isPercentage: false,
            description: '+50 Armor'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'stamina',
            value: 15,
            isPercentage: true,
            description: '+15% Stamina',
            tags: ['Defensive']
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'armor',
            value: 25,
            isPercentage: true,
            description: '+25% Armor'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'],
    baseDropWeight: 0.05,
    pityCounter: 0
  },

  // === ROGUE SETS ===
  {
    id: 'shadow_dance',
    armorType: 'Leather',
    name: 'Shadow Dance',
    description: 'Woven from darkness itself, these leathers blur the line between seen and unseen.',
    tier: 'Epic',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'agility',
            value: 20,
            isPercentage: false,
            description: '+20 Agility'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'crit',
            value: 10,
            isPercentage: true,
            description: '+10% Critical Strike rating (more crit chance)'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'critDamage',
            value: 50,
            isPercentage: true,
            description: '+50% Critical Damage'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'],
    baseDropWeight: 0.05,
    pityCounter: 0
  },

  {
    id: 'assassins_whisper',
    armorType: 'Leather',
    name: "Assassin's Whisper",
    description: 'Deadly precision embodied in steel and shadow.',
    tier: 'Legendary',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'dodge',
            value: 10,
            isPercentage: true,
            description: '+10% Dodge rating'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'skillLevels',
            value: 1,
            isPercentage: false,
            description: '+1 level to all your unlocked skills'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'skillLevels',
            value: 1,
            isPercentage: false,
            description: '+1 more skill level (+2 total from this set)'
          },
          {
            type: 'stat',
            stat: 'xpPercent',
            value: 10,
            isPercentage: true,
            description: '+10% XP'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Neck'],
    baseDropWeight: 0.02,
    pityCounter: 0
  },

  // === MAGE SETS ===
  {
    id: 'arcane_ascendance',
    armorType: 'Cloth',
    name: 'Arcane Ascendance',
    description: 'Robes pulsing with raw magical energy, channeling the very essence of arcane power.',
    tier: 'Epic',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'intellect',
            value: 20,
            isPercentage: false,
            description: '+20 Intellect'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'intellect',
            value: 15,
            isPercentage: true,
            description: '+15% Intellect'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'skillLevels',
            value: 1,
            isPercentage: false,
            description: '+1 level to all your unlocked skills'
          },
          {
            type: 'stat',
            stat: 'spirit',
            value: 20,
            isPercentage: true,
            description: '+20% Spirit'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'],
    baseDropWeight: 0.05,
    pityCounter: 0
  },

  {
    id: 'elementalists_wrath',
    armorType: 'Mail',
    name: "Elementalist's Wrath",
    description: 'Infused with the fury of fire, frost, and lightning.',
    tier: 'Legendary',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'spirit',
            value: 15,
            isPercentage: true,
            description: '+15% Spirit',
            tags: ['Magical']
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'intellect',
            value: 25,
            isPercentage: true,
            description: '+25% Intellect'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'skillLevels',
            value: 2,
            isPercentage: false,
            description: '+2 levels to all your unlocked skills'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Trinket'],
    baseDropWeight: 0.02,
    pityCounter: 0
  },

  // === UNIVERSAL SET ===
  {
    id: 'eternal_wanderer',
    armorType: 'Mail',
    name: 'Eternal Wanderer',
    description: 'Timeless equipment that adapts to any fighting style.',
    tier: 'Mythic',
    bonuses: [
      {
        pieces: 2,
        modifiers: [
          {
            type: 'stat',
            stat: 'strength',
            value: 10,
            isPercentage: true,
            description: '+10% Strength'
          },
          {
            type: 'stat',
            stat: 'agility',
            value: 10,
            isPercentage: true,
            description: '+10% Agility'
          }
        ]
      },
      {
        pieces: 4,
        modifiers: [
          {
            type: 'stat',
            stat: 'goldPercent',
            value: 20,
            isPercentage: true,
            description: '+20% Gold'
          },
          {
            type: 'stat',
            stat: 'xpPercent',
            value: 20,
            isPercentage: true,
            description: '+20% XP'
          },
          {
            type: 'stat',
            stat: 'spirit',
            value: 10,
            isPercentage: true,
            description: '+10% Spirit'
          },
          {
            type: 'stat',
            stat: 'intellect',
            value: 10,
            isPercentage: true,
            description: '+10% Intellect'
          },
          {
            type: 'stat',
            stat: 'stamina',
            value: 10,
            isPercentage: true,
            description: '+10% Stamina'
          }
        ]
      },
      {
        pieces: 6,
        modifiers: [
          {
            type: 'stat',
            stat: 'skillLevels',
            value: 1,
            isPercentage: false,
            description: '+1 level to all your unlocked skills'
          },
          {
            type: 'stat',
            stat: 'stamina',
            value: 10,
            isPercentage: true,
            description: '+10% Stamina (more HP)'
          }
        ]
      }
    ],
    slots: ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'],
    baseDropWeight: 0.01,
    pityCounter: 0
  }
];

/**
 * Get sets available for a player's class/level
 */
export function getAvailableSets(
  playerLevel: number,
  playerClass?: string
): ItemSet[] {
  // For now, all sets are available at level 10+
  // In future, could gate by class or level
  if (playerLevel < 10) {
    return [];
  }

  return [...ITEM_SETS];
}

/**
 * Get a random set for loot drop
 */
export function getRandomSet(availableSets: ItemSet[]): ItemSet | null {
  if (availableSets.length === 0) return null;

  // Calculate total weight with pity
  const totalWeight = availableSets.reduce(
    (sum, set) => sum + getDropWeightWithPity(set),
    0
  );

  // Random selection weighted by drop chance
  let random = Math.random() * totalWeight;

  for (const set of availableSets) {
    random -= getDropWeightWithPity(set);
    if (random <= 0) {
      return set;
    }
  }

  return availableSets[availableSets.length - 1];
}

