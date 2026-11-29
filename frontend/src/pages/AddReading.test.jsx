import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";

import AddReading from "./AddReading";
import { addReading } from "../services/readingService";
import { getToday } from "../utils/date";

// The form is tested on its own: the API call is replaced by a mock.
vi.mock("../services/readingService", () => ({
    addReading: vi.fn(),
}));

// What a failed request looks like when it comes from the API client (axios)
const serverError = (message) => ({ response: { data: { message } } });

const renderForm = () =>
    render(
        <MemoryRouter>
            <AddReading />
        </MemoryRouter>
    );

const valueInput = () => screen.getByLabelText(/glucose value/i);
const saveButton = () => screen.getByRole("button", { name: /save reading/i });

beforeEach(() => {
    vi.resetAllMocks();
});

describe("Add reading form", () => {
    test("offers the four time slots, starting with Morning (fasting)", () => {
        renderForm();

        const options = screen
            .getAllByRole("option")
            .map((option) => option.textContent);

        expect(options).toEqual([
            "Morning (fasting)",
            "After breakfast",
            "After lunch",
            "After dinner",
        ]);
    });

    test("starts on today's date and does not allow picking a later one", () => {
        renderForm();

        const dateInput = screen.getByLabelText(/reading date/i);

        expect(dateInput).toHaveValue(getToday());
        expect(dateInput).toHaveAttribute("max", getToday());
    });

    test("sends the reading and shows a success message", async () => {
        const user = userEvent.setup();
        addReading.mockResolvedValue({ message: "Glucose reading added successfully." });

        renderForm();

        await user.selectOptions(screen.getByLabelText(/time slot/i), "after_lunch");
        await user.type(valueInput(), "135");
        await user.click(saveButton());

        expect(addReading).toHaveBeenCalledWith({
            reading_date: getToday(),
            time_slot: "after_lunch",
            glucose_value: 135,
        });

        expect(await screen.findByRole("status")).toHaveTextContent(
            "Glucose reading added successfully."
        );

        // the form is cleared, ready for the next reading
        expect(valueInput()).toHaveValue(null);
    });

    test("an empty value is sent to the server, which asks for a value", async () => {
        const user = userEvent.setup();
        addReading.mockRejectedValue(serverError("Please enter a glucose value."));

        renderForm();

        await user.click(saveButton());

        // The browser's own pop-up must not block the submit (noValidate),
        // and an empty box must stay empty rather than become 0.
        expect(addReading).toHaveBeenCalledWith(
            expect.objectContaining({ glucose_value: "" })
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Please enter a glucose value."
        );
    });

    test.each([
        ["a value that is too high", "700", "Value must be between 40 and 600 mg/dl."],
        ["a duplicate slot", "120", "You already have an After lunch reading for this date."],
        ["a full day", "120", "You can add only 4 readings per day."],
    ])("shows the server's message for %s", async (_label, typed, message) => {
        const user = userEvent.setup();
        addReading.mockRejectedValue(serverError(message));

        renderForm();

        await user.type(valueInput(), typed);
        await user.click(saveButton());

        expect(await screen.findByRole("alert")).toHaveTextContent(message);
    });

    test("keeps what the user typed when saving fails", async () => {
        const user = userEvent.setup();
        addReading.mockRejectedValue(serverError("Date cannot be in the future."));

        renderForm();

        await user.type(valueInput(), "150");
        await user.click(saveButton());

        await screen.findByRole("alert");

        expect(valueInput()).toHaveValue(150);
    });

    test("disables the save button while the reading is being saved", async () => {
        const user = userEvent.setup();

        let finishSaving;
        addReading.mockReturnValue(
            new Promise((resolve) => {
                finishSaving = resolve;
            })
        );

        renderForm();

        await user.type(valueInput(), "110");
        await user.click(saveButton());

        expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();

        finishSaving({ message: "Saved." });

        await waitFor(() => expect(saveButton()).toBeEnabled());
    });
});
