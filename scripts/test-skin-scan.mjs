/**
 * Batch-test analyze-skin against local face photos.
 *
 * Layout:  test-faces/<person>/*.jpg
 * Env:     EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY,
 *          TEST_EMAIL, TEST_PASSWORD  (from .env)
 *
 * Run (Node 20+):  node scripts/test-skin-scan.mjs
 * Wait 5s between calls (free-tier rate limit).
 */

import { createClient } from '@supabase/supabase-js';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FACES_DIR = path.join(ROOT, 'test-faces');
const DELAY_MS = 5000;

async function loadEnv() {
  try {
    const raw = await readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    // .env optional if vars are already in the environment
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pad(value, width) {
  const s = value == null || value === '' ? '—' : String(value);
  return s.length >= width ? s.slice(0, width) : s.padEnd(width);
}

function num(value, digits = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

async function collectJpgs() {
  const people = [];
  let entries;
  try {
    entries = await readdir(FACES_DIR, { withFileTypes: true });
  } catch {
    throw new Error(
      `Missing ${FACES_DIR}\nCreate folders like test-faces/alex/*.jpg and try again.`,
    );
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const person = entry.name;
    const dir = path.join(FACES_DIR, person);
    const files = (await readdir(dir))
      .filter((f) => /\.jpe?g$/i.test(f))
      .sort((a, b) => a.localeCompare(b));
    for (const file of files) {
      const full = path.join(dir, file);
      const info = await stat(full);
      if (!info.isFile()) continue;
      people.push({ person, file, full });
    }
  }

  return people;
}

async function main() {
  await loadEnv();

  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  const email = (process.env.TEST_EMAIL || '').trim();
  const password = (process.env.TEST_PASSWORD || '').trim();

  if (!url || !key) {
    console.error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY in .env');
    process.exit(1);
  }
  if (!email || !password) {
    console.error('Missing TEST_EMAIL / TEST_PASSWORD in .env');
    process.exit(1);
  }

  const jobs = await collectJpgs();
  if (!jobs.length) {
    console.error(`No .jpg files found under ${FACES_DIR}/<person>/`);
    process.exit(1);
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (authErr || !authData.user) {
    console.error('Sign-in failed:', authErr?.message || 'no user');
    process.exit(1);
  }

  const uid = authData.user.id;
  console.log(`Signed in as ${email} (${uid})`);
  console.log(`Scanning ${jobs.length} photo(s) — ${DELAY_MS / 1000}s between calls\n`);

  const header = [
    pad('person', 14),
    pad('file', 22),
    pad('skin_hex', 10),
    pad('ita', 7),
    pad('hue', 7),
    pad('undertone', 10),
    pad('season', 14),
    pad('metal', 18),
    pad('conf', 6),
    'note',
  ].join('  ');
  console.log(header);
  console.log('-'.repeat(Math.min(header.length, 140)));

  /** @type {Map<string, { seasons: string[]; hues: number[]; itas: number[] }>} */
  const byPerson = new Map();

  for (let i = 0; i < jobs.length; i++) {
    const { person, file, full } = jobs[i];
    if (!byPerson.has(person)) {
      byPerson.set(person, { seasons: [], hues: [], itas: [] });
    }
    const bucket = byPerson.get(person);

    const facePath = `${uid}/test-${Date.now()}-${i}.jpg`;
    let note = '';
    let skin_hex = '—';
    let ita = '—';
    let hue = '—';
    let undertone = '—';
    let season = '—';
    let metal = '—';
    let conf = '—';

    try {
      const bytes = await readFile(full);
      const { error: upErr } = await supabase.storage.from('faces').upload(facePath, bytes, {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (upErr) {
        note = `upload: ${upErr.message}`;
      } else {
        const { data, error } = await supabase.functions.invoke('analyze-skin', {
          body: { facePath },
        });

        if (error) {
          let reason = error.message;
          const ctx = error.context;
          if (ctx && typeof ctx.json === 'function') {
            try {
              const payload = await ctx.json();
              if (payload?.retake) reason = payload.reason || reason;
              else if (payload?.error) reason = payload.error;
            } catch {
              // keep message
            }
          }
          note = reason;
        } else if (data?.retake) {
          note = data.reason || 'retake';
        } else if (data?.ok === false) {
          note = data.error || 'failed';
        } else if (data?.analysis) {
          const a = data.analysis;
          const m = a.measured || {};
          skin_hex = m.skin_hex || a.undertone_hex || '—';
          ita = num(m.ita, 1);
          hue = num(m.hue, 1);
          undertone = a.undertone || '—';
          season = a.season_palette || '—';
          metal = a.best_metal?.name || '—';
          conf = num(a.confidence, 2);
          if (typeof m.hue === 'number') bucket.hues.push(m.hue);
          if (typeof m.ita === 'number') bucket.itas.push(m.ita);
          if (a.season_palette) bucket.seasons.push(a.season_palette);
        } else {
          note = 'empty response';
        }
      }
    } catch (err) {
      note = err instanceof Error ? err.message : String(err);
    }

    console.log(
      [
        pad(person, 14),
        pad(file, 22),
        pad(skin_hex, 10),
        pad(ita, 7),
        pad(hue, 7),
        pad(undertone, 10),
        pad(season, 14),
        pad(metal, 18),
        pad(conf, 6),
        note || '',
      ].join('  '),
    );

    if (i < jobs.length - 1) await sleep(DELAY_MS);
  }

  console.log('\n--- Per person ---');
  for (const [person, stats] of byPerson) {
    const unique = [...new Set(stats.seasons)];
    const same =
      stats.seasons.length === 0
        ? 'no successful scans'
        : unique.length === 1
          ? `same season (${unique[0]})`
          : `MIXED seasons: ${unique.join(', ')}`;

    const hueSpread =
      stats.hues.length >= 2
        ? (Math.max(...stats.hues) - Math.min(...stats.hues)).toFixed(1)
        : stats.hues.length === 1
          ? '0.0 (single)'
          : '—';
    const itaSpread =
      stats.itas.length >= 2
        ? (Math.max(...stats.itas) - Math.min(...stats.itas)).toFixed(1)
        : stats.itas.length === 1
          ? '0.0 (single)'
          : '—';

    console.log(
      `${pad(person, 14)}  ${same}  | hue spread ${hueSpread}  | ITA spread ${itaSpread}`,
    );
  }

  await supabase.auth.signOut();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
