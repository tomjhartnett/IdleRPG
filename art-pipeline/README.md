# Generated art

The game's icons and portraits are generated as dense sprite sheets (24 cells per paid call) with the
art tool in `runescape-simulated/tools/art`, used as-is. This folder is that tool's workspace for
IdleRPG: the requests, glossary and style presets live in `art/`, and the tool's records (raw sheets,
call history, sprite manifests, attribution, split icons) live in `assets/`. Read the tool's README
for the method; this file only covers what is specific to this project.

## Running the tool against this workspace

From `runescape-simulated/tools/art`:

```sh
WITHERMARK_ROOT=<IdleRPG>/art-pipeline npx tsx src/cli/sheet.ts <sheet> --dry-run
WITHERMARK_ROOT=<IdleRPG>/art-pipeline WITHERMARK_DOTENV=<file holding OPENAI_API_KEY> \
  npx tsx src/cli/sheet.ts <sheet> --lane idlerpg --max-calls <n>
WITHERMARK_ROOT=<IdleRPG>/art-pipeline npx tsx src/cli/split.ts <sheet>
WITHERMARK_ROOT=<IdleRPG>/art-pipeline npx tsx src/cli/contact.ts <sheet> --out <prefix>
```

The key is read from the dotenv file by the tool and never copied into this repo. Paid runs need the
owner's approval (the 2026-10-13 approval covers 10 calls).

Then copy accepted icons into the app: `node art-pipeline/export.mjs <path-to-tools/art>`. That writes
`src/assets/gen/<runtime_dir>/<cell>.webp`: 128px icons, and 256px for creature and hero portraits.

## Presets

- `idlerpg_icon` (default): painted MMO inventory icon, isolated object, keyed to transparency.
- `idlerpg_portrait`: full-body creature or hero, keyed. Monsters face left; heroes face right.
- `idlerpg_ability`: full-bleed square ability tile, the genre's convention for spell icons.

## Sheets

| Sheet | Contents |
|---|---|
| items_weapons_01 | swords, daggers, maces, three shields |
| items_armor_01 | head, shoulders, chest, wrists, hands, waist, legs, feet |
| items_accessories_01 | neck, finger, trinkets, back, three shields, off-hand tome |
| creatures_01 | zone 1-4 regulars and bosses |
| creatures_02 | zone 5-6 regulars and bosses, rare spawns, the three class heroes |
| abilities_01 | class abilities and status effects |
| relics_01 | the 15 relics and the currency icons |
| interface_01 | monster affixes and navigation icons |

## Excluded cells

- `acc_idol`: the seated round-bellied figure reads as a religious statue. It stays in the records
  and is not exported.
