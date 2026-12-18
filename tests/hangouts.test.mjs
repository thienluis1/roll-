import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const out = mkdtempSync(path.join(tmpdir(), 'tnag-hangouts-'));
try {
  buildSync({
    entryPoints: ['src/lib/hangouts.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const api = req(path.join(out, 'hangouts.js'));

  test('all hangout spots have unique IDs, valid artwork files, and exact GPS pins for squad houses', () => {
    assert.ok(api.HANGOUT_SPOTS.length >= 13);
    const ids = new Set();
    const files = new Set(fs.readdirSync(path.resolve('public', 'hangouts')));

    for (const spot of api.HANGOUT_SPOTS) {
      assert.ok(!ids.has(spot.id), `Duplicate id ${spot.id}`);
      ids.add(spot.id);
      const basename = spot.art.replace(/^hangouts\//, '');
      assert.ok(files.has(basename), `Missing hangout artwork file: ${spot.art}`);
    }

    const expectedCoords = {
      'nha-thenmenly': '21.875044935152445, 104.70457261649305',
      'nha-tang-do': '21.87393313778434, 104.70425722082037',
      'nha-tam-do': '21.871195734975547, 104.70258227740986',
      'nha-thuc-do': '21.870491755634806, 104.70486369903257',
      'khu-do-thi-mau-a': '21.869786840449866, 104.68910164089563',
      'cong-vien-lam-lang': '21.87859183735238, 104.69009216866924',
    };
    for (const [id, coords] of Object.entries(expectedCoords)) {
      const spot = api.HANGOUT_SPOTS.find((s) => s.id === id);
      assert.ok(spot, `Missing squad spot ${id}`);
      assert.equal(spot.coordinates, coords);
      assert.equal(
        api.hangoutDirectionsUrl(spot),
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`,
      );
    }
  });

  test('pickRandomHangout avoids repeating the last spot and degrades cleanly on small pools', () => {
    const squad = api.HANGOUT_SPOTS.filter((s) => s.category === 'squad');
    assert.equal(squad.length, 4);
    for (let i = 0; i < 30; i++) {
      const next = api.pickRandomHangout(squad, 'nha-thenmenly');
      assert.ok(next && next.id !== 'nha-thenmenly');
    }
    assert.equal(api.pickRandomHangout([squad[0]], squad[0].id).id, squad[0].id);
    assert.equal(api.pickRandomHangout([]), null);
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
