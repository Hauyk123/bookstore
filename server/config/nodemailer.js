const nodemailer = require('nodemailer')
// const { google } = require('googleapis') // Comment dòng này
require('dotenv').config()

// const OAuth2 = google.auth.OAuth2 // Comment dòng này

// Comment toàn bộ khối OAuth2Client
/*
const OAuth2Client = new OAuth2(
    process.env.GOOGLE_GMAIL_CLIENT_ID,
    process.env.GOOGLE_GMAIL_CLIENT_SECRET,
    process.env.GOOGLE_GMAIL_REDIRECT_URI
)

OAuth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_GMAIL_REFRESH_TOKEN
})

const accessToken = new Promise((resolve, reject) => {
    OAuth2Client.getAccessToken((err, token) => {
        if (err) reject(err)
        resolve(token)
    })
})

const transporter = nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        type: 'OAuth2',
        user: 'project.php.nhncomputer@gmail.com',
        clientId: process.env.GOOGLE_GMAIL_CLIENT_ID,
        accessToken,
        clientSecret: process.env.GOOGLE_GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GOOGLE_GMAIL_REFRESH_TOKEN
    }
})
*/

// THAY THẾ BẰNG TRANSPORTER GIẢ LẬP NÀY:
const transporter = {
    sendMail: async (mailOptions) => {
        console.warn("------- NODEMAILER IS DISABLED (Google OAuth skipped) -------");
        console.warn("Mail not sent to:", mailOptions.to);
        console.warn("Subject:", mailOptions.subject);
        // Bạn có thể log thêm nội dung mail nếu muốn debug
        // console.warn("HTML body:", mailOptions.html);
        console.warn("----------------------------------------------------------");
        return { messageId: "fake-nodemailer-disabled-message-id" }; // Trả về một đối tượng giả lập
    }
};

module.exports = { transporter }