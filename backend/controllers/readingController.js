const pool = require("../config/db");
const {
    duplicateSlotMessage,
    validateReadingInput,
    isValidReadingId
} = require("../utils/readingRules");

const MAX_READINGS_PER_DAY = 4;
const UNIQUE_VIOLATION = "23505";

const serverError = (res) =>
    res.status(500).json({ message: "Internal server error." });

const notFound = (res) =>
    res.status(404).json({ message: "Reading not found." });


// ADD READING
const addReading = async (req, res) => {
    const userId = req.user.userId;

    const { error, values } = validateReadingInput(req.body);

    if (error) {
        return res.status(400).json({ message: error });
    }

    const { reading_date, time_slot, glucose_value } = values;

    try {
        // Check existing readings for this date
        const existing = await pool.query(
            `SELECT time_slot
             FROM readings
             WHERE user_id = $1 AND reading_date = $2`,
            [userId, reading_date]
        );

        // Check maximum four readings
        if (existing.rows.length >= MAX_READINGS_PER_DAY) {
            return res.status(400).json({
                message: "You can add only 4 readings per day."
            });
        }

        // Check duplicate time slot
        if (existing.rows.some((reading) => reading.time_slot === time_slot)) {
            return res.status(409).json({
                message: duplicateSlotMessage(time_slot)
            });
        }

        // Insert reading
        const result = await pool.query(
            `INSERT INTO readings
             (user_id, reading_date, time_slot, glucose_value)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [userId, reading_date, time_slot, glucose_value]
        );

        return res.status(201).json({
            message: "Glucose reading added successfully.",
            reading: result.rows[0]
        });

    } catch (err) {
        // Two identical requests at the same moment can both pass the check
        // above; the database unique constraint stops the second one.
        if (err.code === UNIQUE_VIOLATION) {
            return res.status(409).json({
                message: duplicateSlotMessage(time_slot)
            });
        }

        console.error("Add reading error:", err.message);

        return serverError(res);
    }
};


// GET ALL READINGS
const getReadings = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    time_slot,
                    glucose_value,
                    created_at
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, id DESC`,
            [userId]
        );

        return res.status(200).json({
            count: result.rows.length,
            readings: result.rows
        });

    } catch (err) {
        console.error("Get readings error:", err.message);

        return serverError(res);
    }
};


// UPDATE READING
const updateReading = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.userId;

    if (!isValidReadingId(id)) {
        return notFound(res);
    }

    const { error, values } = validateReadingInput(req.body);

    if (error) {
        return res.status(400).json({ message: error });
    }

    const { reading_date, time_slot, glucose_value } = values;

    try {
        // Check whether reading belongs to logged-in user
        const existing = await pool.query(
            `SELECT id FROM readings
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (existing.rows.length === 0) {
            return notFound(res);
        }

        // Update reading
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 glucose_value = $3
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [reading_date, time_slot, glucose_value, id, userId]
        );

        return res.status(200).json({
            message: "Reading updated successfully.",
            reading: result.rows[0]
        });

    } catch (err) {
        if (err.code === UNIQUE_VIOLATION) {
            return res.status(409).json({
                message: duplicateSlotMessage(time_slot)
            });
        }

        console.error("Update reading error:", err.message);

        return serverError(res);
    }
};


// DELETE READING
const deleteReading = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.userId;

    if (!isValidReadingId(id)) {
        return notFound(res);
    }

    try {
        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return notFound(res);
        }

        return res.status(200).json({
            message: "Reading deleted successfully."
        });

    } catch (err) {
        console.error("Delete reading error:", err.message);

        return serverError(res);
    }
};

module.exports = {
    addReading,
    getReadings,
    updateReading,
    deleteReading
};
