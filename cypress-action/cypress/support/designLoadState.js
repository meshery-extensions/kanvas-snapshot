// Pure checks for whether a design has finished loading, kept free of
// Cypress globals so they can be unit-tested with plain Node
// (__tests__/design-load-state.test.js). The retryable Cypress command that
// polls this state lives in commands.js (waitForDesignFullyLoaded).

const LOADING_INDICATOR_QUERY =
  '[role="progressbar"], .MuiCircularProgress-root, [aria-busy="true"], ' +
  '[data-cy*="loading" i], [data-testid*="loading" i]';

function hasVisibleLoadingIndicator(win) {
  if (!win || !win.document) {
    return false;
  }
  return Array.from(
    win.document.querySelectorAll(LOADING_INDICATOR_QUERY)
  ).some(
    (el) =>
      el.getClientRects().length > 0 &&
      win.getComputedStyle(el).visibility !== "hidden" &&
      win.getComputedStyle(el).display !== "none"
  );
}

// Returns { ready, reason, nodeCount }. A design is fully loaded when the
// cytoscape instance exists with a non-zero viewport, no loading indicator
// is visible (even if some nodes have already rendered -- the rest may
// still be streaming in behind the loading screen), and either nodes have
// rendered or, for a valid empty design, the canvas layers are painted.
function designLoadState(win, canvasQuery) {
  const cyto = win && win.cyto;
  if (!cyto) {
    return { ready: false, reason: "cytoscape instance not created yet", nodeCount: 0 };
  }
  if (!(cyto.width() > 0) || !(cyto.height() > 0)) {
    return { ready: false, reason: "canvas viewport has no size yet", nodeCount: 0 };
  }

  const nodeCount = cyto.nodes().length;

  if (hasVisibleLoadingIndicator(win)) {
    return { ready: false, reason: "loading indicator still visible", nodeCount };
  }
  if (nodeCount > 0) {
    return { ready: true, reason: "design nodes rendered", nodeCount };
  }

  const canvases = win.document.querySelectorAll(`${canvasQuery} canvas`);
  const painted = Array.from(canvases).some(
    (canvas) => canvas.width > 0 && canvas.height > 0
  );
  if (!painted) {
    return { ready: false, reason: "empty canvas not painted yet", nodeCount };
  }
  return { ready: true, reason: "empty design loaded", nodeCount };
}

module.exports = {
  LOADING_INDICATOR_QUERY,
  hasVisibleLoadingIndicator,
  designLoadState,
};
