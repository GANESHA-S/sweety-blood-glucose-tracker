const request = require("supertest");
const {
    app,
    pool,
    resetDb,
    createUser,
    authHeader,
    insertReadings,
    localDate,
} = require("./helpers");

beforeEach(resetDb);
afterAll(() => pool.end());

const getReport = (token, type, date) =>
    request(app)
        .get(`/api/reports/${type}`)
        .query(date === undefined ? {} : { date })
        .set(authHeader(token));

// Sample data used by most tests (selected date: 15 Oct 2025)
//   Aug 2025 : 100, 100, 101                       (rounding check)
//   Sep 2025 : 100, 140 (10 Sep), 200 (30 Sep)
//   Oct 2025 : 90 (5 Oct), 110 + 130 (15 Oct), 300 (20 Oct - after selected date)
const seedSample = (userId) =>
    insertReadings(userId, [
        ["2025-08-20", "morning", 100],
        ["2025-08-20", "after_breakfast", 100],
        ["2025-08-20", "after_lunch", 101],
        ["2025-09-10", "morning", 100],
        ["2025-09-10", "after_lunch", 140],
        ["2025-09-30", "morning", 200],
        ["2025-10-05", "morning", 90],
        ["2025-10-15", "after_lunch", 130],
        ["2025-10-15", "morning", 110],
        ["2025-10-20", "morning", 300],
    ]);

describe("daily report", () => {
    test("shows highest, lowest, average, count and each reading with its slot", async () => {
        const { token, user } = await createUser();
        await seedSample(user.id);

        const res = await getReport(token, "daily", "2025-10-15");

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            date: "2025-10-15",
            highest: 130,
            lowest: 110,
            average: 120,
            total_readings: 2,
        });

        // listed in slot order, not insertion order
        expect(res.body.readings.map((r) => [r.time_slot, r.glucose_value])).toEqual([
            ["morning", 110],
            ["after_lunch", 130],
        ]);
    });

    test("returns an empty result when there are no readings", async () => {
        const { token } = await createUser();

        const res = await getReport(token, "daily", "2025-10-15");

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            highest: null,
            lowest: null,
            average: null,
            total_readings: 0,
            readings: [],
        });
    });
});

describe("month-to-date report", () => {
    test("covers the 1st of the month up to the selected date only", async () => {
        const { token, user } = await createUser();
        await seedSample(user.id);

        const res = await getReport(token, "month-to-date", "2025-10-15");

        expect(res.status).toBe(200);
        expect(res.body.start_date).toBe("2025-10-01");
        expect(res.body.end_date).toBe("2025-10-15");

        // 90, 110, 130 -> September (200) and 20 Oct (300) are excluded
        expect(res.body).toMatchObject({
            highest: 130,
            lowest: 90,
            average: 110,
            total_readings: 3,
        });
    });
});

describe("monthly (previous month) report", () => {
    test("covers the whole previous month", async () => {
        const { token, user } = await createUser();
        await seedSample(user.id);

        const res = await getReport(token, "monthly", "2025-10-15");

        expect(res.status).toBe(200);
        expect(res.body.start_date).toBe("2025-09-01");
        expect(res.body.end_date).toBe("2025-09-30");

        // 100, 140, 200 -> average 146.666... rounded to 1 decimal
        expect(res.body).toMatchObject({
            highest: 200,
            lowest: 100,
            average: 146.7,
            total_readings: 3,
        });
    });

    test("rounds the average to 1 decimal place", async () => {
        const { token, user } = await createUser();
        await seedSample(user.id);

        // previous month of September is August: 100, 100, 101 -> 100.333...
        const res = await getReport(token, "monthly", "2025-09-15");

        expect(res.body.average).toBe(100.3);
    });

    test("uses December of the previous year when the date is in January", async () => {
        const { token } = await createUser();

        const res = await getReport(token, "monthly", "2025-01-15");

        expect(res.body.start_date).toBe("2024-12-01");
        expect(res.body.end_date).toBe("2024-12-31");
    });

    test("handles the end of February correctly", async () => {
        const { token } = await createUser();

        const leap = await getReport(token, "monthly", "2024-03-10");
        const normal = await getReport(token, "monthly", "2025-03-10");

        expect(leap.body.end_date).toBe("2024-02-29");
        expect(normal.body.end_date).toBe("2025-02-28");
    });
});

describe("report privacy and input checks", () => {
    test("never includes another user's readings", async () => {
        const mine = await createUser();
        const theirs = await createUser();

        await insertReadings(theirs.user.id, [["2025-10-15", "morning", 500]]);

        const res = await getReport(mine.token, "daily", "2025-10-15");

        expect(res.body.total_readings).toBe(0);
        expect(res.body.readings).toEqual([]);
    });

    test.each(["daily", "month-to-date", "monthly"])(
        "%s rejects a missing, invalid or future date",
        async (type) => {
            const { token } = await createUser();

            expect((await getReport(token, type)).status).toBe(400);
            expect((await getReport(token, type, "not-a-date")).status).toBe(400);
            expect((await getReport(token, type, "2025-02-30")).status).toBe(400);
            expect((await getReport(token, type, localDate(1))).status).toBe(400);
        }
    );

    test("require a logged-in user", async () => {
        const res = await request(app).get("/api/reports/daily").query({ date: "2025-10-15" });

        expect(res.status).toBe(401);
    });
});
