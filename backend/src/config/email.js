require('dotenv').config();
const nodemailer = require('nodemailer');

let transporter;
const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpSecure = process.env.SMTP_SECURE
  ? process.env.SMTP_SECURE === 'true'
  : smtpPort === 465;
const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
const smtpPassword = process.env.SMTP_PASSWORD || process.env.EMAIL_PASSWORD;

transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  auth: {
    user: smtpUser,
    pass: smtpPassword,
  },
});

async function sendPasswordResetEmail(email, resetToken, userName) {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}?reset-password=${resetToken}`;

  const mailOptions = {
    from: smtpUser,
    to: email,
    subject: 'Password Reset Request - Personal Finance Hub',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hi ${userName},</p>
        <p>We received a request to reset the password for your account associated with <strong>${email}</strong>.</p>
        <p>Click the button below to reset your password. This link expires in 1 hour.</p>
        <p>
          <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p><strong>Or copy this link:</strong> <br/>${resetUrl}</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          If you didn't request a password reset, please ignore this email. Your password will remain unchanged.
        </p>
        <p style="color: #666; font-size: 12px;">
          &mdash; Personal Finance Hub Team
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

async function sendWelcomeEmail(email, userName) {
  const mailOptions = {
    from: smtpUser,
    to: email,
    subject: 'Welcome to Personal Finance Hub!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome ${userName}!</h2>
        <p>Thank you for registering with Personal Finance Hub.</p>
        <p>You can now log in and start managing your finances with our comprehensive tools:</p>
        <ul>
          <li>Expense tracking</li>
          <li>Budget planning</li>
          <li>EMI & SIP calculations</li>
          <li>Tax estimation</li>
          <li>Investment tracking</li>
        </ul>
        <p><a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Get Started</a></p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          &mdash; Personal Finance Hub Team
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Welcome email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    throw error;
  }
}

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
};
