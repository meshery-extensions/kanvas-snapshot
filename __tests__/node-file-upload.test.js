// Runs node-file-upload/index.js from a copy laid out like the action, with axios
// stubbed, and checks what it sends and prints. Run: node --test __tests__/node-file-upload.test.js
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const script = path.join(__dirname, "..", "node-file-upload", "index.js");

// Prints each request's assetLocation, then settles the way `reply` says.
const axiosStub = (reply) => `
exports.post = (url, form) => {
  console.log("url=" + url);
  console.log("location=" + form.get("assetLocation"));
  return ${reply};
};`;

function run(assetLocation, reply = "Promise.resolve({ data: 'https://example.invalid/a.png' })", extraEnv = {}) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "node-file-upload-"));
  try {
    const shots = path.join(work, "cypress-action/cypress/screenshots/loadDesign.js");
    const upload = path.join(work, "node-file-upload");
    fs.mkdirSync(shots, { recursive: true });
    fs.mkdirSync(path.join(upload, "node_modules/axios"), { recursive: true });
    fs.writeFileSync(path.join(shots, "snapshot-dark.png"), "dark");
    fs.writeFileSync(path.join(shots, "snapshot-light.png"), "light");
    fs.copyFileSync(script, path.join(upload, "index.js"));
    fs.writeFileSync(path.join(upload, "node_modules/axios/index.js"), axiosStub(reply));
    // Uploads are spaced 5 s apart; keep their order without the wait.
    const fast = path.join(work, "fast.js");
    fs.writeFileSync(fast, "const t = setTimeout; global.setTimeout = (f, ms) => t(f, ms / 100);");
    const out = execFileSync(process.execPath, ["-r", fast, path.join(upload, "index.js")], {
      env: { ...process.env, assetLocation, MESHERY_TOKEN: "test-token", CLOUD_URL: undefined, ...extraEnv },
      encoding: "utf8",
      stdio: "pipe",
    });
    return out.trim().split("\n");
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const locations = (lines) => lines.filter((line) => line.startsWith("location="));

test("each screenshot is sent with the location of its theme", () => {
  assert.deepEqual(locations(run("s3/a-light.png,s3/a-dark.png")), ["location=s3/a-dark.png", "location=s3/a-light.png"]);
});

test("a theme without a location is sent without one", () => {
  assert.deepEqual(locations(run("s3/a-light.png")), ["location=null", "location=s3/a-light.png"]);
});

test("no location is sent when assetLocation is empty", () => {
  assert.deepEqual(locations(run("")), ["location=null", "location=null"]);
});

test("an error response is printed", () => {
  const lines = run("", "Promise.reject({ response: { data: 'unauthorized' } })");
  assert.ok(lines.includes("unauthorized"));
});

test("a network error without a response is printed", () => {
  const lines = run("", "Promise.reject(new Error('connect ECONNREFUSED'))");
  assert.ok(lines.includes("connect ECONNREFUSED"));
});

const urls = (lines) => lines.filter((line) => line.startsWith("url="));

test("uploads go to cloud.layer5.io when CLOUD_URL is unset", () => {
  const lines = run("");
  assert.deepEqual(urls(lines), [
    "url=https://cloud.layer5.io/api/integrations/github/meta/artifacts",
    "url=https://cloud.layer5.io/api/integrations/github/meta/artifacts",
  ]);
});

test("uploads go to CLOUD_URL when it is set", () => {
  const lines = run("", undefined, { CLOUD_URL: "https://cloud.kanvas.new/" });
  assert.deepEqual(urls(lines), [
    "url=https://cloud.kanvas.new/api/integrations/github/meta/artifacts",
    "url=https://cloud.kanvas.new/api/integrations/github/meta/artifacts",
  ]);
});
