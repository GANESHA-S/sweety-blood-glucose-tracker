const request = require("supertest");
const {
    app,
    pool,
    resetDb,
    createUser,
    authHeader,
    addReading,
    localDate,
} = require("./helpers");

const DAY = "2025-10-15"; // always in the past

beforeEach(resetDb);
afterAll(() => pool.end());

describe("POST /api/readings - validation", () => {
    test("requires a glucose value", async () => {
        const { token } = await createUser();

        const res = await addReading(token, { reading_date: DAY, time_slot: "morning" });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Please enter a glucose value.");
    });

    test.each([
        ["below the minimum", 39],
        ["above the maximum", 601],
        ["not a whole number", 100.5],
        ["not a number", "abc"],
    ])("rejects a value that is %s", async (_label, value) => {
        const { token } = await createUser();

        const res = await addReading(token, {
            reading_date: DAY,
            time_slot: "morning",
            glucose_value: value,
        });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Value must be between 40 and 600 mg/dl.");
    });

    test.each([40, 600])("accepts the boundary value %i", async (value) => {
        const { token } = await createUser();

        const res = await addReading(token, {
            reading_date: DAY,
            time_slot: "morning",
            glucose_value: value,
        });

        expect(res.status).toBe(201);
        expect(res.body.reading.glucose_value).toBe(value);
    });

    test("rejects a date in the future", async () => {
        const { token } = await createUser();

        const res = await addReading(token, {
            reading_date: localDate(1),
            time_slot: "morning",
            glucose_value: 100,
        });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Date cannot be in the future.");
    });

    test("accepts today's date", async () => {
        const { token } = await createUser();

        const res = await addReading(token, {
            reading_date: localDate(0),
            time_slot: "morning",
            glucose_value: 100,
        });

        expect(res.status).toBe(201);
    });

    test("rejects an unknown time slot", async () => {
        const { token } = await createUser();

        const res = await addReading(token, {
            reading_date: DAY,
            time_slot: "brunch",
            glucose_value: 100,
        });

        expect(res.status).toBe(400);
    });
});

describe("POST /api/readings - one per slot, max four per day", () => {
    test("rejects a second reading for the same slot and date", async () => {
        const { token } = await createUser();
        const reading = { reading_date: DAY, time_slot: "after_lunch", glucose_value: 120 };

        await addReading(token, reading);
        const res = await addReading(token, { ...reading, glucose_value: 130 });

        expect(res.status).toBe(409);
        expect(res.body.message).toBe("You already have an After lunch reading for this date.");
    });

    test("allows the same slot on a different day", async () => {
        const { token } = await createUser();

        await addReading(token, { reading_date: "2025-10-14", time_slot: "morning", glucose_value: 100 });
        const res = await addReading(token, { reading_date: DAY, time_slot: "morning", glucose_value: 100 });

        expect(res.status).toBe(201);
    });

    test("rejects a fifth reading on the same day", async () => {
        const { token } = await createUser();
        const slots = ["morning", "after_breakfast", "after_lunch", "after_dinner"];

        for (const slot of slots) {
            const ok = await addReading(token, { reading_date: DAY, time_slot: slot, glucose_value: 110 });
            expect(ok.status).toBe(201);
        }

        const res = await addReading(token, { reading_date: DAY, time_slot: "morning", glucose_value: 110 });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("You can add only 4 readings per day.");
    });
});

describe("GET /api/readings", () => {
    test("returns only the logged-in user's readings, newest first", async () => {
        const alice = await createUser();
        const bob = await createUser();

        await addReading(alice.token, { reading_date: "2025-10-10", time_slot: "morning", glucose_value: 100 });
        await addReading(alice.token, { reading_date: "2025-10-12", time_slot: "morning", glucose_value: 110 });
        await addReading(bob.token, { reading_date: "2025-10-11", time_slot: "morning", glucose_value: 200 });

        const res = await request(app).get("/api/readings").set(authHeader(alice.token));

        expect(res.status).toBe(200);
        expect(res.body.count).toBe(2);
        expect(res.body.readings.map((r) => r.reading_date)).toEqual(["2025-10-12", "2025-10-10"]);
    });
});

describe("PUT /api/readings/:id", () => {
    const create = async (token, slot = "morning", value = 100) => {
        const res = await addReading(token, { reading_date: DAY, time_slot: slot, glucose_value: value });
        return res.body.reading;
    };

    test("updates the user's own reading", async () => {
        const { token } = await createUser();
        const reading = await create(token);

        const res = await request(app)
            .put(`/api/readings/${reading.id}`)
            .set(authHeader(token))
            .send({ reading_date: DAY, time_slot: "morning", glucose_value: 150 });

        expect(res.status).toBe(200);
        expect(res.body.reading.glucose_value).toBe(150);
    });

    test("applies the same validation as adding", async () => {
        const { token } = await createUser();
        const reading = await create(token);

        const res = await request(app)
            .put(`/api/readings/${reading.id}`)
            .set(authHeader(token))
            .send({ reading_date: DAY, time_slot: "morning", glucose_value: 700 });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Value must be between 40 and 600 mg/dl.");
    });

    test("cannot move a reading into a slot that is already taken", async () => {
        const { token } = await createUser();
        await create(token, "morning");
        const lunch = await create(token, "after_lunch");

        const res = await request(app)
            .put(`/api/readings/${lunch.id}`)
            .set(authHeader(token))
            .send({ reading_date: DAY, time_slot: "morning", glucose_value: 120 });

        expect(res.status).toBe(409);
    });

    test("cannot update another user's reading", async () => {
        const owner = await createUser();
        const other = await createUser();
        const reading = await create(owner.token);

        const res = await request(app)
            .put(`/api/readings/${reading.id}`)
            .set(authHeader(other.token))
            .send({ reading_date: DAY, time_slot: "morning", glucose_value: 123 });

        expect(res.status).toBe(404);

        const { rows } = await pool.query("SELECT glucose_value FROM readings WHERE id = $1", [reading.id]);
        expect(rows[0].glucose_value).toBe(100);
    });
});

describe("DELETE /api/readings/:id", () => {
    test("deletes the user's own reading", async () => {
        const { token } = await createUser();
        const created = await addReading(token, { reading_date: DAY, time_slot: "morning", glucose_value: 100 });

        const res = await request(app)
            .delete(`/api/readings/${created.body.reading.id}`)
            .set(authHeader(token));

        expect(res.status).toBe(200);

        const again = await request(app)
            .delete(`/api/readings/${created.body.reading.id}`)
            .set(authHeader(token));

        expect(again.status).toBe(404);
    });

    test("cannot delete another user's reading", async () => {
        const owner = await createUser();
        const other = await createUser();
        const created = await addReading(owner.token, { reading_date: DAY, time_slot: "morning", glucose_value: 100 });

        const res = await request(app)
            .delete(`/api/readings/${created.body.reading.id}`)
            .set(authHeader(other.token));

        expect(res.status).toBe(404);

        const { rows } = await pool.query("SELECT id FROM readings WHERE id = $1", [created.body.reading.id]);
        expect(rows).toHaveLength(1);
    });
});
