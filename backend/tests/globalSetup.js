// Runs once before the whole test run.
// Creates the test database if needed and applies database/schema.sql.
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

require("./env");

module.exports = async () => {
    const connection = {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT),
    };

    const testDbName = process.env.DB_NAME;

    // 1. Create the test database if it does not exist yet
    const admin = new Client({ ...connection, database: "postgres" });
    await admin.connect();

    const exists = await admin.query(
        "SELECT 1 FROM pg_database WHERE datname = $1",
        [testDbName]
    );

    if (exists.rowCount === 0) {
        await admin.query(`CREATE DATABASE "${testDbName}"`);
    }

    await admin.end();

    // 2. Apply the schema if the tables are not there yet
    const db = new Client({ ...connection, database: testDbName });
    await db.connect();

    const { rows } = await db.query("SELECT to_regclass('public.users') AS users_table");

    if (!rows[0].users_table) {
        const schema = fs.readFileSync(
            path.join(__dirname, "..", "database", "schema.sql"),
            "utf8"
        );
        await db.query(schema);
    }

    await db.end();
};
