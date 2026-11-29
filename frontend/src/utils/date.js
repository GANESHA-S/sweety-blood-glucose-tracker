// Today's date as YYYY-MM-DD in the user's local time.
// (toISOString() would use UTC and can give the wrong day.)
export function getToday() {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}
