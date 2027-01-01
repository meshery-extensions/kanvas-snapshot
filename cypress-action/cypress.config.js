const { defineConfig } = require('cypress')

module.exports = defineConfig({
  projectId: 'nn4zww',
  // Slow design APIs can stall on the loading screen past Cypress's 60s
  // default page-load timeout, making cy.visit quit before the design has
  // loaded (issue #169). Give the page load the same bounded budget as the
  // design-load wait in cypress/support/commands.js.
  pageLoadTimeout: 120000,
  env: {
    token: '',
    releasetag: '',
    applicationId: "",
    codeCoverage: {
      url: '/api/__coverage__',
    },
  },
  e2e: {
    // We've imported your old cypress plugins here.
    // You may want to clean this up later by importing these.
    setupNodeEvents(on, config) {
      return require('./cypress/plugins/index.js')(on, config)
    },
    baseUrl: 'https://playground.meshery.io',
    specPattern: 'cypress/e2e/**/*.{js,jsx,ts,tsx}',
  },
  videoCompression: false
})