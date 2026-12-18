import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

const out = mkdtempSync(join(tmpdir(), 'tnag-roll-'));
try {
  buildSync({
    entryPoints: ['src/lib/roll-memory.ts', 'src/lib/taste-profile.ts', 'src/lib/foods.ts', 'src/lib/places.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const rm = req(join(out, 'roll-memory.js'));
  const taste = req(join(out, 'taste-profile.js'));
  const { foods } = req(join(out, 'foods.js'));
  const { hasPlaceForDish } = req(join(out, 'places.js'));

  test('recent rolls persist, deduplicate, cap at 8, and handle malformed storage', () => {
    const storage = createMemoryStorage();
    storage.setItem('truanayangi.recentRolls', '{not-json');
    assert.deepEqual(rm.loadRecentRolls(storage), []);

    let history = [];
    for (let i = 1; i <= 10; i++) {
      history = rm.recordRecentRoll(history, `dish-${i}`);
    }
    assert.equal(history.length, 8);
    assert.deepEqual(history, [
      'dish-3',
      'dish-4',
      'dish-5',
      'dish-6',
      'dish-7',
      'dish-8',
      'dish-9',
      'dish-10',
    ]);
    history = rm.recordRecentRoll(history, 'dish-5');
    assert.equal(history[history.length - 1], 'dish-5');
    assert.equal(history.filter((k) => k === 'dish-5').length, 1);

    rm.saveRecentRolls(history, storage);
    assert.deepEqual(rm.loadRecentRolls(storage), history);
  });

  test('skipped today persists for current local day and expires next day', () => {
    const storage = createMemoryStorage();
    const today = new Date(2026, 11, 18, 12, 0, 0);
    const tomorrow = new Date(2026, 11, 19, 8, 0, 0);

    rm.saveSkippedToday(['bun-ca', 101], storage, today);
    assert.deepEqual(rm.loadSkippedToday(storage, today), ['bun-ca', 101]);
    assert.deepEqual(rm.loadSkippedToday(storage, tomorrow), []);
    assert.equal(storage.getItem('truanayangi.skippedToday'), null);
  });

  test('pickCandidatePool avoids recent/current dishes and degrades safely on small pools', () => {
    const d1 = { customId: 'a', image: 'a.jpg' };
    const d2 = { customId: 'b', image: 'b.jpg' };
    const d3 = { customId: 'c', image: 'c.jpg' };
    const probs = new Map([
      [d1, 0.4],
      [d2, 0.4],
      [d3, 0.2],
    ]);

    const pool1 = rm.pickCandidatePool([d1, d2, d3], probs, ['a'], 'b');
    assert.deepEqual(pool1, [d3]);

    const two = new Map([
      [d1, 0.5],
      [d2, 0.5],
    ]);
    const pool2 = rm.pickCandidatePool([d1, d2], two, ['a'], 'b');
    assert.deepEqual(pool2, [d1]);

    const one = new Map([[d1, 1]]);
    const pool3 = rm.pickCandidatePool([d1], one, ['a'], 'a');
    assert.deepEqual(pool3, [d1]);
  });

  test('mauAOnly @ 35k and capMax @ 50k preserve multi-dish probabilities', () => {
    const mauA = foods.filter((f) => hasPlaceForDish(f.name));
    const sel35 = taste.createPersonalizedSelector(mauA, 35, taste.emptyTasteProfile());
    const nonzero35 = mauA.filter((f) => (sel35.probabilities.get(f) ?? 0) > 0);
    assert.equal(nonzero35.length, mauA.length);

    const capped50 = foods.filter((f) => f.price <= 50);
    const sel50 = taste.createPersonalizedSelector(capped50, 50, taste.emptyTasteProfile());
    const nonzero50 = capped50.filter((f) => (sel50.probabilities.get(f) ?? 0) > 0);
    assert.equal(nonzero50.length, capped50.length);
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
