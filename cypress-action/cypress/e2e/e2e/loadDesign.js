/// <reference types="cypress" />
/// <reference types="../../support" />

import { canvasContainer } from "../../support/constants";
import { beforeEachCallbackForCustomUrl } from "../../support/helpers";

const InfraShot = (theme) => {
    return describe(`Infra Shot Automated Runner ${theme} Mode`, () => {
        beforeEach(() =>
            beforeEachCallbackForCustomUrl(
                `/extension/meshmap?mode=design&design=${getDesignId()}&render=full`,
                theme,
            ),
        );

        it(`take light mode infra shot`, () => {
            const designId = getDesignId();
            waitForDesignRender();
            captureSnapshot({
                designId: designId,
                theme,
            });
        });
    });
};

const getDesignId = () => {
    return Cypress.env("applicationId").replace(/['"]+/g, "");
};

const waitForDesignRender = () => {
    // Retry until the canvas is visible and the design has actually
    // rendered into it, instead of sleeping for a fixed duration.
    // Note: this assumes the design contains at least one node.
    cy.get(canvasContainer.query, { timeout: 60_000 }).should("be.visible");
    cy.window({ timeout: 60_000 }).should((win) => {
        expect(win.cyto, "cytoscape instance").to.exist;
        expect(win.cyto.nodes().length, "rendered design nodes").to.be.greaterThan(0);
    });
};

const snapshotPath = (designId, theme) => {
    return `snapshot-${theme}`;
};

const captureSnapshot = ({ designId, theme }) => {
    console.log("Taking snapshot", designId, theme);
    removeWidgets();
    cy.window({ timeout: 60_000 })
        .its("cyto")
        .should("exist")
        .then((cytoscape) => {
            cytoscape.fit();
            cytoscape.center();
        });
    const path = snapshotPath(designId, theme);

    cy.get("main", { timeout: 10 * 1000 })
        .should("be.visible")
        .screenshot(path, {
            //blackout: [".hide-from-snapshot"], // hides elements before screenshot
            scale: true,
        });
    console.log(`Snapshot taken at ${path}`);
};

const safeHide = (selector) => {
    cy.get("body").then(($body) => {
        if ($body.find(selector).length) {
            cy.get(selector).invoke("css", "visibility", "hidden");
        }
    });
};

const removeWidgets = () => {
    safeHide("#action-toolbar");
    safeHide("#kanvas-bottom-dock");
    safeHide("#left-navigation-bar");
    safeHide("#left-tab");
    safeHide("#top-navigation-bar");
    safeHide(".hide-from-snapshot");
};

["light", "dark"].forEach((theme) => {
    InfraShot(theme);
});
