// Only known benign browser errors are suppressed. Every other uncaught
// exception fails the test so real application errors surface instead of
// being silently hidden. Add a pattern here only with evidence that the
// error is benign in this application.
const BENIGN_ERROR_PATTERNS = [
  /ResizeObserver loop limit exceeded/,
  /ResizeObserver loop completed with undelivered notifications/,
];

Cypress.on("uncaught:exception", (err, runnable) => {
  const isBenign = BENIGN_ERROR_PATTERNS.some((pattern) =>
    pattern.test(err.message)
  );

  if (isBenign) {
    console.warn("Ignoring known benign application error:", err.message);
    // returning false here prevents Cypress from failing the test
    return false;
  }

  console.error("Uncaught Application Error :", err, runnable);
  // Do not return false: let Cypress fail the test on real errors.
});
