
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcrypt");
const path = require("path");

const {
    run,
    get,
    initializeDatabase
} = require("./database/database");

// Import routes
const authRoutes = require("./routes/auth");
const studentRoutes = require("./routes/students");
const attendanceRoutes = require("./routes/attendance");
const reportRoutes = require("./routes/reports");

const app = express();

// Trust Render's reverse proxy
app.set("trust proxy", 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 1000
    }
}));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/reports", reportRoutes);

// Test API route
app.get("/api/test", (req, res) => {
    res.json({
        message: "Student Attendance API is working!"
    });
});

// Home page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "login.html"));
});

// Student registration page
app.get("/student.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "student.html"));
});

// Dashboard page
app.get("/dashboard.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

// Registered students page
app.get("/students.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "students.html"));
});

// Attendance page
app.get("/attendance.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "attendance.html"));
});

// Attendance reports page
app.get("/reports.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "reports.html"));
});

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Start server
async function startServer() {
    try {
        await initializeDatabase();

        const email = process.env.STAFF_EMAIL?.trim().toLowerCase();
        const password = process.env.STAFF_PASSWORD;

        if (!email || !password || !process.env.SESSION_SECRET) {
            throw new Error(
                "STAFF_EMAIL, STAFF_PASSWORD or SESSION_SECRET is missing"
            );
        }

        // Create initial staff account if it does not exist
        const existingStaff = await get(
            "SELECT id FROM staff WHERE email = ?",
            [email]
        );

        if (!existingStaff) {
            const hashedPassword = await bcrypt.hash(password, 12);

            await run(
                "INSERT INTO staff (email, password) VALUES (?, ?)",
                [email, hashedPassword]
            );

            console.log("Initial staff account created!");
        }

        // Start server on Render's assigned port
        const PORT = process.env.PORT || 3000;

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
}

startServer();
