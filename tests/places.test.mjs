import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'tnag-places-'));
try {
  buildSync({
    entryPoints: ['src/lib/places.ts', 'src/lib/foods.ts'],
    outdir: out,
    bundle: true,
    platform: 'node',
    format: 'cjs',
  });
  const req = createRequire(import.meta.url);
  const api = req(join(out, 'places.js'));
  const { foods } = req(join(out, 'foods.js'));

  test('all Mau A & An Thinh places remain unverified with specific sources and omitted empty fields', () => {
    assert.equal(api.mauAPlaces.length, 32);
    const validSources = new Set(api.placeSources.map((s) => s.code));
    for (const src of api.placeSources) {
      assert.ok(new URL(src.url).pathname.length > 1, `Expected specific article URL, got ${src.url}`);
    }
    for (const place of api.mauAPlaces) {
      assert.equal(place.verified, false);
      assert.ok(api.mauAAreas.includes(place.area));
      const codes = place.source.split(',').map((s) => s.trim());
      assert.ok(codes.length > 0 && codes.every((c) => validSources.has(c)));
      if (place.street !== undefined) assert.ok(place.street.length > 0);
      if (place.phone !== undefined) assert.ok(place.phone.length > 0);
    }
  });

  test('exact dish matching links recorded dishes without guessing', () => {
    assert.deepEqual(
      api.findPlacesForDish('Phở gà').map((p) => p.id),
      ['phong-tuoi', 'hoai-trang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Bún chả').map((p) => p.id),
      ['phong-tuoi', 'bun-cha-binh-xuyen'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Bún cá').map((p) => p.id),
      ['bun-ca-ngon'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Dê núi').map((p) => p.id),
      ['chien-hai', 'bien-xanh', 'hong-hong'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Gà đồi').map((p) => p.id),
      ['tuan-lan'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Vịt Tây Bắc').map((p) => p.id),
      ['huyen-minh'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Ốc mẹt').map((p) => p.id),
      ['thuc-uyen'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Cơm thố').map((p) => p.id),
      ['co-hang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Bánh mì Cô Khuyên').map((p) => p.id),
      ['banh-mi-co-khuyen'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Xúc xích Cô Khuyên').map((p) => p.id),
      ['banh-mi-co-khuyen'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Nước trà chanh Chú Thắng').map((p) => p.id),
      ['quan-chu-thang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Đồ ăn Chú Thắng').map((p) => p.id),
      ['quan-chu-thang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Đồ ăn Bác Hằng').map((p) => p.id),
      ['quan-bac-hang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Xôi Bác Hằng').map((p) => p.id),
      ['quan-bac-hang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Bánh mì pate Bác Hằng').map((p) => p.id),
      ['quan-bac-hang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Milo dầm Chú Thắng').map((p) => p.id),
      ['quan-chu-thang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Lạp xưởng Chú Thắng').map((p) => p.id),
      ['quan-chu-thang'],
    );
    assert.deepEqual(
      api.findPlacesForDish('Trà đào Chú Thắng').map((p) => p.id),
      ['quan-chu-thang'],
    );

    // Must not guess that a rice eatery ("cơm") sells every rice dish
    assert.deepEqual(api.findPlacesForDish('Cơm tấm'), []);
    assert.deepEqual(api.findPlacesForDish('Cơm gà Hội An'), []);
    assert.deepEqual(api.findPlacesForDish('Cơm risotto'), []);
    assert.deepEqual(api.findPlacesForDish('Cơm bình dân'), []);

    // Must not guess that a fish eatery ("cá") sells every fish dish
    assert.deepEqual(api.findPlacesForDish('Cá hồi áp chảo'), []);

    // Must not guess that generic "phở" matches "Phở cuốn"
    assert.deepEqual(api.findPlacesForDish('Phở cuốn'), []);

    // Verify Mau A foods catalog coverage
    const mauAFoods = foods.filter((f) => api.hasPlaceForDish(f.name));
    assert.equal(mauAFoods.length, 34);
  });

  test('Google Maps and tel URLs follow accurate query formatting', () => {
    assert.equal(
      api.placeDirectionsUrl('Nhà hàng Phong Tươi'),
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('Nhà hàng Phong Tươi, Mậu A, Lào Cai'),
    );
    assert.equal(
      api.placeDirectionsUrl({ name: 'Nhà hàng Mạnh Oanh', area: 'An Thịnh', street: 'Thôn Đại An, đầu cầu An Thịnh (gần IC14)' }),
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('Nhà hàng Mạnh Oanh, Thôn Đại An, đầu cầu An Thịnh (gần IC14), An Thịnh, Văn Yên, Lào Cai'),
    );
    assert.equal(
      api.placeDirectionsUrl({
        name: 'Bánh mì Cô Khuyên',
        area: 'Mậu A',
        coordinates: '21.881661042192885, 104.68768561870571',
      }),
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('21.881661042192885, 104.68768561870571'),
    );
    assert.equal(
      api.dishSearchUrl('Phở bò'),
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('Phở bò, Mậu A, Lào Cai'),
    );
    assert.equal(api.phoneHref('0916 432 936'), 'tel:0916432936');
  });
} finally {
  rmSync(out, { recursive: true, force: true });
}
