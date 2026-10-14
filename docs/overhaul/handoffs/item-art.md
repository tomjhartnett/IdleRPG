# item-art handoff

- 11 sheets generated, all accepted first try (no re-rolls): items_plate_cloth_01..04, items_leather_mail_01..04,
  items_weapons_02, items_weapons_03, items_accessories_02. 11 paid calls (about $3.2); lane idlerpg total 25 of 28.
- All 264 cells reviewed on the 256 contact sheets: subjects match glossary, no text or symbols. Nothing excluded.
  Minor: items_leather_mail_04 split passed at 4.98% grid-line art (under 6%); accessories_02 has a faint pale
  halo on a few icons; edge-touch warnings on a few bottom-row cells looked unclipped.
- Exported to src/assets/gen/items/{armor,accessories,weapons}/ (128px webp). Map: src/app/data/new-item-art.json
  (264 entries: id, path, noun, slot, type).
- New counts (add to existing art): each armour slot x each of Plate/Mail/Leather/Cloth = 4 new.
  Neck 23, Finger 23, Trinket 22, Back 24 (all type null; these live in items/armor or items/weapons dirs for
  some, check `path`). Off Hand/Shield 10, Main Hand Sword 12, Dagger 12, Mace 10.
- Note: accessory cells on armour sheets export under gen/items/armor/ and weapon-sheet extras under
  gen/items/weapons/; use the JSON `path`, not the slot, to locate them.
- Files outside my paths: none. art.ts untouched; main session merges the JSON into typed pools.
- Pipeline: gen-items-common.mjs, gen-items2.mjs, gen-items3.mjs added; gen-requests.mjs imports gen-items3.
