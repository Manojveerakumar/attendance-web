const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendAbsenceEmail(student, attendanceDate) {
    try {
        if (!process.env.RESEND_API_KEY) {
            throw new Error("RESEND_API_KEY is missing");
        }

        if (!process.env.RESEND_FROM_EMAIL) {
            throw new Error("RESEND_FROM_EMAIL is missing");
        }

        if (!student.parent_email) {
            throw new Error("Parent email address is missing");
        }

        const { data, error } = await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL,
            to: student.parent_email,
            subject: `Absence Notification - ${student.student_name}`,
            text: `
Dear ${student.parent_name},

Your child, ${student.student_name},
of Class ${student.student_class} - Section ${student.section},
was marked ABSENT on ${attendanceDate}.

Please contact the school if you have any questions.

Regards,
ATTENDANCE WEB
            `
        });

        if (error) throw new Error(error.message);

        console.log("Absence email sent:", data.id);

        return { success: true, messageId: data.id };

    } catch (error) {
        console.error("Email sending failed:", error.message);
        return { success: false, error: error.message };
    }
}

module.exports = { sendAbsenceEmail };