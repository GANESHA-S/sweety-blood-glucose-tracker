require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const readingRoutes = require("./routes/readingRoutes");
const reportRoutes = require("./routes/reportRoutes");

// The Express app is created here (without listening) so that tests can
// import it directly. server.js is responsible for starting it.
const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);
app.use("/api/reports", reportRoutes);

// Test API
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Sweety API!"
    });
});

module.exports = app;
