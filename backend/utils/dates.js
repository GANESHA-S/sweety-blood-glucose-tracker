// Date helpers shared by the reading and report controllers.
// Dates are plain calendar dates in the form YYYY-MM-DD (no time, no timezone).

// Format a Date object as YYYY-MM-DD using local time.
const formatLocalDate = (value) =>
    [
        value.getFullYear(),
        String(value.getMonth() + 1).padStart(2, "0"),
        String(value.getDate()).padStart(2, "0")
    ].join("-");

const getTodayString = () => formatLocalDate(new Date());

// True when the value is a string like "2025-10-15" that is a real calendar
// date (so "2025-02-30" is rejected).
const isRealDate = (date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.getFullYear() === Number(date.slice(0, 4)) &&
        parsed.getMonth() + 1 === Number(date.slice(5, 7)) &&
        parsed.getDate() === Number(date.slice(8, 10))
    );
};

// YYYY-MM-DD strings compare correctly as plain text.
const isFutureDate = (date) => date > getTodayString();

module.exports = {
    formatLocalDate,
    getTodayString,
    isRealDate,
    isFutureDate
};
