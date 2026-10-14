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

## PHASE 1: Tutorial System Foundation ✅ COMPLETE

### P1.1 - Tutorial Manager Service ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Completed**:
- ✅ Created `tutorial.service.ts` with tutorial state management
- ✅ Track which tutorials have been shown
- ✅ Track which features have been unlocked
- ✅ Persist tutorial state in localStorage
- ✅ Add "Skip Tutorial" and "Finish" options
- ✅ Implement tutorial step progression logic
- ✅ Tutorial queue system to prevent overlapping tutorials
- ✅ Fast mode pause/resume during tutorials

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
      firstItemEquip: boolean,
      firstSmithingUse: boolean,
      firstRelicEquip: boolean,
      firstPrestigeView: boolean,
      firstSetItem: boolean,
      // ... etc
    }
  }
}
```

**Tests**:
- ✅ Tutorial state persistence across browser sessions
- ✅ Tutorial skip functionality
- ✅ Tutorial progression triggers
- ✅ First-time flag tracking
- ✅ Queue system prevents overlapping

---

### P1.2 - Tutorial Overlay Component ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Completed**:
- ✅ Created `tutorial-overlay.component.ts/html/css`
- ✅ Darkened background with spotlight on relevant element
- ✅ Pulsing glow highlight on target elements
- ✅ Text explanation box with step count (1/5, 2/5, etc.)
- ✅ "Next", "Skip Tutorial", "Previous" buttons
- ✅ Keyboard navigation (Enter = next, Esc = skip)
- ✅ Click-blocking on non-tutorial elements
- ✅ Tooltip follows mouse for inventory items
- ✅ Auto-navigation to correct pages

**Visual Design**: Implemented and tested

**Tests**:
- ✅ Overlay renders correctly
- ✅ Spotlight highlights correct element
- ✅ Navigation buttons work
- ✅ Keyboard shortcuts work
- ✅ Element highlighting with pulsing glow

---

### P1.3 - Inline Tooltips System ✅
**Priority**: P0 (Critical)  
**Status**: ✅ COMPLETE

**Completed**:
- ✅ Tooltip component for hover/click tooltips
- ✅ Support for items with full stat display
- ✅ Rich HTML tooltips with color-coded rarities
- ✅ Mouse-following tooltips
- ✅ Smart positioning (follows cursor)
- ✅ Item comparison tooltips (new vs current)

**Tooltip Types Implemented**:
1. ✅ **Item Tooltips**: Full item stats, rarity, quality %
2. ✅ **Comparison Tooltips**: Side-by-side item comparison
3. ✅ **Set Item Tooltips**: Shows set bonuses and pieces collected
4. ✅ **Skill Tooltips**: Skill descriptions and effects

**Tests**:
- ✅ Tooltips show on hover
- ✅ Tooltips follow mouse cursor
- ✅ Tooltips display item stats correctly
- ✅ Set bonuses shown properly

---

## PHASE 2: Progressive Feature Unlocking

### P2.1 - Feature Gating System ⏳
**Priority**: P0 (Critical)
**Status**: 🚧 IN PROGRESS

**Completed**:
- ✅ Created `FeatureUnlockService` with unlock tracking
- ✅ Feature unlock notification component with animations
- ✅ Integration with player level-up system
- ✅ Persistent unlock state in localStorage
- ✅ Save/load integration for feature unlocks
- ✅ Unlock levels configured (Smithing@5, Relics@10, Bestiary@15, Research@20, Sets@25, Prestige@50)

**In Progress**:
- [ ] Hide tabs/features until unlocked in header component
- [ ] Show "🔒 Unlocks at Level X" on locked features
- [ ] Update header to respect feature unlocks

**Feature Unlock Levels**:
```
Level 1:  Combat, Inventory tabs visible
Level 5:  Smithing unlocked (notification + tutorial)
Level 10: Relics unlocked (notification + tutorial)
Level 15: Bestiary unlocked (notification + tutorial)
Level 20: Research Bank unlocked (notification + tutorial)
Level 25: Item Sets unlocked (notification + tutorial)
Level 50: Prestige unlocked (notification + tutorial)
```

**Unlock Notification**:
- ✅ Animated slide-in from right
- ✅ Glowing border and pulsing animation
- ✅ Icon + name + description
- ✅ Auto-dismiss after 5 seconds
- ✅ Manual dismiss button

**Tests**:
- ✅ Feature unlock service unit tests
- ✅ Notification component tests
- [ ] Integration tests with header visibility
- [ ] E2E unlock flow tests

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

### P3.1 - Combat Tutorial (Level 1) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "Welcome! This is combat" → Shows combat area
2. ✅ "Your character fights automatically" → Highlight player
3. ✅ "Watch HP and Mana bars" → Highlight stats
4. ✅ "Win your first battle!" → Wait for victory

**Completion Condition**: ✅ Kill first monster

**Tests**:
- ✅ Tutorial triggers on new game
- ✅ Steps progress correctly
- ✅ Completion tracked

---

### P3.2 - Items & Inventory Tutorial (Level 3) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "You got an item! Click Equip to wear it"
2. ✅ "Your inventory shows all equipped items"

**Completion Condition**: ✅ Equip first item

**Tests**:
- ✅ Tutorial triggers after first victory
- ✅ Item equipping explained
- ✅ Completion tracked

---

### P3.3 - Smithing Tutorial (Level 5) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "🔓 SMITHING UNLOCKED! Click the hammer icon"
2. ✅ "Reinforcement makes items stronger"
3. ✅ "Each level adds 10% to item stats"

**Completion Condition**: ✅ View smithing page

**Tests**:
- ✅ Tutorial triggers at level 5
- ✅ Auto-navigates to smithing page
- ✅ Smithing mechanics explained
- ✅ Fast mode pauses during tutorial

---

### P3.4 - Relics Tutorial (Level 10) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "🔓 RELICS UNLOCKED! Click the gem icon"
2. ✅ "Equip a relic for powerful bonuses"
3. ✅ "Relics level up and ascend at level 50"
4. ✅ "Ascended relics provide bonuses even when not equipped"

**Completion Condition**: ✅ View relics page

**Tests**:
- ✅ Tutorial triggers at level 10
- ✅ Auto-navigates to relics page
- ✅ Relic system explained
- ✅ Fast mode pauses during tutorial

---

### P3.5 - Set Items Tutorial (Level 25 - First Boss) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "🔓 SET ITEMS! Collect powerful set pieces"
2. ✅ "Sets provide bonuses at 2, 4, and 6 pieces"
3. ✅ "View and manage your set collection"

**Completion Condition**: ✅ View sets page

**Tests**:
- ✅ Tutorial triggers at level 25
- ✅ Auto-navigates to sets page
- ✅ Set system explained

---

### P3.6 - Prestige Tutorial (Level 50) ✅
**Priority**: P0 (Critical)
**Status**: ✅ COMPLETE

**Steps Implemented**:
1. ✅ "🔓 PRESTIGE UNLOCKED!"
2. ✅ "Choose a path for permanent bonuses"
3. ✅ "Unlock tiers with prestige XP"

**Completion Condition**: ✅ View prestige page

**Tests**:
- ✅ Tutorial triggers at level 50
- ✅ Auto-navigates to prestige page
- ✅ Prestige system explained

---

### P3.7 - Set Collection Tutorial (Level 25) ✅
**Priority**: P0 (Critical - New System)
**Status**: ✅ MERGED with P3.5 (Set Items Tutorial)

**Note**: Set collection mechanics are now explained in the main set items tutorial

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

