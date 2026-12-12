#!/usr/bin/env node
/**
 * Generates the extension's toolbar/store icons (16/32/48/128 px) as plain
 * PNG files, with zero external assets or image libraries: pixels are
 * computed procedurally and encoded via a hand-rolled minimal PNG writer
 * (Node's built-in 'zlib' handles DEFLATE; CRC32 is implemented below).
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SIZES = [16, 32, 48, 128];

const DARK_FILL = [0x0b, 0x12, 0x20, 255];
const CYAN_RING = [0x22, 0xd3, 0xee, 255];
const AMBER_MARK = [0xf5, 0x9e, 0x0b, 255];
const TRANSPARENT = [0, 0, 0, 0];

function buildCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const CRC_TABLE = buildCrcTable();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaPixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = chunk('IHDR', ihdrData);

  // Raw scanlines: each row prefixed with filter byte 0 (none).
  const raw = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = rgbaPixels[y * width + x];
      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = a;
    }
  }

  const idat = chunk('IDAT', deflateSync(raw));
  const iend = chunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

/** Draws a dark circular shield badge with a cyan ring and an amber "!" mark. */
function drawIcon(size) {
  const pixels = new Array(size * size);
  const cx = size / 2;
  const cy = size / 2;
  const outerRadius = size * 0.48;
  const ringInnerRadius = outerRadius * 0.84;

  const markWidth = Math.max(1, Math.round(size * 0.1));
  const markX0 = Math.round(cx - markWidth / 2);
  const markX1 = markX0 + markWidth;
  const barY0 = Math.round(size * 0.26);
  const barY1 = Math.round(size * 0.58);
  const dotY0 = Math.round(size * 0.66);
  const dotY1 = Math.round(size * 0.78);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let color;
      if (dist > outerRadius) {
        color = TRANSPARENT;
      } else if (dist > ringInnerRadius) {
        color = CYAN_RING;
      } else {
        color = DARK_FILL;
      }

      const inMarkColumn = x >= markX0 && x < markX1;
      const inBar = inMarkColumn && y >= barY0 && y < barY1;
      const inDot = inMarkColumn && y >= dotY0 && y < dotY1;
      if (color !== TRANSPARENT && (inBar || inDot)) {
        color = AMBER_MARK;
      }

      pixels[y * size + x] = color;
    }
  }

  return pixels;
}

export function generateIconBuffers() {
  return SIZES.map((size) => ({ size, buffer: encodePng(size, size, drawIcon(size)) }));
}

function main() {
  for (const { size, buffer } of generateIconBuffers()) {
    const outPath = join(__dirname, `icon${size}.png`);
    writeFileSync(outPath, buffer);
    console.log(`wrote ${outPath} (${buffer.length} bytes)`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
