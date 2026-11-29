// Seed script: creates a demo user with realistic sample readings.
//
// Usage (from the backend folder):   npm run seed
//
// The script is safe to run more than once: it removes the previous demo
// user (their readings are deleted automatically) and creates a fresh one.
// Readings are generated relative to today, so the Daily, Month-to-Date and
// Previous Month reports always have data to show.

const bcrypt = require("bcrypt");
const pool = require("../config/db");

const DEMO_USER = {
    name: "Demo User",
    email: "demo@sweety.app",
    password: "Demo@1234",
};

const SLOTS = ["morning", "after_breakfast", "after_lunch", "after_dinner"];

// Typical mg/dL range for each slot [min, max]
const SLOT_RANGES = {
    morning: [88, 128],
    after_breakfast: [125, 185],
    after_lunch: [120, 175],
    after_dinner: [115, 170],
};

// Small deterministic random generator: the same seed data every run.
const createRandom = (seed) => {
    let state = seed;

    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
    };
};

// YYYY-MM-DD in local time (matches how the API checks dates)
const formatDate = (date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");

const buildReadings = () => {
    const random = createRandom(2026);
    const readings = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // From the 1st of the previous month up to today
    const day = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    while (day <= today) {
        // Most days are complete, some are partial, a few are missed entirely
        const roll = random();
        let slotsForDay;

        if (roll < 0.1) {
            slotsForDay = [];
        } else if (roll < 0.35) {
            slotsForDay = SLOTS.filter(() => random() > 0.4);
        } else {
            slotsForDay = SLOTS;
        }

        for (const slot of slotsForDay) {
            const [min, max] = SLOT_RANGES[slot];
            let value = Math.round(min + random() * (max - min));

            // Occasional higher reading to make the charts more interesting
            if (random() < 0.06) {
                value += Math.round(30 + random() * 50);
            }

            readings.push([formatDate(day), slot, value]);
        }

        day.setDate(day.getDate() + 1);
    }

    return readings;
};

const seed = async () => {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Refusing to seed demo data when NODE_ENV is production.");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Remove the previous demo user (readings are removed by ON DELETE CASCADE)
        await client.query("DELETE FROM users WHERE email = $1", [DEMO_USER.email]);

        const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

        const userResult = await client.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [DEMO_USER.name, DEMO_USER.email, passwordHash]
        );

        const userId = userResult.rows[0].id;
        const readings = buildReadings();

        for (const [date, slot, value] of readings) {
            await client.query(
                `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
                 VALUES ($1, $2, $3, $4)`,
                [userId, date, slot, value]
            );
        }

        await client.query("COMMIT");

        console.log("Demo data created successfully.");
        console.log(`  Readings added : ${readings.length}`);
        console.log(`  Date range     : ${readings[0][0]} to ${readings[readings.length - 1][0]}`);
        console.log("");
        console.log("Log in with:");
        console.log(`  Email    : ${DEMO_USER.email}`);
        console.log(`  Password : ${DEMO_USER.password}`);
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

seed()
    .catch((error) => {
        console.error("Seeding failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
