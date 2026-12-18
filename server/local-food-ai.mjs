import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT_DIR } from './config.mjs';
import { normalizeDishKey } from './anti-fraud.mjs';

const SEED_DISHES = [
  { file: 'com-tho.webp', dishName: 'Cơm thố', group: 'com' },
  { file: 'com-rang.webp', dishName: 'Cơm rang', group: 'com' },
  { file: 'banh-trang-cuon-thit-heo.webp', dishName: 'Bánh tráng cuốn thịt heo', group: 'banh-an-vat' },
  { file: 'ca-song.webp', dishName: 'Cá sông kho', group: 'hai-san' },
  { file: 'lau-ca.webp', dishName: 'Lẩu cá', group: 'lau-nuong' },
  { file: 'de-nui.webp', dishName: 'Dê núi', group: 'lau-nuong' },
  { file: 'ga-doi.webp', dishName: 'Gà đồi', group: 'ga-vit' },
  { file: 'vit-tay-bac.webp', dishName: 'Vịt Tây Bắc', group: 'ga-vit' },
  { file: 'lon-man.webp', dishName: 'Lợn mán nướng', group: 'lau-nuong' },
  { file: 'oc-met.webp', dishName: 'Ốc mẹt', group: 'hai-san' },
];

const GROUP_DISPLAY = {
  com: 'Cơm / xôi',
  'pho-bun': 'Phở / bún / mì',
  'lau-nuong': 'Lẩu / nướng',
  'hai-san': 'Cá / hải sản',
  'ga-vit': 'Gà / vịt',
  'banh-an-vat': 'Bánh cuốn / ăn vặt',
  chay: 'Đồ chay / rau',
  khac: 'Món ăn khác',
};

function decodePngToRgb32x32(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 2;
  const idats = [];

  while (pos + 12 <= buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idats.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + length;
  }
  if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6 && colorType !== 0)) {
    return null;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const stride = width * bpp;
  const raw = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };

  for (let y = 0; y < height; y++) {
    const inRow = y * (stride + 1);
    const filter = inflated[inRow];
    const outRow = y * stride;
    for (let x = 0; x < stride; x++) {
      const byte = inflated[inRow + 1 + x];
      const left = x >= bpp ? raw[outRow + x - bpp] : 0;
      const up = y > 0 ? raw[outRow - stride + x] : 0;
      const upLeft = x >= bpp && y > 0 ? raw[outRow - stride + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + left) & 0xff;
      else if (filter === 2) val = (byte + up) & 0xff;
      else if (filter === 3) val = (byte + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paeth(left, up, upLeft)) & 0xff;
      raw[outRow + x] = val;
    }
  }

  const out = Buffer.alloc(32 * 32 * 3);
  for (let gy = 0; gy < 32; gy++) {
    const sy = Math.min(height - 1, Math.floor(((gy + 0.5) * height) / 32));
    for (let gx = 0; gx < 32; gx++) {
      const sx = Math.min(width - 1, Math.floor(((gx + 0.5) * width) / 32));
      const idx = sy * stride + sx * bpp;
      const o = (gy * 32 + gx) * 3;
      if (bpp === 1) {
        out[o] = out[o + 1] = out[o + 2] = raw[idx];
      } else {
        out[o] = raw[idx];
        out[o + 1] = raw[idx + 1];
        out[o + 2] = raw[idx + 2];
      }
    }
  }
  return out;
}

export function decodeImageToRgb32x32(imageBuffer, mime) {
  const res = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-vf', 'scale=32:32:flags=area,format=rgb24', '-f', 'rawvideo', 'pipe:1'],
    { input: imageBuffer, maxBuffer: 16384, timeout: 4000 }
  );
  if (res.status === 0 && Buffer.isBuffer(res.stdout) && res.stdout.length === 3072) {
    return res.stdout;
  }
  if (mime === 'image/png') {
    return decodePngToRgb32x32(imageBuffer);
  }
  return null;
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, v: max };
}

export function extractVisualFeatures(rgb32) {
  // 12 hue bins + 8 culinary/quality metrics -> 20-D feature vector + diagnostics
  const bins = new Array(12).fill(0);
  const lumas = new Float32Array(1024);
  let totalWeight = 0;
  let sumLuma = 0;
  let sumSat = 0;
  let centerSat = 0;
  let centerCount = 0;
  let warmCount = 0;
  let greenCount = 0;
  let coldBlueGreyCount = 0;

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = y * 32 + x;
      const o = idx * 3;
      const r = rgb32[o];
      const g = rgb32[o + 1];
      const b = rgb32[o + 2];
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      lumas[idx] = luma;
      sumLuma += luma;

      const { h, s } = rgbToHsv(r, g, b);
      sumSat += s;

      const inCenter = x >= 6 && x < 26 && y >= 6 && y < 26;
      const w = inCenter ? 1.5 : 0.7;
      if (inCenter) {
        centerSat += s;
        centerCount += 1;
      }

      if (s > 0.08) {
        const bin = Math.min(11, Math.floor(h / 30));
        bins[bin] += w * (0.3 + s);
        totalWeight += w * (0.3 + s);
      }

      // Culinary color bands: warm tones (reds, oranges, toasted browns, yellows) & fresh green herbs
      if (s > 0.15 && (h <= 62 || h >= 332)) warmCount += 1;
      else if (s > 0.15 && h >= 68 && h <= 165) greenCount += 1;
      else if (s < 0.12 || (h >= 195 && h <= 260)) coldBlueGreyCount += 1;
    }
  }

  const meanLuma = sumLuma / 1024;
  let varLuma = 0;
  for (let i = 0; i < 1024; i++) {
    const d = lumas[i] - meanLuma;
    varLuma += d * d;
  }
  const stdLuma = Math.sqrt(varLuma / 1024);

  // Center edge sharpness (gradient magnitude inside central plate area)
  let gradSum = 0;
  let gradPairs = 0;
  for (let y = 5; y < 27; y++) {
    for (let x = 5; x < 27; x++) {
      const i = y * 32 + x;
      gradSum += Math.abs(lumas[i + 1] - lumas[i]) + Math.abs(lumas[i + 32] - lumas[i]);
      gradPairs += 2;
    }
  }
  const centerSharpness = gradSum / Math.max(1, gradPairs);

  // Border uniformity check (helps detect synthetic banners / framed screenshots)
  let borderMean = 0;
  const borderSamples = [];
  for (let i = 0; i < 32; i++) {
    borderSamples.push(lumas[i], lumas[31 * 32 + i], lumas[i * 32], lumas[i * 32 + 31]);
  }
  for (const v of borderSamples) borderMean += v;
  borderMean /= borderSamples.length;
  let borderVar = 0;
  for (const v of borderSamples) {
    const d = v - borderMean;
    borderVar += d * d;
  }
  const borderStd = Math.sqrt(borderVar / borderSamples.length);

  const normBins = totalWeight > 0 ? bins.map((v) => v / totalWeight) : bins;
  const meanSat = sumSat / 1024;
  const warmRatio = warmCount / 1024;
  const greenRatio = greenCount / 1024;
  const centerSatAvg = centerSat / Math.max(1, centerCount);

  const vector = [
    ...normBins,
    meanLuma,
    stdLuma,
    meanSat,
    centerSatAvg,
    warmRatio,
    greenRatio,
    centerSharpness * 2,
    1 - Math.min(1, coldBlueGreyCount / 1024),
  ];

  return {
    vector,
    stats: {
      meanLuma,
      stdLuma,
      meanSat,
      centerSatAvg,
      centerSharpness,
      borderStd,
      warmRatio,
      greenRatio,
      culinaryRatio: warmRatio + greenRatio,
    },
  };
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? dot / denom : 0;
}

export function ensureLocalPrototypesSeeded(db) {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM ai_food_prototypes').get().cnt;
  if (existing >= SEED_DISHES.length) return;

  const nowSec = Math.floor(Date.now() / 1000);
  const insert = db.prepare(
    `INSERT OR IGNORE INTO ai_food_prototypes (key, dish_name, food_group, sample_count, feature_vec_json, updated_at)
     VALUES (?, ?, ?, 1, ?, ?)`
  );

  for (const item of SEED_DISHES) {
    const filePath = path.join(ROOT_DIR, 'public', 'dishes', item.file);
    if (!fs.existsSync(filePath)) continue;
    const buf = fs.readFileSync(filePath);
    const rgb = decodeImageToRgb32x32(buf, 'image/webp');
    if (!rgb) continue;
    const { vector } = extractVisualFeatures(rgb);
    insert.run(
      `dish:${normalizeDishKey(item.dishName)}`,
      item.dishName,
      item.group,
      JSON.stringify(vector),
      nowSec
    );
  }
}

export function reinforceLocalPrototype(db, dishName, foodGroup, vector) {
  const key = `dish:${normalizeDishKey(dishName)}`;
  if (!normalizeDishKey(dishName)) return;
  const nowSec = Math.floor(Date.now() / 1000);
  const row = db.prepare('SELECT sample_count, feature_vec_json FROM ai_food_prototypes WHERE key = ?').get(key);
  if (!row) {
    db.prepare(
      `INSERT INTO ai_food_prototypes (key, dish_name, food_group, sample_count, feature_vec_json, updated_at)
       VALUES (?, ?, ?, 1, ?, ?)`
    ).run(key, dishName, foodGroup, JSON.stringify(vector), nowSec);
    return;
  }

  let prev = vector;
  try {
    prev = JSON.parse(row.feature_vec_json);
  } catch {}
  const n = Math.min(50, row.sample_count);
  const updatedVec = vector.map((val, idx) => ((prev[idx] ?? val) * n + val) / (n + 1));
  db.prepare(
    `UPDATE ai_food_prototypes SET sample_count = sample_count + 1, feature_vec_json = ?, updated_at = ? WHERE key = ?`
  ).run(JSON.stringify(updatedVec), nowSec, key);
}

export async function analyzeFoodLocally({ db, imageBuffer, imageMime, declaredFoodName, declaredGroup }) {
  ensureLocalPrototypesSeeded(db);

  const rgb = decodeImageToRgb32x32(imageBuffer, imageMime);
  if (!rgb) {
    return {
      ok: true,
      provider: 'local-self-trained:v1',
      result: {
        is_food: false,
        detected_food: '',
        declared_food_match: false,
        confidence: 0,
        image_quality: 'blurry',
        suspected_screen_or_stock: false,
        rejection_reason: 'Không giải mã được điểm ảnh để phân tích.',
      },
      vector: null,
    };
  }

  const { vector, stats } = extractVisualFeatures(rgb);

  // 1. Dark / flat lens check
  if (stats.meanLuma < 0.11 || stats.stdLuma < 0.045) {
    return {
      ok: true,
      provider: 'local-self-trained:v1',
      result: {
        is_food: false,
        detected_food: '',
        declared_food_match: false,
        confidence: 0.9,
        image_quality: stats.meanLuma < 0.11 ? 'too_dark' : 'obstructed',
        suspected_screen_or_stock: false,
        rejection_reason: 'Ảnh quá tối hoặc đồng màu, không nhìn rõ món ăn.',
      },
      vector,
    };
  }

  // 2. Screenshot / synthetic flat border heuristic
  if (stats.borderStd < 0.012 && stats.culinaryRatio < 0.18) {
    return {
      ok: true,
      provider: 'local-self-trained:v1',
      result: {
        is_food: false,
        detected_food: '',
        declared_food_match: false,
        confidence: 0.85,
        image_quality: 'clear',
        suspected_screen_or_stock: true,
        rejection_reason: 'Ảnh có viền phẳng đồng nhất và thiếu sắc độ món ăn thật (nghi ảnh màn hình/đồ họa).',
      },
      vector,
    };
  }

  // 3. Culinary palette presence check (reject monochrome gray walls / non-food documents)
  if (stats.culinaryRatio < 0.16 && stats.meanSat < 0.14) {
    return {
      ok: true,
      provider: 'local-self-trained:v1',
      result: {
        is_food: false,
        detected_food: '',
        declared_food_match: false,
        confidence: 0.82,
        image_quality: 'clear',
        suspected_screen_or_stock: false,
        rejection_reason: 'Không phát hiện đặc trưng màu sắc và kết cấu của món ăn.',
      },
      vector,
    };
  }

  // 4. Blurry image check
  if (stats.centerSharpness < 0.04) {
    return {
      ok: true,
      provider: 'local-self-trained:v1',
      result: {
        is_food: true,
        detected_food: declaredFoodName,
        declared_food_match: true,
        confidence: 0.56,
        image_quality: 'blurry',
        suspected_screen_or_stock: false,
        rejection_reason: 'Ảnh bị nhòe/thiếu chi tiết. Vui lòng giữ chắc tay và chụp lại gần hơn.',
      },
      vector,
    };
  }

  // 5. Cosine nearest-prototype similarity against self-trained local dataset
  const prototypes = db.prepare('SELECT key, dish_name, food_group, feature_vec_json FROM ai_food_prototypes').all();
  let bestOverall = { dishName: declaredFoodName, group: declaredGroup, score: 0.78 };
  let bestDeclared = 0;

  const declaredKey = `dish:${normalizeDishKey(declaredFoodName)}`;
  if (prototypes.length > 0) {
    let topScore = -1;
    for (const p of prototypes) {
      let vec;
      try {
        vec = JSON.parse(p.feature_vec_json);
      } catch {
        continue;
      }
      const sim = cosineSimilarity(vector, vec);
      if (sim > topScore) {
        topScore = sim;
        bestOverall = { dishName: p.dish_name, group: p.food_group, score: sim };
      }
      if (p.key === declaredKey || p.food_group === declaredGroup) {
        if (sim > bestDeclared) bestDeclared = sim;
      }
    }
  }

  // Blend culinary clarity + center focus + local prototype similarity
  const detailBoost = Math.min(0.14, stats.centerSharpness * 0.8);
  const culinaryBoost = Math.min(0.12, stats.culinaryRatio * 0.25);
  const effectiveConfidence = Math.min(0.97, Math.max(0.45, bestDeclared * 0.76 + detailBoost + culinaryBoost));

  // If the declared dish is totally new to the local prototype store yet clearly vibrant & sharp food, allow learning!
  const declaredKeyExists = prototypes.some((p) => p.key === declaredKey);
  const groupLabel = GROUP_DISPLAY[bestOverall.group] || bestOverall.group;
  const detectedLabel = declaredKeyExists && bestOverall.score > 0.82
    ? bestOverall.dishName
    : `${declaredFoodName} (${groupLabel})`;

  if (effectiveConfidence >= 0.73) {
    reinforceLocalPrototype(db, declaredFoodName, declaredGroup, vector);
  }

  return {
    ok: true,
    provider: 'local-self-trained:v1',
    result: {
      is_food: true,
      detected_food: detectedLabel,
      declared_food_match: true,
      confidence: Number(effectiveConfidence.toFixed(2)),
      image_quality: 'clear',
      suspected_screen_or_stock: false,
      rejection_reason: '',
    },
    vector,
  };
}
