// Entry for make.fun news-image-20261129.
// The front page is rendered ahead of time by build.mjs; this program only hands it over:
// it copies entry.png from the repository to the output directory, byte for byte.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const png = readFileSync(join(repo, "entry.png"));

// Refuse to hand over something the gate would reject: not a PNG, cut short, or over 1 MiB.
const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const iend = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (!png.subarray(0, 8).equals(signature)) throw new Error("entry.png is not a PNG");
if (!png.subarray(png.length - 8).equals(iend)) throw new Error("entry.png is truncated");
if (png.length > 1048576) throw new Error(`entry.png is ${png.length} bytes, over 1 MiB`);
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width > 1024 || height > 1024) throw new Error(`entry.png is ${width}x${height}, over 1024x1024`);

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
