// Ridgewing: Golden Circuit hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output (or MAKEFUN_OUTPUT_DIR),
// then writes /output/dossier.json with the kit's vendored buildDossier library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

try {
  const dossierText = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierText);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(
    `main.ts: dossier refused (${error.message}); caps: images ${Math.min(caps.screenshots?.max ?? 4, DOSSIER_MAX_IMAGES)}, bytes ${caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES}, html ${INDEX_HTML_MAX_BYTES}`,
  );
  process.exitCode = 1;
}
