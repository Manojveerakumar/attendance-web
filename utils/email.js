
const nodemailer = require("nodemailer");

// Gmail email configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

// Send absence notification to parent
async function sendAbsenceEmail(student, attendanceDate) {
    try {
        const mailOptions = {
            from: `"ATTENDANCE WEB" <${process.env.EMAIL_USER}>`,
            to: student.parent_email,
            subject: `Absence Notification - ${student.student_name}`,
            text: `
Dear ${student.parent_name},

This is to inform you that your child, ${student.student_name},
of Class ${student.student_class} - Section ${student.section},
was marked ABSENT on ${attendanceDate}.

Please contact the school if you have any questions.

Regards,
ATTENDANCE WEB
            `
        };

        const info = await transporter.sendMail(mailOptions);

        console.log("Absence email sent:", info.messageId);

        return {
            success: true,
            messageId: info.messageId
        };

    } catch (error) {
        console.error("Email sending failed:", error.message);

        return {
            success: false,
            error: error.message
        };
    }
}

module.exports = {
    sendAbsenceEmail
};
