
const express = require("express");
const bcrypt = require("bcrypt");
const { get } = require("../database/database");

const router = express.Router();

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        const staff = await get(
            "SELECT * FROM staff WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (!staff) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            staff.password
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        req.session.regenerate((err) => {
            if (err) {
                return res.status(500).json({
                    message: "Login failed"
                });
            }

            req.session.staff = {
                id: staff.id,
                email: staff.email
            };

            res.json({
                message: "Login successful",
                redirect: "/dashboard.html"
            });
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

router.get("/me", (req, res) => {
    if (!req.session.staff) {
        return res.status(401).json({
            message: "Not logged in"
        });
    }

    res.json({ staff: req.session.staff });
});

router.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
    });
});

module.exports = router;
