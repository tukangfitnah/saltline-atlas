// Saltline Atlas — hand-in program for Node 22, standard library only.
// The playable game is the static site under game/: one page plus eight
// named ES modules (world-data, world-gen, route, quests, render, hud,
// audio, main) and no network request anywhere. This program copies
// game/ and screenshots/ into the output folder and asks the vendored
// make.fun library to build dossier.json, the outline the judge reads
// beside the screenshots.
// The module names are deliberate: the outline should read like the spec
// sheet on the tin — 6 districts, 48 courier tasks, 18 landmarks,
// 3 vehicles, 12 skies, 24 tide shells — not like one opaque bundle.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Caps published for this bounty: four screenshots of 256 KiB at most,
// game/ inside 993 files and 48 MiB, every path inside 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("Saltline Atlas: game/, screenshots/ and dossier.json written to", out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused:", err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
