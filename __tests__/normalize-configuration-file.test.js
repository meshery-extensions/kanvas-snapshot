// Regression test for #200: non-ASCII design files were corrupted on upload
// because each character was reduced to the low byte of its UTF-16 code unit.
// Run: node --test __tests__/normalize-configuration-file.test.js
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { test } = require("node:test");

const script = path.join(
  __dirname,
  "..",
  "normalize-configuration-file",
  "index.js"
);
const { getUnit8ArrayForDesign } = require(script);

const design = "name: café\nlabel: 中文 ✓\nemoji: 🚀";

test("non-ASCII design content is encoded as UTF-8 bytes", () => {
  const bytes = getUnit8ArrayForDesign(design);
  assert.deepEqual(bytes, Array.from(Buffer.from(design, "utf8")));
  assert.equal(Buffer.from(bytes).toString("utf8"), design);
});

test("the issue repro yields 29 UTF-8 bytes, not 22 truncated ones", () => {
  const repro = "name: café\nlabel: 中文 ✓";
  assert.equal(getUnit8ArrayForDesign(repro).length, 29);
});

test("ASCII design content is unchanged", () => {
  const ascii = "name: demo\nlabel: plain";
  assert.deepEqual(
    getUnit8ArrayForDesign(ascii),
    Array.from(Buffer.from(ascii, "utf8"))
  );
});

test("the CLI prints the UTF-8 bytes for pattern_file, as the upload script reads them", () => {
  const out = execFileSync(process.execPath, [script], {
    env: { ...process.env, pattern_file: design },
    encoding: "utf8",
  });
  const bytes = out.match(/\d+/g).map(Number);
  assert.deepEqual(bytes, Array.from(Buffer.from(design, "utf8")));
});
