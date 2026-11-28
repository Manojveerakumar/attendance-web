
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const db = new sqlite3.Database(
    path.join(__dirname, "attendance.db")
);

// Insert, update and create tables
function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

// Retrieve one record
function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

// Initialize database tables
async function initializeDatabase() {

    // Staff table
    await run(`
        CREATE TABLE IF NOT EXISTS staff (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    `);

    // Students table
    await run(`
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT UNIQUE NOT NULL,
            student_name TEXT NOT NULL,
            student_class TEXT NOT NULL,
            section TEXT NOT NULL,
            roll_number TEXT NOT NULL,
            parent_name TEXT NOT NULL,
            parent_email TEXT NOT NULL
        )
    `);

    // Attendance table
    await run(`
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            attendance_date TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('Present', 'Absent')),
            UNIQUE(student_id, attendance_date),
            FOREIGN KEY (student_id) REFERENCES students(student_id)
        )
    `);

    console.log("Database connected successfully!");
    console.log("Staff table ready!");
    console.log("Students table ready!");
    console.log("Attendance table ready!");
}

module.exports = {
    db,
    run,
    get,
    initializeDatabase
};
