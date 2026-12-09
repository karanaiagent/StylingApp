/**
 * Validates remix quality against a simulated 15-upload wardrobe.
 * Run: node scripts/test-remix-quality.mjs
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const harness = join(process.cwd(), 'scripts', '_remix-harness.mjs');
const result = spawnSync(process.execPath, [harness], {
  cwd: process.cwd(),
  encoding: 'utf8',
});

process.stdout.write(result.stdout || '');
process.stderr.write(result.stderr || '');
process.exit(result.status ?? 1);
