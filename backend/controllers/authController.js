
const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 255;
const MIN_PASSWORD_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password
const MAX_PASSWORD_BYTES = 72;

const UNIQUE_VIOLATION = "23505";

const isFilledText = (value) =>
    typeof value === "string" && value.trim() !== "";

// Returns an error message, or null when the registration data is fine.
const validateRegistration = ({ name, email, password }) => {
    if (!isFilledText(name) || !isFilledText(email) || !isFilledText(password)) {
        return "Name, email and password are required.";
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
        return `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
    }

    const normalizedEmail = email.trim();

    if (
        normalizedEmail.length > MAX_EMAIL_LENGTH ||
        !EMAIL_PATTERN.test(normalizedEmail)
    ) {
        return "Please enter a valid email address.";
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
    }

    if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
        return "Password is too long (maximum 72 characters).";
    }

    return null;
};

// REGISTER USER
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        const validationError = validateRegistration({ name, email, password });

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if user already exists
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Save user
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, created_at`,
            [name.trim(), normalizedEmail, passwordHash]
        );

        return res.status(201).json({
            message: "Registration successful.",
            user: result.rows[0]
        });

    } catch (error) {
        // Two sign-ups with the same email at the same moment
        if (error.code === UNIQUE_VIOLATION) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// LOGIN USER
const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!isFilledText(email) || !isFilledText(password)) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find user
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};

module.exports = { register, login };
