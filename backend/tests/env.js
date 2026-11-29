// Keep dotenv quiet during tests (it logs on every load otherwise).
process.env.DOTENV_CONFIG_QUIET = "true";

// Loaded before every test file (and by globalSetup).
// Points the app at a separate TEST database so real data is never touched.
require("dotenv").config({ quiet: true });

process.env.DB_NAME = process.env.TEST_DB_NAME || "sweety_test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret";

// Safety net: the tests TRUNCATE tables, so refuse to run on anything
// that does not look like a test database.
if (!/test/i.test(process.env.DB_NAME)) {
    throw new Error(
        `Refusing to run tests against database "${process.env.DB_NAME}". ` +
        `Set TEST_DB_NAME to a name containing "test".`
    );
}
