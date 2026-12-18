import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const out = mkdtempSync(path.join(tmpdir(), 'tnag-tonight-'));
try {
  buildSync({
    entryPoints: ['src/lib/tonight-memes.ts', 'src/lib/foods.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const tm = req(path.join(out, 'tonight-memes.js'));
  const { foods } = req(path.join(out, 'foods.js'));

  test('tonight meme catalog covers flirt, prank, and meme categories with non-repeating combo picker', () => {
    assert.ok(tm.TONIGHT_MEME_DARES.length >= 16);
    for (const cat of ['flirt', 'prank', 'meme']) {
      assert.ok(tm.TONIGHT_MEME_DARES.filter((d) => d.category === cat).length >= 4);
    }
    const first = tm.TONIGHT_MEME_DARES[0];
    const firstTarget = tm.DEFAULT_PRANK_TARGETS[0];
    for (let i = 0; i < 30; i++) {
      const picked = tm.pickTonightCombo(tm.TONIGHT_MEME_DARES, tm.DEFAULT_PRANK_TARGETS, first.id, firstTarget);
      assert.ok(picked);
      assert.notEqual(picked.dare.id, first.id);
      assert.notEqual(picked.target, firstTarget);
    }
  });

  test('default prank targets include all 5 squad members: Khang, Tú, Tuấn, Dũng, Thiên', () => {
    for (const member of ['Khang', 'Tú', 'Tuấn', 'Dũng', 'Thiên']) {
      assert.ok(
        tm.DEFAULT_PRANK_TARGETS.includes(member),
        `Expected squad member "${member}" in DEFAULT_PRANK_TARGETS`,
      );
    }
  });

  test('1B Gold Mystery special meme dish exists at rarity 4 with valid SVG artwork', () => {
    const mystery = foods.find((f) => f.specialMeme);
    assert.ok(mystery, 'Expected specialMeme mystery dish in foods');
    assert.equal(mystery.rarity, 4);
    assert.ok(mystery.displayPriceVi.includes('1.000.000.000'));
    assert.ok(fs.existsSync(path.resolve('public', mystery.art)));
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
