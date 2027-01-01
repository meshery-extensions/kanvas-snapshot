// Unit tests for the pure design-load checks used by the Cypress
// waitForDesignFullyLoaded command (issue #169: snapshots stalling on the
// loading screen when the design APIs are slow).
// Run: node --test __tests__/design-load-state.test.js
const assert = require("node:assert/strict");
const { test } = require("node:test");

const {
  designLoadState,
} = require("../cypress-action/cypress/support/designLoadState");

const CANVAS_QUERY = "#cy-canvas-container";

const element = ({ visible = true, width = 0, height = 0 } = {}) => ({
  width,
  height,
  visibility: visible ? "visible" : "hidden",
  display: visible ? "block" : "none",
  getClientRects: () => (visible ? [{}] : []),
});

const fakeWindow = ({
  cyto = true,
  viewport = { width: 800, height: 600 },
  nodeCount = 3,
  loadingIndicators = [],
  canvases = [element({ width: 800, height: 600 })],
} = {}) => ({
  cyto: cyto
    ? {
        width: () => viewport.width,
        height: () => viewport.height,
        nodes: () => ({ length: nodeCount }),
      }
    : undefined,
  document: {
    querySelectorAll: (query) =>
      query === `${CANVAS_QUERY} canvas` ? canvases : loadingIndicators,
  },
  getComputedStyle: (el) => ({
    visibility: el.visibility,
    display: el.display,
  }),
});

test("a rendered design with no loading indicator is ready", () => {
  const state = designLoadState(fakeWindow(), CANVAS_QUERY);
  assert.equal(state.ready, true);
  assert.equal(state.nodeCount, 3);
});

test("a visible loading indicator blocks readiness even with nodes rendered", () => {
  const state = designLoadState(
    fakeWindow({ loadingIndicators: [element()] }),
    CANVAS_QUERY
  );
  assert.equal(state.ready, false);
  assert.match(state.reason, /loading indicator/);
});

test("a hidden loading indicator does not block readiness", () => {
  const state = designLoadState(
    fakeWindow({ loadingIndicators: [element({ visible: false })] }),
    CANVAS_QUERY
  );
  assert.equal(state.ready, true);
});

test("no cytoscape instance yet is not ready", () => {
  const state = designLoadState(fakeWindow({ cyto: false }), CANVAS_QUERY);
  assert.equal(state.ready, false);
  assert.match(state.reason, /cytoscape/);
});

test("a zero-size canvas viewport is not ready", () => {
  const state = designLoadState(
    fakeWindow({ viewport: { width: 0, height: 600 } }),
    CANVAS_QUERY
  );
  assert.equal(state.ready, false);
  assert.match(state.reason, /viewport/);
});

test("a loaded empty design with a painted canvas is ready", () => {
  const state = designLoadState(fakeWindow({ nodeCount: 0 }), CANVAS_QUERY);
  assert.equal(state.ready, true);
  assert.equal(state.nodeCount, 0);
});

test("an empty design whose canvas is not painted yet is not ready", () => {
  const state = designLoadState(
    fakeWindow({ nodeCount: 0, canvases: [element({ width: 0, height: 0 })] }),
    CANVAS_QUERY
  );
  assert.equal(state.ready, false);
  assert.match(state.reason, /not painted/);
});

test("an empty design still showing a loading indicator is not ready", () => {
  const state = designLoadState(
    fakeWindow({ nodeCount: 0, loadingIndicators: [element()] }),
    CANVAS_QUERY
  );
  assert.equal(state.ready, false);
});
