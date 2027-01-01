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

const LOADING_INDICATOR_QUERY =
    '[role="progressbar"], .MuiCircularProgress-root, ' +
    '[data-cy*="loading" i], [data-testid*="loading" i]';

const hasVisibleLoadingIndicator = (win) =>
    Array.from(win.document.querySelectorAll(LOADING_INDICATOR_QUERY)).some(
        (el) =>
            el.getClientRects().length > 0 &&
            win.getComputedStyle(el).visibility !== "hidden" &&
            win.getComputedStyle(el).display !== "none",
    );

const waitForDesignRender = () => {
    // Retry until the canvas is visible and the design has actually
    // rendered into it, instead of sleeping for a fixed duration.
    // A non-empty design must have rendered nodes. A valid empty design
    // (zero nodes) also passes once it has finished loading: the canvas
    // layers are painted, the cytoscape instance exists with a non-zero
    // viewport, and no loading indicator is visible. That distinguishes
    // "loaded and empty" (blank snapshot) from "still loading".
    cy.get(canvasContainer.query, { timeout: 60_000 }).should("be.visible");
    cy.window({ timeout: 60_000 }).should((win) => {
        expect(win.cyto, "cytoscape instance").to.exist;
        expect(win.cyto.width(), "canvas viewport width").to.be.greaterThan(0);
        expect(win.cyto.height(), "canvas viewport height").to.be.greaterThan(0);
        if (win.cyto.nodes().length > 0) {
            return;
        }
        const canvases = win.document.querySelectorAll(
            `${canvasContainer.query} canvas`,
        );
        expect(
            Array.from(canvases).some(
                (canvas) => canvas.width > 0 && canvas.height > 0,
            ),
            "painted canvas layer for empty design",
        ).to.eq(true);
        expect(
            hasVisibleLoadingIndicator(win),
            "visible design loading indicator",
        ).to.eq(false);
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
    // Retryable check that the fitted viewport is in effect before
    // screenshotting, so the capture cannot use the pre-fit frame:
    // zoom/pan must be finite and, for a non-empty design, every node
    // must lie inside the current viewport extent (small tolerance for
    // rounding at the edges after fit()/center()).
    cy.window({ timeout: 60_000 }).should((win) => {
        const cytoscape = win.cyto;
        expect(cytoscape, "cytoscape instance").to.exist;
        expect(cytoscape.zoom(), "viewport zoom after fit").to.be.finite;
        expect(cytoscape.zoom(), "viewport zoom after fit").to.be.greaterThan(0);
        const pan = cytoscape.pan();
        expect(pan.x, "viewport pan x after fit").to.be.finite;
        expect(pan.y, "viewport pan y after fit").to.be.finite;
        if (cytoscape.nodes().length > 0) {
            const extent = cytoscape.extent();
            const bounds = cytoscape.nodes().boundingBox();
            const tolerance = 2;
            expect(bounds.x1, "nodes left edge in viewport").to.be.at.least(
                extent.x1 - tolerance,
            );
            expect(bounds.y1, "nodes top edge in viewport").to.be.at.least(
                extent.y1 - tolerance,
            );
            expect(bounds.x2, "nodes right edge in viewport").to.be.at.most(
                extent.x2 + tolerance,
            );
            expect(bounds.y2, "nodes bottom edge in viewport").to.be.at.most(
                extent.y2 + tolerance,
            );
        }
    });
    // Let the browser paint the fitted viewport (two animation frames)
    // before taking the screenshot.
    cy.window().then(
        (win) =>
            new Cypress.Promise((resolve) => {
                win.requestAnimationFrame(() =>
                    win.requestAnimationFrame(resolve),
                );
            }),
    );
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
