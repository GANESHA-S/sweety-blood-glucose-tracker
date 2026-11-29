const request = require("supertest");
const { app, pool, resetDb, createUser, authHeader } = require("./helpers");

beforeEach(resetDb);
afterAll(() => pool.end());

describe("POST /api/auth/register", () => {
    const valid = {
        name: "Asha",
        email: "asha@example.com",
        password: "Password123",
    };

    test("registers a new user without exposing the password", async () => {
        const res = await request(app).post("/api/auth/register").send(valid);

        expect(res.status).toBe(201);
        expect(res.body.user).toMatchObject({ name: "Asha", email: "asha@example.com" });
        expect(res.body.user.password).toBeUndefined();
        expect(res.body.user.password_hash).toBeUndefined();
    });

    test("stores the password as a bcrypt hash, never plain text", async () => {
        await request(app).post("/api/auth/register").send(valid);

        const { rows } = await pool.query("SELECT password_hash FROM users");

        expect(rows[0].password_hash).not.toBe(valid.password);
        expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    });

    test("rejects missing fields", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ email: "x@example.com" });

        expect(res.status).toBe(400);
    });

    test("rejects a request with no body at all", async () => {
        const res = await request(app).post("/api/auth/register");

        expect(res.status).toBe(400);
    });

    test.each([
        ["not an email", "notanemail"],
        ["missing the domain", "asha@"],
        ["containing spaces", "as ha@example.com"],
    ])("rejects an email that is %s", async (_label, email) => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ ...valid, email });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Please enter a valid email address.");
    });

    test("rejects a password shorter than 8 characters", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ ...valid, password: "short" });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Password must be at least 8 characters long.");
    });

    test("rejects a password longer than bcrypt can use (72 bytes)", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ ...valid, password: "a".repeat(73) });

        expect(res.status).toBe(400);
    });

    test("answers 400, not 500, when fields are not text", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ name: "Asha", email: 123, password: ["x"] });

        expect(res.status).toBe(400);
    });

    test("rejects a duplicate email, ignoring letter case", async () => {
        await request(app).post("/api/auth/register").send(valid);

        const res = await request(app)
            .post("/api/auth/register")
            .send({ ...valid, email: "ASHA@Example.com" });

        expect(res.status).toBe(409);
        expect(res.body.message).toBe("Email already registered.");
    });
});

describe("POST /api/auth/login", () => {
    test("returns a token for correct credentials", async () => {
        const { credentials } = await createUser();

        const res = await request(app).post("/api/auth/login").send({
            email: credentials.email,
            password: credentials.password,
        });

        expect(res.status).toBe(200);
        expect(typeof res.body.token).toBe("string");
        expect(res.body.user.email).toBe(credentials.email);
    });

    test("gives the same error for a wrong password and an unknown email", async () => {
        const { credentials } = await createUser();

        const wrongPassword = await request(app)
            .post("/api/auth/login")
            .send({ email: credentials.email, password: "wrong" });

        const unknownEmail = await request(app)
            .post("/api/auth/login")
            .send({ email: "nobody@example.com", password: "whatever" });

        expect(wrongPassword.status).toBe(401);
        expect(unknownEmail.status).toBe(401);
        expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    test("answers 400, not 500, when fields are missing or not text", async () => {
        const noBody = await request(app).post("/api/auth/login");
        const numbers = await request(app)
            .post("/api/auth/login")
            .send({ email: 123, password: 456 });

        expect(noBody.status).toBe(400);
        expect(numbers.status).toBe(400);
    });
});

describe("protected routes", () => {
    test("reject requests without a token", async () => {
        const res = await request(app).get("/api/readings");

        expect(res.status).toBe(401);
    });

    test("reject an invalid token", async () => {
        const res = await request(app)
            .get("/api/readings")
            .set(authHeader("not-a-real-token"));

        // 401 is what tells the frontend to send the user back to login
        expect(res.status).toBe(401);
    });
});
