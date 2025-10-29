# TODO 3 - Tutorial System & New Player Experience

## 🧪 TESTING IN PROGRESS (October 28, 2025)

### Tutorial System Foundation - READY FOR TESTING
**Status**: ✅ Built and deployed, awaiting user feedback

**What's Ready**:
- ✅ Tutorial overlay with dark background, spotlight, bouncing arrow
- ✅ 6 pre-configured tutorials (combat, items, smithing, relics, sets, prestige)
- ✅ Keyboard shortcuts (Enter/Esc)
- ✅ Progress tracking and step navigation
- ✅ Auto-triggers at levels 1, 3, 5, 10, 25, 50

**Critical Bug Fixed**:
- ✅ Save slot isolation: New games no longer inherit sets/prestige from other saves

**Testing Document**: See `USER_TESTING.md` for full testing checklist

**Current Focus**: Gathering user feedback on:
- Visual design (overlay darkness, colors, animations)
- Tutorial timing and triggers
- Content clarity and helpfulness
- UX and controls (keyboard, buttons, navigation)

---

## 🔄 Recent Changes (October 28, 2025)

### Set Collection System Overhaul ✅
**Completed**: Merged vault and conversion pages into unified set collection page

**Changes**:
- ✅ Visual item grid with hover tooltips (no longer always visible)
- ✅ Green borders for owned set pieces, red for not owned
- ✅ Smart buttons: "✓ Equipped" / "⚔️ Equip" / "💰 Buy"
- ✅ Complete sets count only when all 6 pieces collected
- ✅ Condensed vertical spacing for better visibility
- ✅ Loadouts tab hidden (functionality merged with sets)

### Set Item Drop Logic ✅
**Completed**: Bosses now give unique set pieces, never duplicates

**Changes**:
- ✅ Bosses every 25 levels drop set items
- ✅ Never drop duplicate pieces of same set
- ✅ Once all sets complete (all 6 pieces each), bosses drop +10 level set items for upgrades
- ✅ Set items automatically added to vault on drop

### Auto-Filter & Item Absorption ✅
**Completed**: Set items never discarded, intelligent upgrade system

**Changes**:
- ✅ Set items ALWAYS added to vault, never thrown away
- ✅ Higher level non-set items absorbed to upgrade vault set items
- ✅ Auto-upgrade option: "Auto-absorb items to upgrade set items?"
- ✅ Button text clarifies: "Set items NEVER discarded"
- ✅ Vault set items automatically upgrade when higher level item drops in that slot

**Impact on Tutorial**:
- Tutorial should explain set vault system
- Tutorial should explain auto-absorption mechanics
- Tutorial should show how bosses drop guaranteed set pieces
- Tutorial should explain why sets are valuable (never lose them, can upgrade infinitely)

---

## 🎯 Vision
Create a seamless onboarding experience that teaches players the game mechanics progressively without overwhelming them, while adding quality-of-life improvements that make the game enjoyable for both new and veteran players.

---

## 📊 Current Pain Points Analysis

### New Player Confusion
1. **Too Many Systems At Once**: All tabs/features visible immediately, overwhelming
2. **No Guidance**: Players don't know what to do first or how mechanics work
3. **Hidden Mechanics**: Prestige, research, relics unlock with no explanation
4. **Stat Confusion**: 5+ stats, no clear explanation of what they do
5. **Item Comparison**: Hard to tell if an item is better without percentages
6. **Set Items**: Players don't know sets exist or how to collect them
7. **Unclear Progression**: No sense of what to work toward next

### UI/UX Issues
1. **Information Overload**: Combat log scrolls too fast, important info lost
2. **No Tooltips**: Icons and buttons lack hover explanations
3. **Hidden Features**: Vault, loadouts, smithing not discoverable
4. **Mobile Unfriendly**: Small tap targets, no touch optimizations
5. **No Search/Filter**: Inventory and bestiary hard to navigate
6. **Unclear Costs**: Smithing/research costs not clear before clicking
7. **No Undo**: Accidentally sold/destroyed items = lost forever

### Progression Issues
1. **Death Loop**: New players can get stuck dying repeatedly
2. **Slow Start**: First few levels feel grindy
3. **No Goals**: Unclear what milestones to aim for
4. **Rebirth Shock**: Prestige/rebirth loses everything with no warning
5. **Set Item Rarity**: Takes too long to find first set piece

---

## 🎓 Tutorial System Design

### Philosophy
- **Progressive Disclosure**: Show features only when unlocked
- **Learn By Doing**: Interactive tutorials > walls of text
- **Optional Help**: Veterans can skip, newbies can repeat
- **Contextual Tips**: Show help exactly when needed
- **Visual Highlights**: Draw attention to new features

### Tutorial Flow

```
Level 1: Combat Basics
  ↓
Level 3: Items & Inventory
  ↓
Level 5: Smithing Unlock
  ↓
Level 10: Relics Introduction
  ↓
Level 15: Set Items Explained
  ↓
Level 25: First Boss & Set Item
  ↓
Level 50: Prestige System
  ↓
Level 75: Advanced Optimization
```

---

## 📋 Task Breakdown

## PHASE 1: Tutorial System Foundation

### P1.1 - Tutorial Manager Service
**Priority**: P0 (Critical)

**Requirements**:
- [ ] Create `tutorial.service.ts` with tutorial state management
- [ ] Track which tutorials have been shown
- [ ] Track which features have been unlocked
- [ ] Persist tutorial state in save data
- [ ] Add "Skip Tutorial" and "Repeat Tutorial" options
- [ ] Implement tutorial step progression logic

**Data Structure**:
```typescript
{
  tutorialProgress: {
    completedTutorials: string[],
    skippedTutorials: string[],
    currentTutorial: string | null,
    showTips: boolean,
    firstTimeFlags: {
      firstCombat: boolean,
      firstLevelUp: boolean,
      firstItemEquip: boolean,
      firstDeath: boolean,
      firstBossKill: boolean,
      firstSetItem: boolean,
      // ... etc
    }
  }
}
```

**Tests**:
- [ ] Tutorial state persistence across save/load
- [ ] Tutorial skip functionality
- [ ] Tutorial progression triggers
- [ ] First-time flag tracking

---

### P1.2 - Tutorial Overlay Component
**Priority**: P0 (Critical)

**Requirements**:
- [ ] Create `tutorial-overlay.component.ts/html/css`
- [ ] Darkened background with spotlight on relevant element
- [ ] Animated arrow pointing to feature
- [ ] Text explanation box with step count (1/5, 2/5, etc.)
- [ ] "Next", "Skip Tutorial", "Previous" buttons
- [ ] Keyboard navigation (Enter = next, Esc = skip)
- [ ] Click-blocking on non-tutorial elements
- [ ] Mobile-friendly (swipe to advance)

**Visual Design**:
```
┌─────────────────────────────────────────┐
│  [DARKENED BACKGROUND]                  │
│                                         │
│     ╔═══════════════════╗              │
│     ║  HIGHLIGHTED      ║  ← Spotlight │
│     ║  ELEMENT          ║              │
│     ╚═══════════════════╝              │
│            ↑                            │
│      ┌─────┴────────────────┐          │
│      │ Tooltip Explanation  │          │
│      │ Step 2/5             │          │
│      │ [Prev] [Next] [Skip] │          │
│      └──────────────────────┘          │
└─────────────────────────────────────────┘
```

**Tests**:
- [ ] Overlay renders correctly
- [ ] Spotlight highlights correct element
- [ ] Navigation buttons work
- [ ] Keyboard shortcuts work
- [ ] Mobile swipe gestures work

---

### P1.3 - Inline Tooltips System
**Priority**: P0 (Critical)

**Requirements**:
- [ ] Create `tooltip.directive.ts` for hover/click tooltips
- [ ] Support for icons, stats, buttons, and features
- [ ] Rich HTML tooltips (not just text)
- [ ] Delayed show (300ms hover) and instant hide
- [ ] Smart positioning (avoid screen edges)
- [ ] Mobile: tap to show, tap outside to hide
- [ ] Keyboard accessible (tab focus shows tooltip)

**Tooltip Types**:
1. **Stat Tooltips**: "Strength: Increases physical damage by X%"
2. **Feature Tooltips**: "Smithing: Upgrade items for gold"
3. **Icon Tooltips**: "Combat", "Inventory", "Skills"
4. **Calculation Tooltips**: "DPS: (Str × 0.1 + Base) × Multipliers"
5. **Status Tooltips**: "HP: 450/500 - Regenerates 5/sec"

**Tests**:
- [ ] Tooltips show on hover
- [ ] Tooltips position correctly
- [ ] Tooltips hide appropriately
- [ ] Mobile tap behavior
- [ ] Keyboard accessibility

---

## PHASE 2: Progressive Feature Unlocking

### P2.1 - Feature Gating System
**Priority**: P0 (Critical)

**Requirements**:
- [ ] Hide tabs/features until unlocked
- [ ] Show "🔒 Unlocks at Level X" on locked features
- [ ] Animated unlock notification when feature unlocked
- [ ] Tutorial trigger when feature first unlocked
- [ ] Persistent unlock state in save data

**Feature Unlock Levels**:
```
Level 1:  Combat, Inventory tabs visible
Level 3:  Item filter options enabled
Level 5:  Smithing unlocked (notification + tutorial)
Level 10: Relics unlocked (notification + tutorial)
Level 15: Bestiary unlocked (notification + tutorial)
Level 20: Research Bank unlocked (notification + tutorial)
Level 25: First boss (tutorial on set items)
Level 50: Prestige unlocked (warning + tutorial)
Level 75: Set Vault explained
```

**Unlock Animation**:
```
🔓 NEW FEATURE UNLOCKED! 🔓
      SMITHING
   Upgrade your gear!
   [Click to Learn More]
```

**Tests**:
- [ ] Features hide when locked
- [ ] Features show at correct level
- [ ] Unlock notifications display
- [ ] Unlock state persists

---

### P2.2 - Contextual Help System
**Priority**: P1 (High)

**Requirements**:
- [ ] "?" Help button on each page
- [ ] Context-sensitive help text
- [ ] Links to related features
- [ ] Searchable help database
- [ ] Video/GIF demonstrations (optional)

**Help Content Pages**:
1. **Combat**: How fights work, auto-attack, crits, dodge
2. **Stats**: What each stat does, diminishing returns
3. **Items**: Rarity, quality, set items, comparison
4. **Smithing**: Reinforcement, costs, stat scaling
5. **Relics**: Equipping, leveling, ascending, bonuses
6. **Prestige**: What you keep, paths, tier progression
7. **Research**: Upgrades, credit farming, optimal builds
8. **Sets**: How to collect, bonuses, vault system

**Tests**:
- [ ] Help pages render correctly
- [ ] Search functionality works
- [ ] Links navigate properly

---

## PHASE 3: Specific Tutorials

### P3.1 - Combat Tutorial (Level 1)
**Priority**: P0 (Critical)

**Steps**:
1. "Welcome! Click the sword icon to view combat" → Highlight combat tab
2. "This is your character fighting a monster" → Show combat area
3. "HP bars show health. Don't let yours reach zero!" → Highlight HP
4. "You attack automatically. Wait for your first win!" → Wait for kill
5. "Victory! You gained XP and an item reward" → Show rewards
6. "Equip better items to get stronger" → Highlight inventory

**Completion Condition**: Kill first monster, equip first item

**Tests**:
- [ ] Tutorial triggers on new game
- [ ] Steps progress correctly
- [ ] Completion tracked

---

### P3.2 - Stats & Progression Tutorial (Level 3)
**Priority**: P0 (Critical)

**Steps**:
1. "You leveled up! You're getting stronger" → Celebrate level up
2. "Stats determine your power" → Highlight stat display
3. "Strength (red): Increases physical damage"
4. "Stamina (green): Increases max HP"
5. "Agility (blue): Increases crit & dodge"
6. "Intellect (purple): Increases spell damage & mana"
7. "Spirit (yellow): Increases mana regen & HP"
8. "Items give bonus stats - collect better gear!"

**Completion Condition**: View stats page, equip 3+ items

**Tests**:
- [ ] Tutorial triggers at level 3
- [ ] Stat explanations clear
- [ ] Completion tracked

---

### P3.3 - Smithing Tutorial (Level 5)
**Priority**: P0 (Critical)

**Steps**:
1. "🔓 SMITHING UNLOCKED! Upgrade your gear"
2. "Click the hammer icon" → Highlight smithing tab
3. "Reinforcement makes items stronger" → Show reinforcement UI
4. "Each level adds 10% to item stats" → Show calculation
5. "But it costs gold - spend wisely!" → Show cost
6. "Try upgrading your weapon" → Wait for upgrade
7. "Great! Upgraded items have +1, +2, etc." → Show item

**Completion Condition**: Reinforce an item once

**Tests**:
- [ ] Tutorial triggers at level 5
- [ ] Smithing mechanics explained
- [ ] First upgrade tracked

---

### P3.4 - Relics Tutorial (Level 10)
**Priority**: P0 (Critical)

**Steps**:
1. "🔓 RELICS UNLOCKED! Powerful passive items"
2. "Click the gem icon" → Highlight relics tab
3. "Relics provide permanent bonuses" → Show relic list
4. "ONE relic can be equipped at a time" → Highlight equipped
5. "Equipped relics gain XP and level up" → Show XP bar
6. "At level 50, relics ASCEND - boosting all relics!" → Show ascension
7. "Ascended relics provide bonuses even when not equipped"
8. "Choose your first relic" → Wait for equip

**Completion Condition**: Equip first relic

**Tests**:
- [ ] Tutorial triggers at level 10
- [ ] Relic system explained
- [ ] First equip tracked

---

### P3.5 - Set Items Tutorial (Level 25 - First Boss)
**Priority**: P0 (Critical)

**Steps**:
1. "🎯 BOSS APPROACHING! Level 25 is a milestone"
2. "Bosses are tough but give great rewards" → Show boss
3. "You won! Here's a SET ITEM!" → Highlight set item
4. "Set items have pink borders and special names"
5. "Collect multiple pieces of a set for bonuses" → Show sets page
6. "Each set gives bonuses at 2, 3, and 6 pieces"
7. "Set items are stored in the VAULT" → Show vault
8. "You can swap between set items for free!"

**Completion Condition**: Kill first boss, get first set item

**Tests**:
- [ ] Tutorial triggers on first boss
- [ ] Set system explained
- [ ] Vault introduced

---

### P3.6 - Prestige Tutorial (Level 50)
**Priority**: P0 (Critical)

**Steps**:
1. "🔓 PRESTIGE UNLOCKED! Ultimate power awaits"
2. "⚠️ WARNING: Prestige resets your level and items!"
3. "BUT you gain powerful permanent bonuses" → Show prestige page
4. "Choose a path: Blademaster, Juggernaut, Arcanist, or Stalker"
5. "Unlock tiers with Prestige XP (gained from kills)"
6. "Each tier gives 5% stat bonuses" → Show bonuses
7. "You keep: Prestige bonuses, ascended relics, set vault, research"
8. "You lose: Level, items, gold, equipped relics"
9. "Prestige when you feel ready - no rush!"

**Completion Condition**: View prestige page (don't force prestige)

**Tests**:
- [ ] Tutorial triggers at level 50
- [ ] Warning about reset is clear
- [ ] Prestige system explained

---

### P3.7 - Set Collection Tutorial (Level 25)
**Priority**: P0 (Critical - New System)

**Steps**:
1. "🎉 FIRST BOSS DEFEATED! You earned a SET ITEM!"
2. "Set items are special - they go to your VAULT" → Show sets page
3. "Your vault stores set items permanently - you never lose them!"
4. "Collect all 6 pieces of a set for powerful bonuses" → Show set grid
5. "Green border = You own this piece" → Highlight owned
6. "Red border = You don't have this yet" → Highlight not owned
7. "Click ⚔️ EQUIP to wear a set piece from your vault"
8. "Bosses appear every 25 levels and always drop set items"
9. "Once you collect all sets, bosses drop +10 level upgrades!"
10. "Hover over items to see their stats"

**Vault Mechanics Explained**:
- "Set items are saved in your vault forever"
- "Higher level items automatically upgrade your vault pieces"
- "Non-set items can be absorbed to level up vault sets"
- "Enable: 'Auto-absorb items to upgrade set items?' in filter"
- "Set items NEVER get discarded, even with auto-equip on"

**Set Bonuses Explained**:
```
Example: Berserker's Rage
2 pieces: +20 Strength
4 pieces: +15% Physical Damage
6 pieces: +25% Damage when below 50% HP

More pieces = more powerful!
```

**Completion Condition**: Equip first set item, view set bonuses

**Tests**:
- [ ] Tutorial triggers on first boss kill
- [ ] Set vault mechanics explained clearly
- [ ] Auto-absorption system explained
- [ ] Set bonuses shown with examples

---

## PHASE 4: Quality of Life Improvements

### P4.1 - Enhanced Combat Feedback
**Priority**: P1 (High)

**Requirements**:
- [ ] Damage numbers float up from combat (color-coded)
  - White: Normal damage
  - Yellow: Crit damage
  - Red: Damage taken
  - Green: Healing
- [ ] Sound effects (optional, with mute button)
  - Hit sound
  - Crit sound
  - Level up fanfare
  - Item drop chime
  - Boss music
- [ ] Combat log categories with filters
  - [x] Show All
  - [x] Damage Only
  - [x] Rewards Only
  - [x] Level Ups Only
- [ ] Boss health bar at top of screen
- [ ] Player death recap (what killed you, how to improve)

**Tests**:
- [ ] Damage numbers display correctly
- [ ] Sounds play appropriately
- [ ] Filters work correctly
- [ ] Death recap accurate

---

### P4.2 - Smart Item Comparison
**Priority**: P1 (High)

**Requirements**:
- [ ] Hover over inventory item shows comparison to equipped
  ```
  Main Hand:
  Current: Iron Sword Lv10 (50 dmg)
  New:     Steel Blade Lv12 (65 dmg) ▲+15 dmg
  
  Stats Comparison:
  Strength: 10 → 15 (▲+5)
  DPS:      25 → 32 (▲+7)
  
  [Equip] [Compare] [Destroy]
  ```
- [ ] Color-coded improvements (green ▲ = better, red ▼ = worse)
- [ ] Show total stat changes, not just item stats
- [ ] "Equip Best" button (auto-equip highest stat item per slot)
- [ ] Item scoring system (overall power rating)

**Tests**:
- [ ] Comparison tooltips accurate
- [ ] Color coding correct
- [ ] Equip best works
- [ ] Scoring sensible

---

### P4.3 - Improved Inventory Management
**Priority**: P1 (High)

**Requirements**:
- [ ] Sort buttons: By Level, By Rarity, By Slot, By Set
- [ ] Search box: Filter by name or stat
- [ ] Bulk actions: "Destroy All Common", "Destroy All Below Level X"
- [ ] Inventory capacity indicator: "45/100 items"
- [ ] Lock items to prevent accidental deletion
- [ ] "Mark as Junk" - items auto-destroy on new drops
- [ ] Quick equip: Double-click or drag-drop to equip

**Tests**:
- [ ] Sorting works correctly
- [ ] Search filters properly
- [ ] Bulk actions work
- [ ] Lock prevents deletion

---

### P4.4 - Bestiary Enhancements
**Priority**: P2 (Medium)

**Requirements**:
- [ ] Progress bars: "Brutal: 23/50 kills for next bonus"
- [ ] Affix encyclopedia: Show all affixes, locked until discovered
- [ ] Kill count leaderboard: Top 5 most killed affixes
- [ ] Search/filter bestiary by affix name
- [ ] "Farming targets": Highlight affixes close to next threshold
- [ ] Visual icons for each affix type

**Tests**:
- [ ] Progress bars accurate
- [ ] Search works
- [ ] Farming targets highlighted

---

### P4.5 - Loadout Quick-Swap
**Priority**: P2 (Medium)

**Requirements**:
- [ ] Hotkeys: F1/F2/F3 to swap loadouts
- [ ] Loadout preview: Hover shows what's in loadout
- [ ] Quick save: "Save Current Gear to Loadout 1"
- [ ] Loadout naming: "DPS Build", "Tank Build", "Boss Killer"
- [ ] Visual indicator of active loadout
- [ ] Loadout comparison: Side-by-side stat view

**Tests**:
- [ ] Hotkeys work
- [ ] Previews accurate
- [ ] Naming persists
- [ ] Comparison correct

---

### P4.6 - Progress Tracking & Goals
**Priority**: P1 (High)

**Requirements**:
- [ ] Goal tracker sidebar:
  ```
  📊 Current Goals:
  ☐ Reach Level 50 (43/50)
  ☐ Kill 5 bosses (3/5)
  ☐ Collect Flame Set (2/6)
  ☑ Unlock Smithing ✓
  ☐ Ascend first relic (Lv 32/50)
  ```
- [ ] Achievement system:
  - "First Blood" - Kill first monster
  - "Legendary Hunter" - Kill legendary monster
  - "Set Collector" - Complete a 6-piece set
  - "Master Smith" - Reinforce item to +10
  - "Relic Ascendant" - Ascend first relic
  - "Prestige Master" - Unlock all prestige tiers
  - 50+ achievements total
- [ ] Milestone rewards: Extra gold/items for hitting milestones
- [ ] Daily quests (optional): "Kill 100 monsters today"

**Tests**:
- [ ] Goals track correctly
- [ ] Achievements unlock appropriately
- [ ] Milestone rewards grant

---

### P4.7 - Mobile Optimizations
**Priority**: P2 (Medium)

**Requirements**:
- [ ] Larger tap targets (min 44x44px)
- [ ] Swipe gestures: Swipe left/right to change tabs
- [ ] Hamburger menu for navigation on small screens
- [ ] Collapsible sections to save screen space
- [ ] Portrait and landscape modes
- [ ] Touch-friendly sliders and inputs
- [ ] Prevent accidental zooming (viewport meta tags)

**Tests**:
- [ ] Tap targets sized correctly
- [ ] Swipe gestures work
- [ ] Responsive layout works
- [ ] No zoom issues

---

### P4.8 - Settings & Accessibility
**Priority**: P2 (Medium)

**Requirements**:
- [ ] Settings page with sections:
  - **Display**: Show percentages, show damage numbers, theme (dark/light)
  - **Performance**: Reduce animations, low-power mode
  - **Audio**: Master volume, SFX volume, music volume, mute all
  - **Gameplay**: Auto-combat speed, auto-equip, auto-filter
  - **Accessibility**: High contrast mode, larger text, reduce motion
  - **Data**: Export save, import save, reset tutorial, factory reset
- [ ] Color-blind friendly modes
- [ ] Dyslexia-friendly font option
- [ ] Screen reader support (ARIA labels)
- [ ] Keyboard-only navigation

**Tests**:
- [ ] Settings persist
- [ ] Accessibility features work
- [ ] Keyboard navigation complete

---

### P4.9 - Onboarding Improvements
**Priority**: P1 (High)

**Requirements**:
- [ ] Class selection screen before game starts
  - Show class descriptions
  - Show starting bonuses
  - Show recommended playstyle
  - Preview class abilities
- [ ] "New Player Mode" - extra tooltips and guidance
- [ ] "Veteran Mode" - minimal UI, advanced features visible
- [ ] Quick start: "Recommended Settings" button
- [ ] Name your character (optional)
- [ ] Character portrait selection (optional)

**Tests**:
- [ ] Class selection works
- [ ] Modes change UI appropriately
- [ ] Quick start applies settings

---

### P4.10 - Information Architecture
**Priority**: P1 (High)

**Requirements**:
- [ ] Clearer tab names:
  - "Combat" → "⚔️ Combat"
  - "Inventory" → "🎒 Gear"
  - "Skills" → "✨ Skills"
  - "Smithing" → "🔨 Upgrade"
  - "Relics" → "💎 Relics"
  - "Prestige" → "🌟 Prestige"
  - "Research" → "📚 Research"
  - "Bestiary" → "📖 Bestiary"
  - "Sets" → "⚡ Item Sets"
- [ ] Tab grouping: Combat | Character | Progression | Meta
- [ ] Breadcrumb navigation: "Home > Combat > Combat Log"
- [ ] "Back" button when drilling into details
- [ ] Consistent layout across all pages

**Tests**:
- [ ] Icons display correctly
- [ ] Grouping makes sense
- [ ] Navigation works

---

## PHASE 5: Advanced Features

### P5.1 - Statistics Dashboard
**Priority**: P2 (Medium)

**Requirements**:
- [ ] Stats page showing:
  - Total playtime
  - Total kills by type
  - Highest level reached
  - Most used items
  - Total gold earned/spent
  - Total damage dealt/taken
  - Fastest boss kill
  - Death count
  - Set completion progress
  - Achievement progress
- [ ] Graphs: XP over time, gold over time, kill rate
- [ ] Export stats as image or CSV

**Tests**:
- [ ] Stats track accurately
- [ ] Graphs render correctly
- [ ] Export works

---

### P5.2 - Build Calculator (External Tool)
**Priority**: P3 (Low)

**Requirements**:
- [ ] Separate page: /build-calculator
- [ ] Simulate different stat allocations
- [ ] Compare prestige paths
- [ ] Optimize for DPS, survivability, or balance
- [ ] Share builds via URL
- [ ] Import current build from save

**Tests**:
- [ ] Calculator accurate
- [ ] Sharing works
- [ ] Import works

---

### P5.3 - Community Features (Future)
**Priority**: P3 (Low)

**Requirements**:
- [ ] Leaderboards (fastest to level 100, highest DPS, etc.)
- [ ] Share achievements on social media
- [ ] Daily/weekly challenges
- [ ] Player profiles (if accounts added)
- [ ] Build sharing community page

**Tests**:
- [ ] Leaderboards update
- [ ] Sharing works
- [ ] Challenges track

---

## 🎨 Design Principles

### Tutorial Design
1. **Show, Don't Tell**: Interactive > reading
2. **Just-In-Time**: Teach when relevant
3. **Skippable**: Respect experienced players
4. **Repeatable**: Allow reviewing tutorials
5. **Progressive**: Build on previous knowledge

### UI/UX Design
1. **Clarity**: Clear labels, obvious actions
2. **Feedback**: Every action has visual/audio response
3. **Consistency**: Same patterns throughout
4. **Accessibility**: Usable by everyone
5. **Performance**: Fast, responsive, smooth

### Information Design
1. **Hierarchy**: Important info stands out
2. **Chunking**: Group related information
3. **Scannability**: Easy to skim and find info
4. **Color Coding**: Consistent color meanings
5. **Icons**: Visual aids for recognition

---

## 📏 Success Metrics

### New Player Retention
- **Goal**: 70%+ players reach level 10
- **Measure**: Track level progression per new save
- **Current**: Unknown (add analytics)

### Tutorial Completion
- **Goal**: 80%+ complete combat tutorial
- **Goal**: 60%+ complete smithing tutorial
- **Goal**: 40%+ complete prestige tutorial

### Player Feedback
- **Goal**: Gather feedback via in-game survey
- **Questions**: 
  - "How clear was the tutorial?" (1-5)
  - "What was most confusing?"
  - "What features did you discover late?"
  - "What would make the game better?"

### Performance
- **Goal**: Load time < 3 seconds
- **Goal**: 60 FPS during combat
- **Goal**: Mobile performance equivalent to desktop

---

## 🧪 Testing Requirements

### Unit Tests
- [ ] Tutorial service state management
- [ ] Feature unlock progression
- [ ] Help content rendering
- [ ] Achievement tracking
- [ ] Settings persistence

### Integration Tests
- [ ] Tutorial flow end-to-end
- [ ] Feature unlocks trigger tutorials
- [ ] Save/load preserves tutorial state
- [ ] Mobile gestures work correctly

### Manual Testing
- [ ] New player playthrough (0 → 100)
- [ ] Mobile testing on iOS/Android
- [ ] Accessibility testing with screen readers
- [ ] Usability testing with 5+ new players

---

## 📦 Implementation Priority

### P0 - Critical (Must Have)
1. Tutorial Manager Service
2. Tutorial Overlay Component
3. Inline Tooltips System
4. Feature Gating System
5. Combat Tutorial
6. Stats Tutorial
7. Enhanced Combat Feedback
8. Smart Item Comparison
9. Progress Tracking & Goals
10. Onboarding Improvements

### P1 - High (Should Have)
1. Contextual Help System
2. Smithing Tutorial
3. Relics Tutorial
4. Set Items Tutorial
5. Prestige Tutorial
6. Improved Inventory Management
7. Information Architecture

### P2 - Medium (Nice to Have)
1. Bestiary Enhancements
2. Loadout Quick-Swap
3. Mobile Optimizations
4. Settings & Accessibility
5. Statistics Dashboard

### P3 - Low (Future)
1. Build Calculator
2. Community Features

---

## 🚀 Estimated Timeline

### Sprint 1 (1 week): Foundation
- Tutorial service
- Tooltip directive
- Feature gating
- Combat tutorial

### Sprint 2 (1 week): Core Tutorials
- Stats tutorial
- Smithing tutorial
- Relics tutorial
- Set items tutorial

### Sprint 3 (1 week): QoL Basics
- Combat feedback
- Item comparison
- Inventory improvements
- Progress tracking

### Sprint 4 (1 week): Polish
- Prestige tutorial
- Help system
- Onboarding flow
- Information architecture

### Sprint 5 (1 week): Advanced
- Mobile optimizations
- Settings & accessibility
- Statistics dashboard
- Testing & bug fixes

**Total Estimated Time**: 5 weeks (with 1 developer)

---

## 💡 Innovation Ideas

### Tutorial Gamification
- [ ] XP for completing tutorials
- [ ] "Tutorial Champion" achievement
- [ ] Unlock cosmetics for 100% tutorial completion

### Adaptive Difficulty
- [ ] Tutorial length adjusts to player skill
- [ ] Skip basic combat if player wins first 3 fights easily
- [ ] Extra help if player dies multiple times

### Personality Quiz
- [ ] "What's your playstyle?" quiz before class selection
- [ ] Recommends class and prestige path based on answers
- [ ] "Aggressive", "Defensive", "Balanced", "Experimental"

### Mentor System
- [ ] NPC guide that gives contextual tips
- [ ] Different personalities based on class
- [ ] Can be silenced/dismissed by veterans

### Learning Curve Visualization
- [ ] Show player progress through game complexity
- [ ] "Novice → Intermediate → Advanced → Master"
- [ ] Unlock "hard mode" features at Master

---

## ⚠️ Risks & Mitigations

### Risk: Tutorial Fatigue
- **Impact**: Players skip important info
- **Mitigation**: Keep tutorials short (30s each), make skippable

### Risk: Feature Creep
- **Impact**: Too many tooltips, overwhelming
- **Mitigation**: Progressive disclosure, hide advanced tips until needed

### Risk: Mobile Performance
- **Impact**: Animations lag on older devices
- **Mitigation**: Performance mode, reduce animations option

### Risk: Accessibility Gaps
- **Impact**: Some players can't play
- **Mitigation**: WCAG 2.1 AA compliance, test with real users

### Risk: Tutorial Staleness
- **Impact**: Game changes, tutorials out of date
- **Mitigation**: Automated tests, regular review, version tutorials

---

## 📚 Resources Needed

### Design Assets
- Tutorial overlay graphics
- Pointer/arrow animations
- Achievement icons (50+)
- Help page illustrations
- Character portraits (optional)

### Audio Assets (Optional)
- Background music
- SFX: hit, crit, level up, unlock, boss
- Voiceover for tutorials (stretch goal)

### Content Writing
- Tutorial scripts (10+ tutorials)
- Help documentation (20+ pages)
- Achievement descriptions (50+)
- Tooltip text (100+ tooltips)
- Error messages & feedback

### External Libraries
- Animation library (GSAP or similar)
- Chart library (Chart.js for stats)
- Accessibility library (ally.js)
- Analytics (optional)

---

## 🎯 Definition of Done

A tutorial/feature is "done" when:
- [ ] Code written and reviewed
- [ ] Unit tests written and passing
- [ ] Integration tests passing
- [ ] Manually tested on desktop
- [ ] Manually tested on mobile
- [ ] Accessibility tested
- [ ] Documentation updated
- [ ] Analytics tracking added
- [ ] Approved by UX review
- [ ] Merged to main branch

---

## 📝 Notes

### Design Philosophy
This TODO is intentionally comprehensive to cover all aspects of new player experience. Not all features need to be implemented immediately - prioritize based on player feedback and data.

### Iterative Approach
Build → Test → Gather Feedback → Refine → Repeat

Release minimal tutorials first, then enhance based on real player confusion points.

### Player-Centric
Every decision should answer: "Does this help the player enjoy the game more?"

---

**Document Version**: 1.0
**Created**: October 28, 2025
**Status**: Planning Phase - Do Not Implement Yet
**Next Step**: Review with team, prioritize features, create implementation tickets

