import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const out = mkdtempSync(join(tmpdir(), 'tnag-taste-'));
try {
  buildSync({
    entryPoints: ['src/lib/taste-profile.ts', 'src/lib/foods.ts', 'src/lib/case-mechanics.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const taste = req(join(out, 'taste-profile.js'));
  const { foods } = req(join(out, 'foods.js'));
  const { createFoodSelector } = req(join(out, 'case-mechanics.js'));

  test('every food classifies cleanly into 1..3 valid taste branches', () => {
    const valid = new Set(taste.TASTE_BRANCHES.map((b) => b.id));
    for (const food of foods) {
      const branches = taste.classifyFoodBranches(food);
      assert.ok(branches.length >= 1 && branches.length <= 3, food.name);
      for (const b of branches) assert.ok(valid.has(b));
    }
    assert.ok(taste.classifyFoodBranches({ name: 'Phở bò', veg: false }).includes('noodle'));
    assert.ok(taste.classifyFoodBranches({ name: 'Cơm thố', veg: false }).includes('rice'));
    assert.ok(taste.classifyFoodBranches({ name: 'Cá sông kho niêu', veg: false }).includes('seafood'));
    assert.ok(taste.classifyFoodBranches({ name: 'Cơm chay', veg: true }).includes('light'));
  });

  test('validateTasteProfile sanitizes invalid cookies including priority', () => {
    const cleaned = taste.validateTasteProfile({
      enabled: 'bad',
      priority: 'hacked',
      points: { noodle: 999, rice: -5, evil: 20 },
      learnedCount: -3,
    });
    assert.equal(cleaned.enabled, true);
    assert.equal(cleaned.priority, 'balanced');
    assert.equal(cleaned.points.noodle, taste.MAX_BRANCH_POINTS);
    assert.equal(cleaned.points.rice, 0);
    assert.equal(cleaned.learnedCount, 0);

    const p1 = taste.addTastePoints(taste.emptyTasteProfile(), ['noodle'], 4, true);
    assert.equal(p1.points.noodle, 4);
    assert.equal(p1.learnedCount, 1);
    assert.equal(taste.branchLevel(4).level, 2);
  });

  test('Monte Carlo: taste boosts preserve target mean price across budgets, branches and priorities', () => {
    const N = 15000;
    const rng = mulberry32(20261217);
    const budgets = [35, 50, 75, 100, 150];
    const branches = ['noodle', 'seafood', 'grill', 'light'];
    const priorities = ['light', 'balanced', 'strong'];

    for (const target of budgets) {
      for (const branch of branches) {
        let prevShare = -1;
        // Neutral baseline (disabled / 0 pts)
        const baseSel = taste.createPersonalizedSelector(foods, target, taste.emptyTasteProfile());
        assert.ok(Math.abs(baseSel.expectedPrice - target) < 1e-7);

        let baseHits = 0;
        let baseSum = 0;
        for (let i = 0; i < N; i++) {
          const picked = baseSel.choose(foods, rng);
          baseSum += picked.price;
          if (taste.classifyFoodBranches(picked).includes(branch)) baseHits += 1;
        }
        prevShare = baseHits / N;
        assert.ok(
          Math.abs(baseSum / N - target) < 1.5,
          `Baseline drift at target=${target}: ${baseSum / N}`,
        );

        for (const priority of priorities) {
          let profile = { ...taste.emptyTasteProfile(), priority };
          profile = taste.addTastePoints(profile, [branch], 20);
          const sel = taste.createPersonalizedSelector(foods, target, profile);
          assert.ok(
            Math.abs(sel.expectedPrice - target) < 1e-7,
            `Theoretical expectedPrice drift target=${target}, branch=${branch}, prio=${priority}: ${sel.expectedPrice}`,
          );

          let sum = 0;
          let hits = 0;
          for (let i = 0; i < N; i++) {
            const picked = sel.choose(foods, rng);
            sum += picked.price;
            if (taste.classifyFoodBranches(picked).includes(branch)) hits += 1;
          }
          const avg = sum / N;
          const share = hits / N;
          assert.ok(
            Math.abs(avg - target) < 1.5,
            `MC mean drift target=${target}, branch=${branch}, prio=${priority}: avg=${avg.toFixed(2)}`,
          );
          assert.ok(
            share >= prevShare - 0.005,
            `Share failed to rise target=${target}, branch=${branch}, prio=${priority}: ${share.toFixed(3)} < ${prevShare.toFixed(3)}`,
          );
          prevShare = share;
        }
      }
    }

    // Direct baseline verification untouched
    const rawSel = createFoodSelector(foods, 50);
    assert.ok(Math.abs(rawSel.expectedPrice - 50) < 1e-8);
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
