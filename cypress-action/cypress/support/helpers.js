import { canvasContainer, DESIGNER, MESHMAP_PATH } from "./constants";

export function waitFor(str) {
  return "@" + str;
}

export function id(str) {
  return "#" + str;
}

const doInitialSetup = () => {
  // cy.setViewPort();
  cy.dpiAndResize(3, 1920, 1080);
  cy.login();
  cy.setReleaseTag();
  cy.interceptCapabilities();
  cy.setMode(DESIGNER);
};

// Wait on observable readiness instead of the extension network request:
// a cached /api/provider/extension response on a repeat visit (e.g. the
// dark-theme run after the light-theme run) may never reach an intercept,
// so cy.wait on that alias can hang even though the extension loaded.
// The canvas being visible with a live cytoscape instance proves the
// extension rendered, whether the response came from cache or network.
const waitForCanvasReady = (timeout) => {
  cy.get(canvasContainer.query, { timeout }).should("be.visible");
  cy.window({ timeout }).should((win) => {
    expect(win.cyto, "cytoscape instance").to.exist;
  });
};

export const beforeEachCallback = () => {
  doInitialSetup();
  cy.visit(MESHMAP_PATH);
  waitForCanvasReady(15000);
};

export const setThemeMode = async (mode) => {
  const window = await cy.window();
  window.localStorage.setItem("theme", mode);
};

export const beforeEachCallbackForCustomUrl = (customPath, theme = "light") => {
  cy.setThemeMode(theme);
  doInitialSetup();
  cy.visit(customPath);
  waitForCanvasReady(60_000);
};

export const saveGraph = (cy) => {
  let image = cy.png();
  let lnk = document.createElement("a"),
    date = new Date(),
    e;
  lnk.href = image;
  lnk.download =
    "MeshMap-" + date.toDateString() + "/" + date.toLocaleTimeString() + ".png";

  if (document.createEvent) {
    e = document.createEvent("MouseEvents");
    e.initMouseEvent(
      "click",
      true,
      true,
      window,
      0,
      0,
      0,
      0,
      0,
      false,
      false,
      false,
      false,
      0,
      null
    );

    lnk.dispatchEvent(e);
  } else if (lnk.fireEvent) {
    lnk.fireEvent("onclick");
  }
};
