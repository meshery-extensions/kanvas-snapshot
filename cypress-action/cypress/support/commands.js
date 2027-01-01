// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })

const { canvasContainer, designEndpoint } = require("./constants");
const { designLoadState } = require("./designLoadState");

Cypress.Commands.add("login", () => {
  const token = Cypress.env("token");
  cy.setCookie("meshery-provider", "Layer5");
  cy.setCookie("token", token);
});

Cypress.Commands.add("setReleaseTag", (version) => {
  cy.readFile("cypress/fixtures/capabilities.json", (err, data) => {
    if (err) {
      return console.error(err);
    }
  }).then((data) => {
    if (!version) {
      version = Cypress.env("releasetag");
    }
    data["package_version"] = version;
    data[
      "package_url"
    ] = `https://github.com/layer5labs/meshery-extensions-packages/releases/download/${version}/provider-meshery.tar.gz`;
    cy.writeFile("cypress/fixtures/capabilities.json", JSON.stringify(data));
  });
});

Cypress.Commands.add("setMode", (mode) => {
  window.localStorage.setItem("mode", mode);
});

Cypress.Commands.add("setThemeMode", (mode) => {
  window.localStorage.setItem("Theme", mode);
});

Cypress.Commands.add("interceptCapabilities", () => {
  cy.intercept("GET", "/api/provider/capabilities", {
    fixture: "capabilities.json",
  }).as("getCapabilites");
});

Cypress.Commands.add("setViewPort", () => {
  cy.viewport(1920, 1080);
});

Cypress.Commands.add("deleteDesign", (designId) => {
  cy.request({
    url: `${designEndpoint.absolutePath}/${designId}`,
    method: "DELETE",
  }).then((resp) => {
    console.log("resp", resp);
    cy.log(resp.status);
  });
});

Cypress.Commands.add("disableCollaboration", () => {
  cy.request("POST", "http://localhost:9081/api/user/prefs", {
    usersExtensionPreferences: {
      canvasSettings: {
        hideGrid: true,
        snapToGrid: false,
        collaborationIsEnabled: false,
      },
      showTutorialVideo: false,
    },
  });
});

Cypress.Commands.add("enableCollaboration", () => {
  cy.request("POST", "http://localhost:9081/api/user/prefs", {
    usersExtensionPreferences: {
      canvasSettings: {
        hideGrid: true,
        snapToGrid: false,
        collaborationIsEnabled: true,
      },
      showTutorialVideo: false,
    },
  });
});

Cypress.Commands.add("dpiAndResize", (scaleFactor, width, height) => {
  cy.viewport(width, height);
  cy.wrap(
    Cypress.automation("remote:debugger:protocol", {
      command: "Emulation.setDeviceMetricsOverride",
      params: {
        // target DPR here
        deviceScaleFactor: scaleFactor,
        // width and height set to 0 remove overrides
        width: 0,
        height: 0,
        // my use case didn't
        mobile: false,
      },
    })
  );
});

// Wait until the design has fully loaded before a snapshot is taken.
//
// The snapshot flow used to proceed after fixed sleeps, so when the design
// APIs were slow it quit (or screenshotted) while the loading screen was
// still up. This retryable assertion instead polls the observable load
// state -- canvas visible, live cytoscape viewport, no visible loading
// indicator, and either rendered nodes or a painted empty canvas -- and
// additionally requires the node count to stay stable briefly, so a design
// whose nodes are still streaming in is not captured half-loaded. The wait
// is bounded: a design that never loads still fails, with the load-state
// reason in the assertion message, instead of hanging indefinitely.
Cypress.Commands.add("waitForDesignFullyLoaded", (timeout = 120_000) => {
  cy.get(canvasContainer.query, { timeout }).should("be.visible");

  let lastNodeCount = -1;
  let stableSince = 0;
  cy.window({ timeout }).should((win) => {
    const state = designLoadState(win, canvasContainer.query);
    if (!state.ready) {
      // An interrupted load must not inherit the earlier stability
      // window: require a fresh 2s of stable node count once ready again.
      lastNodeCount = -1;
      stableSince = 0;
    }
    expect(state.ready, `design fully loaded (${state.reason})`).to.eq(true);

    const now = Date.now();
    if (state.nodeCount !== lastNodeCount) {
      lastNodeCount = state.nodeCount;
      stableSince = now;
    }
    expect(now - stableSince, "design node count stable (ms)").to.be.at.least(
      2000
    );
  });
});
