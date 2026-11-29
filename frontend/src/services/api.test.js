import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import api from "./api";

// Replace the real network call: every request "fails" with the given status.
const respondWith = (status) => {
    api.defaults.adapter = (config) =>
        Promise.reject({ config, response: { status, data: {} } });
};


let assign;

beforeEach(() => {
    localStorage.clear();
    assign = vi.fn();

    // jsdom cannot navigate, so watch for the redirect instead
    vi.spyOn(window, "location", "get").mockImplementation(() => ({
        pathname: window.__path ?? "/dashboard",
        assign,
    }));
});

afterEach(() => {
    vi.restoreAllMocks();
    delete window.__path;
});

describe("API client", () => {
    test("sends the saved token with every request", async () => {
        localStorage.setItem("token", "abc123");

        let sentHeaders;
        api.defaults.adapter = (config) => {
            sentHeaders = config.headers;
            return Promise.resolve({ status: 200, data: {}, config, headers: {} });
        };

        await api.get("/readings");

        expect(sentHeaders.Authorization).toBe("Bearer abc123");
    });

    test("a 401 on a normal request clears the token and goes to login", async () => {
        localStorage.setItem("token", "expired-token");
        respondWith(401);

        await expect(api.get("/readings")).rejects.toBeDefined();

        expect(localStorage.getItem("token")).toBeNull();
        expect(assign).toHaveBeenCalledWith("/?expired=1");
    });

    test("a 401 on login (wrong password) is left for the login form to show", async () => {
        localStorage.setItem("token", "still-here");
        respondWith(401);

        await expect(api.post("/auth/login", {})).rejects.toBeDefined();

        expect(localStorage.getItem("token")).toBe("still-here");
        expect(assign).not.toHaveBeenCalled();
    });

    test("other errors do not log the user out", async () => {
        localStorage.setItem("token", "keep-me");
        respondWith(500);

        await expect(api.get("/readings")).rejects.toBeDefined();

        expect(localStorage.getItem("token")).toBe("keep-me");
        expect(assign).not.toHaveBeenCalled();
    });

    test("does not redirect again when already on the login page", async () => {
        window.__path = "/";
        respondWith(401);

        await expect(api.get("/readings")).rejects.toBeDefined();

        expect(assign).not.toHaveBeenCalled();
    });
});
