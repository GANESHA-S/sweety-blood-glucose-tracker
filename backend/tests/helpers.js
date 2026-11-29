const request = require("supertest");
const app = require("../app");
const pool = require("../config/db");

let counter = 0;

// Remove all data between tests so they never depend on each other.
const resetDb = async () => {
    await pool.query("TRUNCATE readings, users RESTART IDENTITY CASCADE");
};

// Register + log in a fresh user. Returns { token, user }.
const createUser = async (overrides = {}) => {
    counter += 1;

    const credentials = {
        name: `Test User ${counter}`,
        email: `user${counter}@example.com`,
        password: "Password123",
        ...overrides,
    };

    await request(app).post("/api/auth/register").send(credentials);

    const login = await request(app).post("/api/auth/login").send({
        email: credentials.email,
        password: credentials.password,
    });

    return { token: login.body.token, user: login.body.user, credentials };
};

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

// Add a reading through the real API.
const addReading = (token, reading) =>
    request(app).post("/api/readings").set(authHeader(token)).send(reading);

// Insert readings straight into the database (skips API validation).
// rows: [["2025-10-15", "morning", 110], ...]
const insertReadings = async (userId, rows) => {
    for (const [date, slot, value] of rows) {
        await pool.query(
            `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
             VALUES ($1, $2, $3, $4)`,
            [userId, date, slot, value]
        );
    }
};

// YYYY-MM-DD for "today + offsetDays" in local time (same rule the API uses).
const localDate = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
};

module.exports = {
    app,
    pool,
    resetDb,
    createUser,
    authHeader,
    addReading,
    insertReadings,
    localDate,
};
