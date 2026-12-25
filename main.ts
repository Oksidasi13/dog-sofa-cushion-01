// SPDX-License-Identifier: MIT
// Before shipping the bundled cartoon, prove it fits the image gate:
// a complete 1024x1024 PNG, at most 1 MiB, closing IEND chunk intact.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const artwork = join(here, "entry.png");
const bytes = readFileSync(artwork);

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < 33 || PNG_MAGIC.some((expected, i) => bytes[i] !== expected)) {
  throw new Error("entry.png does not start with the PNG signature");
}
if (bytes.toString("ascii", 12, 16) !== "IHDR") {
  throw new Error("entry.png is missing its IHDR header chunk");
}

const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png measures ${width}x${height}; the gate wants 1024x1024`);
}

const ONE_MIB = 1024 * 1024;
if (bytes.length > ONE_MIB) {
  throw new Error(`entry.png weighs ${bytes.length} bytes, past the 1 MiB ceiling`);
}
if (!bytes.subarray(-12).includes(Buffer.from("IEND"))) {
  throw new Error("entry.png never reaches its closing IEND chunk");
}

const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(destination, { recursive: true });
copyFileSync(artwork, join(destination, "entry.png"));
console.log(`entry.png written: ${bytes.length} bytes, ${width}x${height} -> ${destination}`);
