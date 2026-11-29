// The four time slots, in the order they happen during the day.
// `value` is what the API stores, `label` is what the user sees.
export const TIME_SLOTS = [
    { value: "morning", label: "Morning (fasting)", shortLabel: "Morning" },
    { value: "after_breakfast", label: "After breakfast", shortLabel: "Breakfast" },
    { value: "after_lunch", label: "After lunch", shortLabel: "Lunch" },
    { value: "after_dinner", label: "After dinner", shortLabel: "Dinner" },
];

// { morning: "Morning (fasting)", ... }
export const slotLabels = Object.fromEntries(
    TIME_SLOTS.map((slot) => [slot.value, slot.label])
);

// Shorter names for chart axes, where space is tight
export const slotShortLabels = Object.fromEntries(
    TIME_SLOTS.map((slot) => [slot.value, slot.shortLabel])
);
