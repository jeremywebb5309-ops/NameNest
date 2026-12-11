/**
 * Import official US Social Security Administration popularity data.
 *
 * Usage:
 *   1. Download https://www.ssa.gov/oact/babynames/names.zip (public domain).
 *   2. Unzip it into a folder, e.g. ~/Downloads/names  (contains yob1880.txt … yob2024.txt)
 *   3. npm run data:import-ssa -- ~/Downloads/names
 *
 * Writes src/data/popularity.generated.json, keyed by seed name id
 * (e.g. "felicity-girl"). Re-run whenever SSA publishes a new year (each May).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { extractSeedNames, parseYearFile, rankYear, summarize, type PopularitySummary, type YearRanks } from './ssa-core.ts';

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: npm run data:import-ssa -- <folder containing yobYYYY.txt files>');
  process.exit(1);
}

const root = resolve(import.meta.dirname, '..');
const files = readdirSync(dir).filter((f) => /^yob\d{4}\.txt$/.test(f));
if (!files.length) {
  console.error(`No yobYYYY.txt files found in ${dir}. Did you unzip names.zip?`);
  process.exit(1);
}

const years = new Map<number, YearRanks>();
for (const f of files) {
  const year = Number(f.slice(3, 7));
  years.set(year, rankYear(parseYearFile(readFileSync(join(dir, f), 'utf8'))));
}

// Every name data file: the starter set (names.seed.ts) and the popular lists (names.popular.*.ts).
const dataDir = join(root, 'src/data');
const seed = readdirSync(dataDir)
  .filter((f) => /^names\..+\.ts$/.test(f))
  .flatMap((f) => extractSeedNames(readFileSync(join(dataDir, f), 'utf8')));
const out: Record<string, PopularitySummary> = {};
let missing = 0;
for (const { name, gender } of seed) {
  const s = summarize(name, gender, years);
  const id = `${name.toLowerCase()}-${gender}`;
  if (s) out[id] = s;
  else missing++;
}

writeFileSync(join(root, 'src/data/popularity.generated.json'), JSON.stringify(out) + '\n');
const sortedYears = [...years.keys()].sort();
console.log(`Imported ${files.length} years (${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}).`);
console.log(`Popularity written for ${Object.keys(out).length} of ${seed.length} seed names (${missing} not found in SSA data).`);
