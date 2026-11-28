
const express = require("express");
const { db } = require("../database/database");

const router = express.Router();

// Get attendance report for a selected date
router.get("/", (req, res) => {
    const { date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({
            message: "A valid attendance date is required."
        });
    }

    const sql = `
        SELECT
            students.student_id,
            students.student_name,
            students.student_class,
            students.section,
            students.roll_number,
            attendance.status
        FROM students
        LEFT JOIN attendance
            ON students.student_id = attendance.student_id
            AND attendance.attendance_date = ?
        ORDER BY
            students.student_class,
            students.section,
            students.roll_number
    `;

    db.all(sql, [date], (error, rows) => {
        if (error) {
            console.error(error);
            return res.status(500).json({
                message: "Unable to retrieve attendance report."
            });
        }

        const present = rows.filter(
            student => student.status === "Present"
        ).length;

        const absent = rows.filter(
            student => student.status === "Absent"
        ).length;

        res.json({
            date,
            totalStudents: rows.length,
            present,
            absent,
            notMarked: rows.filter(
                student => student.status === null
            ).length,
            students: rows
        });
    });
});

module.exports = router;
