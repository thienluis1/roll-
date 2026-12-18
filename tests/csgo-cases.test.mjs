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
  };
}

const out = mkdtempSync(join(tmpdir(), 'tnag-csgo-'));
try {
  buildSync({
    entryPoints: ['src/lib/csgo-cases.ts', 'src/lib/foods.ts', 'src/lib/taste-profile.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const cs = req(join(out, 'csgo-cases.js'));
  const { foods } = req(join(out, 'foods.js'));
  const taste = req(join(out, 'taste-profile.js'));

  test('spendKeysForCase prevents negative keys and enforces 2-key cost for prime case', () => {
    let state = cs.createInitialCaseEconomy(new Date(2026, 11, 18, 12, 0));
    assert.equal(state.keys, cs.INITIAL_KEYS);

    const r1 = cs.spendKeysForCase(state, 'all');
    assert.equal(r1.ok, true);
    assert.equal(r1.next.keys, 1);

    const primeFail = cs.spendKeysForCase(r1.next, 'prime');
    assert.equal(primeFail.ok, false);
    assert.equal(primeFail.next.keys, 1);

    const r2 = cs.spendKeysForCase(r1.next, 'noodle');
    assert.equal(r2.ok, true);
    assert.equal(r2.next.keys, 0);

    const zeroFail = cs.spendKeysForCase(r2.next, 'all');
    assert.equal(zeroFail.ok, false);
    assert.equal(zeroFail.next.keys, 0);
  });

  test('quests block premature claims, block double-claims, and award keys atomically', () => {
    const day = new Date(2026, 11, 18, 12, 0);
    let state = cs.createInitialCaseEconomy(day);

    // places starts at 0/2
    const earlyClaim = cs.claimQuest(state, 'places', day);
    assert.equal(earlyClaim.claimed, false);
    assert.equal(earlyClaim.next.keys, state.keys);

    state = cs.advanceQuest(state, 'places', 1, day);
    assert.equal(state.quests.places.progress, 1);
    assert.equal(cs.claimQuest(state, 'places', day).claimed, false);

    state = cs.advanceQuest(state, 'places', 1, day);
    assert.equal(state.quests.places.progress, 2);

    const okClaim = cs.claimQuest(state, 'places', day);
    assert.equal(okClaim.claimed, true);
    assert.equal(okClaim.next.keys, cs.INITIAL_KEYS + 1);

    // double claim blocked
    const dupClaim = cs.claimQuest(okClaim.next, 'places', day);
    assert.equal(dupClaim.claimed, false);
    assert.equal(dupClaim.next.keys, cs.INITIAL_KEYS + 1);
  });

  test('midnight rollover resets daily quests while preserving earned keys and drops', () => {
    const storage = createMemoryStorage();
    const day1 = new Date(2026, 11, 18, 13, 0);
    const day2 = new Date(2026, 11, 19, 9, 0);

    let state = cs.createInitialCaseEconomy(day1);
    state = cs.claimQuest(state, 'checkin', day1).next; // +1 -> 3 keys
    state = cs.recordCaseDrop(state, 'all', foods[0], day1.getTime(), day1);
    cs.saveCaseEconomy(state, storage);

    const nextDayState = cs.loadCaseEconomy(storage, day2);
    assert.equal(nextDayState.keys, 3);
    assert.equal(nextDayState.totalOpened, 1);
    assert.equal(nextDayState.drops.length, 1);
    assert.equal(nextDayState.quests.checkin.claimed, false);
    assert.equal(nextDayState.quests.unbox.progress, 0);
  });

  test('emergency key prevents softlock only when keys===0 and no claimable quests remain', () => {
    const day = new Date(2026, 11, 18, 14, 0);
    let state = cs.createInitialCaseEconomy(day);
    // checkin is claimable -> emergency blocked
    state = { ...state, keys: 0 };
    assert.equal(cs.canClaimEmergencyKey(state, day), false);

    // claim checkin -> keys=1 -> emergency blocked
    state = cs.claimQuest(state, 'checkin', day).next;
    assert.equal(state.keys, 1);
    assert.equal(cs.canClaimEmergencyKey(state, day), false);

    // spend last key -> keys=0 and 0 claimable quests -> emergency allowed!
    state = cs.spendKeysForCase(state, 'all').next;
    assert.equal(state.keys, 0);
    assert.equal(cs.canClaimEmergencyKey(state, day), true);
    const emergency = cs.claimEmergencyKey(state, day);
    assert.equal(emergency.granted, true);
    assert.equal(emergency.next.keys, 1);
  });

  test('computeRarityOdds sums to 100% and prime case excludes tiers 0 and 1', () => {
    const primeDef = cs.getCaseDefinition('prime');
    const primeFoods = foods.filter((f) => primeDef.match(f));
    const sel = taste.createPersonalizedSelector(primeFoods, 100, taste.emptyTasteProfile());
    const odds = cs.computeRarityOdds(primeFoods, sel.probabilities);
    const total = odds.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(total - 100) < 1e-6);
    assert.equal(odds[0], 0);
    assert.equal(odds[1], 0);
    assert.ok(odds[2] + odds[3] + odds[4] > 99.9);
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
