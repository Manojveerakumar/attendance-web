
const express = require("express");
const { run, get, db } = require("../database/database");

const router = express.Router();

// Add a new student
router.post("/add", async (req, res) => {
    try {
        const {
            student_id,
            student_name,
            student_class,
            section,
            roll_number,
            parent_name,
            parent_email
        } = req.body;

        if (
            !student_id || !student_name || !student_class ||
            !section || !roll_number || !parent_name || !parent_email
        ) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        const existing = await get(
            "SELECT id FROM students WHERE student_id = ?",
            [student_id.trim()]
        );

        if (existing) {
            return res.status(409).json({
                message: "Student ID already exists."
            });
        }

        await run(
            `INSERT INTO students
            (student_id, student_name, student_class, section,
             roll_number, parent_name, parent_email)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                student_id.trim(),
                student_name.trim(),
                student_class.trim(),
                section.trim(),
                roll_number.trim(),
                parent_name.trim(),
                parent_email.trim().toLowerCase()
            ]
        );

        res.status(201).json({
            message: "Student added successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Unable to save student."
        });
    }
});

// Get all registered students
router.get("/all", (req, res) => {
    db.all(
        "SELECT * FROM students ORDER BY id DESC",
        [],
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

module.exports = router;
