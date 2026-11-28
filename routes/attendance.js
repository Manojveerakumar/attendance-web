
const express = require("express");
const { db, run, get } = require("../database/database");
const { sendAbsenceEmail } = require("../utils/email");

const router = express.Router();

// Get students by class and section
router.get("/students", (req, res) => {
    const { student_class, section } = req.query;

    if (!student_class || !section) {
        return res.status(400).json({
            message: "Class and section are required."
        });
    }

    db.all(
        `SELECT student_id, student_name, student_class,
                section, roll_number
         FROM students
         WHERE student_class = ? AND section = ?
         ORDER BY roll_number ASC`,
        [student_class, section],
        (error, students) => {
            if (error) {
                console.error(error);
                return res.status(500).json({
                    message: "Unable to retrieve students."
                });
            }

            res.json(students);
        }
    );
});

// Save attendance and send absence emails
router.post("/mark", async (req, res) => {
    try {
        const { attendance_date, records } = req.body;

        if (
            !attendance_date ||
            !Array.isArray(records) ||
            records.length === 0
        ) {
            return res.status(400).json({
                message: "Attendance date and student records are required."
            });
        }

        // Validate date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date)) {
            return res.status(400).json({
                message: "Invalid attendance date."
            });
        }

        // Validate attendance records
        const seen = new Set();

        for (const record of records) {
            if (
                !record.student_id ||
                !["Present", "Absent"].includes(record.status) ||
                seen.has(record.student_id)
            ) {
                return res.status(400).json({
                    message: "Invalid or duplicate attendance record."
                });
            }

            seen.add(record.student_id);
        }

        // Get student details and previous attendance
        const students = [];

        for (const record of records) {
            const student = await get(
                `SELECT student_id, student_name, student_class,
                        section, parent_name, parent_email
                 FROM students
                 WHERE student_id = ?`,
                [record.student_id]
            );

            if (!student) {
                return res.status(400).json({
                    message: `Student ${record.student_id} was not found.`
                });
            }

            const previous = await get(
                `SELECT status FROM attendance
                 WHERE student_id = ? AND attendance_date = ?`,
                [record.student_id, attendance_date]
            );

            students.push({
                ...student,
                newStatus: record.status,
                previousStatus: previous?.status || null
            });
        }

        // Save attendance records
        for (const student of students) {
            const result = await run(
                `INSERT INTO attendance
                (student_id, attendance_date, status)
                VALUES (?, ?, ?)
                ON CONFLICT(student_id, attendance_date)
                DO UPDATE SET status = excluded.status`,
                [
                    student.student_id,
                    attendance_date,
                    student.newStatus
                ]
            );

            if (!result.changes) {
                throw new Error("Attendance could not be saved.");
            }
        }

        // Send emails to parents of newly absent students
        const emailResults = [];

        for (const student of students) {
            if (
                student.newStatus === "Absent" &&
                student.previousStatus !== "Absent"
            ) {
                if (!student.parent_email) {
                    emailResults.push({
                        student: student.student_name,
                        sent: false,
                        message: "Parent email address is missing."
                    });
                    continue;
                }

                const emailResult = await sendAbsenceEmail(
                    student,
                    attendance_date
                );

                emailResults.push({
                    student: student.student_name,
                    sent: emailResult.success,
                    message: emailResult.success
                        ? "Email sent successfully."
                        : "Attendance saved, but email could not be sent."
                });
            }
        }

        res.json({
            message: "Attendance saved successfully!",
            emailResults
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Unable to save attendance."
        });
    }
});

module.exports = router;
