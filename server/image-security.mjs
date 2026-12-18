import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const EDITOR_SIGNATURES = [
  'adobe photoshop',
  'photoshop',
  'lightroom',
  'gimp',
  'canva',
  'picsart',
  'snapseed',
  'meitu',
  'midjourney',
  'stable diffusion',
  'dall-e',
  'screenshot',
  'screen capture',
  'android systemui',
  'snagit',
];

function detectFraudStrings(textChunks) {
  const joined = textChunks.join('\n').toLowerCase();
  const hits = [];
  for (const sig of EDITOR_SIGNATURES) {
    if (joined.includes(sig)) hits.push(sig);
  }
  return hits;
}

function detectImageTypeAndDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A + IHDR
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    const chunkType = buf.toString('ascii', 12, 16);
    if (chunkType !== 'IHDR') return null;
    return {
      mime: 'image/png',
      ext: 'png',
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }

  // WebP: RIFF .... WEBP
  if (
    buf.length >= 30 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const fourcc = buf.toString('ascii', 12, 16);
    if (fourcc === 'VP8X' && buf.length >= 30) {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { mime: 'image/webp', ext: 'webp', width: w, height: h };
    }
    if (fourcc === 'VP8 ' && buf.length >= 30) {
      const w = buf.readUInt16LE(26) & 0x3fff;
      const h = buf.readUInt16LE(28) & 0x3fff;
      return { mime: 'image/webp', ext: 'webp', width: w, height: h };
    }
    if (fourcc === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const w = (bits & 0x3fff) + 1;
      const h = ((bits >> 14) & 0x3fff) + 1;
      return { mime: 'image/webp', ext: 'webp', width: w, height: h };
    }
    return { mime: 'image/webp', ext: 'webp', width: 0, height: 0 };
  }

  // JPEG: FF D8 FF ... find SOF0..SOF3
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    let pos = 2;
    while (pos + 4 <= buf.length) {
      if (buf[pos] !== 0xff) break;
      const marker = buf[pos + 1];
      if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
      if (marker >= 0xd0 && marker <= 0xd7) {
        pos += 2;
        continue;
      }
      const len = buf.readUInt16BE(pos + 2);
      if (len < 2 || pos + 2 + len > buf.length) break;
      if (marker >= 0xc0 && marker <= 0xc3 && pos + 9 <= buf.length) {
        const height = buf.readUInt16BE(pos + 5);
        const width = buf.readUInt16BE(pos + 7);
        return { mime: 'image/jpeg', ext: 'jpg', width, height };
      }
      pos += 2 + len;
    }
  }

  return null;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function inspectAndStripPng(buf) {
  const out = [buf.subarray(0, 8)];
  const metaTexts = [];
  let pos = 8;
  while (pos + 12 <= buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const end = pos + 12 + length;
    if (end > buf.length) break;
    const data = buf.subarray(pos + 8, pos + 8 + length);

    if (type === 'tEXt' || type === 'iTXt' || type === 'eXIf') {
      metaTexts.push(data.toString('latin1'));
    } else if (type === 'zTXt') {
      const nul = data.indexOf(0);
      if (nul >= 0 && nul + 2 < data.length) {
        try {
          metaTexts.push(data.subarray(0, nul).toString('latin1') + ' ' + zlib.inflateSync(data.subarray(nul + 2)).toString('utf8'));
        } catch {}
      }
    }

    const stripTypes = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']);
    if (!stripTypes.has(type)) {
      out.push(buf.subarray(pos, end));
    }
    pos = end;
    if (type === 'IEND') break;
  }
  return { buffer: Buffer.concat(out), metadataFlags: detectFraudStrings(metaTexts) };
}

function inspectAndStripJpeg(buf) {
  const out = [Buffer.from([0xff, 0xd8])];
  const metaTexts = [];
  let pos = 2;
  while (pos < buf.length) {
    if (buf[pos] !== 0xff) {
      // Unexpected sync byte; copy remainder safely
      out.push(buf.subarray(pos));
      break;
    }
    const marker = buf[pos + 1];
    if (marker === 0xda) {
      // SOS: entropy-coded scan data runs until EOI
      out.push(buf.subarray(pos));
      break;
    }
    if (marker === 0xd9) {
      out.push(Buffer.from([0xff, 0xd9]));
      break;
    }
    if (marker >= 0xd0 && marker <= 0xd8) {
      out.push(buf.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }
    if (pos + 4 > buf.length) break;
    const segLen = buf.readUInt16BE(pos + 2);
    const end = Math.min(buf.length, pos + 2 + segLen);
    // Keep APP0 (JFIF); inspect and strip APP1..APP15 (EXIF/XMP/Adobe/ICC) and COM
    const isMeta = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (isMeta) {
      metaTexts.push(buf.subarray(pos + 4, end).toString('latin1'));
    } else {
      out.push(buf.subarray(pos, end));
    }
    pos = end;
  }
  return { buffer: Buffer.concat(out), metadataFlags: detectFraudStrings(metaTexts) };
}

function inspectAndStripWebp(buf) {
  const out = [];
  const metaTexts = [];
  let pos = 12;
  while (pos + 8 <= buf.length) {
    const fourcc = buf.toString('ascii', pos, pos + 4);
    const chunkSize = buf.readUInt32LE(pos + 4);
    const padded = chunkSize + (chunkSize & 1);
    const end = Math.min(buf.length, pos + 8 + padded);
    if (fourcc === 'EXIF' || fourcc === 'XMP ' || fourcc === 'ICCP') {
      metaTexts.push(buf.subarray(pos + 8, pos + 8 + chunkSize).toString('latin1'));
    } else {
      out.push(buf.subarray(pos, end));
    }
    pos = end;
  }
  const body = Buffer.concat(out);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 'ascii');
  return { buffer: Buffer.concat([header, body]), metadataFlags: detectFraudStrings(metaTexts) };
}

function grayBytesToDhash(gray9x8) {
  // 8 rows * 8 horizontal comparisons = 64 bits -> 16 hex chars
  let hash = 0n;
  for (let y = 0; y < 8; y++) {
    const rowOffset = y * 9;
    for (let x = 0; x < 8; x++) {
      hash = (hash << 1n) | (gray9x8[rowOffset + x] > gray9x8[rowOffset + x + 1] ? 1n : 0n);
    }
  }
  return hash.toString(16).padStart(16, '0');
}

function decodePngToGray9x8(buf) {
  // Minimal pure-Node PNG decoder fallback when ffmpeg is absent (used in portable/test environments)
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

  const gray = Buffer.alloc(72);
  for (let gy = 0; gy < 8; gy++) {
    const sy = Math.min(height - 1, Math.floor(((gy + 0.5) * height) / 8));
    for (let gx = 0; gx < 9; gx++) {
      const sx = Math.min(width - 1, Math.floor(((gx + 0.5) * width) / 9));
      const idx = sy * stride + sx * bpp;
      if (bpp === 1) {
        gray[gy * 9 + gx] = raw[idx];
      } else {
        gray[gy * 9 + gx] = Math.round(0.299 * raw[idx] + 0.587 * raw[idx + 1] + 0.114 * raw[idx + 2]);
      }
    }
  }
  return gray;
}

export function computePerceptualDhash(buf, mime) {
  const res = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-vf', 'scale=9:8:flags=area,format=gray', '-f', 'rawvideo', 'pipe:1'],
    { input: buf, maxBuffer: 4096, timeout: 4000 }
  );
  if (res.status === 0 && Buffer.isBuffer(res.stdout) && res.stdout.length === 72) {
    return grayBytesToDhash(res.stdout);
  }

  if (mime === 'image/png') {
    const gray = decodePngToGray9x8(buf);
    if (gray) return grayBytesToDhash(gray);
  }

  // Fallback structural grid fingerprint when ffmpeg is missing and input is non-PNG
  const grid = Buffer.alloc(72);
  const step = Math.max(1, Math.floor(buf.length / 72));
  for (let i = 0; i < 72; i++) {
    grid[i] = buf[Math.min(buf.length - 1, i * step)];
  }
  return grayBytesToDhash(grid);
}

export function hammingDistanceHex(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 64;
  let xor = BigInt(`0x${hexA}`) ^ BigInt(`0x${hexB}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

export function buildSolidPng(width, height, colorFn) {
  // Useful helper for unit testing real PNG decoding without external fixtures
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const row = y * (1 + width * 3);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = colorFn(x, y);
      const px = row + 1 + x * 3;
      raw[px] = r & 0xff;
      raw[px + 1] = g & 0xff;
      raw[px + 2] = b & 0xff;
    }
  }
  const idat = zlib.deflateSync(raw);
  const makeChunk = (type, data) => {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function processUploadedImage(rawBuf, securityConfig) {
  if (!Buffer.isBuffer(rawBuf) || rawBuf.length === 0) {
    return { ok: false, code: 'EMPTY_IMAGE', message: 'Ảnh tải lên bị trống.' };
  }
  if (rawBuf.length > securityConfig.maxImageBytes) {
    return { ok: false, code: 'IMAGE_TOO_LARGE', message: 'Kích thước ảnh vượt quá giới hạn 6MB.' };
  }

  const info = detectImageTypeAndDimensions(rawBuf);
  if (!info) {
    return { ok: false, code: 'INVALID_IMAGE_FORMAT', message: 'Định dạng ảnh không hợp lệ (chỉ chấp nhận JPEG, PNG, WebP).' };
  }
  if (info.width < securityConfig.minImageWidth || info.height < securityConfig.minImageHeight) {
    return {
      ok: false,
      code: 'IMAGE_TOO_SMALL',
      message: `Ảnh quá nhỏ (${info.width}×${info.height}px). Cần tối thiểu ${securityConfig.minImageWidth}×${securityConfig.minImageHeight}px.`,
    };
  }

  let stripped;
  if (info.mime === 'image/png') stripped = inspectAndStripPng(rawBuf);
  else if (info.mime === 'image/jpeg') stripped = inspectAndStripJpeg(rawBuf);
  else stripped = inspectAndStripWebp(rawBuf);

  const sha256 = crypto.createHash('sha256').update(stripped.buffer).digest('hex');
  const dhash = computePerceptualDhash(stripped.buffer, info.mime);

  return {
    ok: true,
    mime: info.mime,
    ext: info.ext,
    width: info.width,
    height: info.height,
    bytes: stripped.buffer.length,
    buffer: stripped.buffer,
    sha256,
    dhash,
    metadataFlags: stripped.metadataFlags,
  };
}
