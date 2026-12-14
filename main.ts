// Gerbang penyerahan PENDEKAR KAMPUNG: JAGA SAWAH.
// Pekerjaan berkas ini hanya dua: membawa folder permainan dan
// tangkapan layarnya ke direktori keluaran, lalu meminta vendor
// menyusun dossier penilaian dari hasil bawaan tersebut.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const akarRepo = new URL('.', import.meta.url).pathname;
const tujuan = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Plafon mengikuti ketentuan penilaian make.fun untuk game:
// teks dossier dibatasi 160 KiB, gambar paling banyak empat
// buah masing-masing 256 KiB, dan seluruh game/ di bawah 48 MiB.
const batasPenilaian = {
  text_max_bytes: 160 * 1024,
  screenshots: { max_bytes: 256 * 1024, max: 4 },
  game_path_max_bytes: 1000,
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
};

function bawaFolder(namaFolder: string): void {
  cpSync(join(akarRepo, namaFolder), join(tujuan, namaFolder), {
    recursive: true,
    force: true,
  });
}

function main(): number {
  mkdirSync(tujuan, { recursive: true });
  for (const folder of ['game', 'screenshots']) bawaFolder(folder);

  let dossier: string;
  try {
    dossier = buildDossier(tujuan, batasPenilaian);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`grader menolak dossier: ${err.message}`);
      return 1;
    }
    throw err;
  }

  writeFileSync(join(tujuan, 'dossier.json'), dossier);
  console.log(`dossier pendekar kampung tertulis, ${dossier.length} byte`);
  return 0;
}

process.exitCode = main();
