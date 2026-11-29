// Business rules for glucose readings, shared by add and update.

const { isRealDate, isFutureDate } = require("./dates");

const MIN_GLUCOSE = 40;
const MAX_GLUCOSE = 600;

// Highest value of a PostgreSQL INTEGER id
const MAX_ID = 2147483647;

const VALID_SLOTS = [
    "morning",
    "after_breakfast",
    "after_lunch",
    "after_dinner"
];

const SLOT_LABELS = {
    morning: "Morning (fasting)",
    after_breakfast: "After breakfast",
    after_lunch: "After lunch",
    after_dinner: "After dinner"
};

const VALUE_RANGE_MESSAGE =
    `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`;

// "a Morning (fasting)" / "an After lunch"
const withArticle = (label) =>
    `${/^[aeiou]/i.test(label) ? "an" : "a"} ${label}`;

const duplicateSlotMessage = (slot) =>
    `You already have ${withArticle(SLOT_LABELS[slot])} reading for this date.`;

// Accepts 120 or "120". Rejects decimals, "1e2", "0x28", "abc" and so on.
const parseGlucoseValue = (raw) => {
    const isEmpty =
        raw === undefined ||
        raw === null ||
        (typeof raw === "string" && raw.trim() === "");

    if (isEmpty) {
        return { error: "Please enter a glucose value." };
    }

    let value = NaN;

    if (typeof raw === "number") {
        value = raw;
    } else if (typeof raw === "string" && /^\d+$/.test(raw.trim())) {
        value = Number(raw.trim());
    }

    if (!Number.isInteger(value) || value < MIN_GLUCOSE || value > MAX_GLUCOSE) {
        return { error: VALUE_RANGE_MESSAGE };
    }

    return { value };
};

// Validates the body of an add / update request.
// Returns { error: "message" } or { values: { reading_date, time_slot, glucose_value } }.
const validateReadingInput = (body) => {
    const { reading_date, time_slot, glucose_value } = body || {};

    const parsedValue = parseGlucoseValue(glucose_value);

    if (parsedValue.error) {
        return { error: parsedValue.error };
    }

    if (!isRealDate(reading_date)) {
        return { error: "Please select a valid date." };
    }

    if (isFutureDate(reading_date)) {
        return { error: "Date cannot be in the future." };
    }

    if (!VALID_SLOTS.includes(time_slot)) {
        return { error: "Please select a valid time slot." };
    }

    return {
        values: {
            reading_date,
            time_slot,
            glucose_value: parsedValue.value
        }
    };
};

// A reading id from the URL must be a whole number that fits the database column.
const isValidReadingId = (id) => /^\d+$/.test(id) && Number(id) <= MAX_ID;

module.exports = {
    VALID_SLOTS,
    duplicateSlotMessage,
    validateReadingInput,
    isValidReadingId
};
