// Shots of the Reforge button (player stats) and the open Reforge modal, for a Mythic weapon past the cap and one at the cap.
// usage: node tools/audit/reforge-cap/shoot.mjs <outDir> [--skip-build]
// Builds the dev app to tools/audit/out/dist (git-ignored), serves it, loads the 'late' audit state, rewrites the main-hand
// weapon in the live game, then shoots <outDir>/<save>-<button|modal>-<WxH>.png. Always closes browser and server.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { openGame, root, ROOT } from "../lib.mjs";

const args = process.argv.slice(2);
const outDir = resolve(
  args.find((a) => !a.startsWith("--")) ?? "docs/qa/reforge-cap/after",
);
mkdirSync(outDir, { recursive: true });
if (!args.includes("--skip-build")) {
  const r = spawnSync(
    "npx ng build --configuration development --output-path tools/audit/out/dist",
    { cwd: root, shell: true, stdio: "inherit" },
  );
  if (r.status !== 0) throw new Error("build failed");
}
const SAVES = {
  "over-cap": { level: 3, stars: 20 }, // level 3 caps at floor(3/10)=0 stars
  "at-cap": { level: 30, stars: 3 },
};
const SIZES = ["390x844", "1280x720", "1920x1080"];

for (const [name, w] of Object.entries(SAVES)) {
  for (const size of SIZES) {
    const g = await openGame({ state: "late", viewport: "1280x720", outDir });
    try {
      const info = await g.ev(`(() => {
        const pm = ${ROOT}.playerManagerService;
        const slot = pm.player.inventorySet.slots.get('Main Hand');
        const it = slot;
        it.rarity = 'Mythic'; it.level = ${w.level}; it.reforgeRank = ${w.stars};
        return JSON.stringify({ name: it.name, rarity: it.rarity, level: it.level, stars: it.reforgeRank, canUpgrade: pm.canUpgradeWeapon, req: pm.reforgeRequiredLevel, playerLevel: pm.player.level });
      })()`);
      console.log(name, size, info);
      await g.sleep(800); // let change detection refresh the stats panel
      await g.resize(size);
      await g.sleep(500);
      const btn = g.page.locator(".reforge-button").first();
      const narrow = !(await btn.isVisible());
      if (narrow) console.log("  Reforge button not visible at", size);
      else await btn.scrollIntoViewIfNeeded();
      await g.sleep(300);
      await g.shot(
        `${name}-button-${size}`,
        narrow ? {} : { selector: "app-player-stats" },
      );
      if (narrow) {
        await g.shot(`${name}-modal-${size}`);
        continue;
      }
      await btn.click();
      await g.page.waitForSelector("#rebirth-title", { timeout: 8000 });
      await g.sleep(500);
      await g.shot(`${name}-modal-${size}`);
      const errs = g.consoleErrors();
      if (errs.length) console.log("  console errors:", errs.slice(0, 3));
    } finally {
      await g.close();
    }
  }
}
console.log("done ->", outDir);
