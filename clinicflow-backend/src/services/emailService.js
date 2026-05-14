const SibApiV3Sdk = require("sib-api-v3-sdk");

const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL;
const SENDER_NAME = "ClinicFlow";

/** Shared helper — sets up the Brevo API client and returns the instance. */
const getBrevoClient = () => {
  const defaultClient = SibApiV3Sdk.ApiClient.instance;
  defaultClient.authentications["api-key"].apiKey = process.env.BREVO_API_KEY;
  return new SibApiV3Sdk.TransactionalEmailsApi();
};

/**
 * Send OTP verification email (used during account signup).
 * @param {string} email  Recipient address
 * @param {string} otp    6-digit code
 */
const sendOTP = async (email, otp) => {
  try {
    const apiInstance = getBrevoClient();
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
    sendSmtpEmail.to = [{ email }];
    sendSmtpEmail.subject = "Your ClinicFlow Verification Code";

    sendSmtpEmail.htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f4f6f8;">
          <table role="presentation" style="width:100%;border-collapse:collapse;background-color:#f4f6f8;" cellpadding="0" cellspacing="0">
            <tr><td align="center" style="padding:40px 0;">
              <table role="presentation" style="max-width:480px;width:100%;background-color:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08);" cellpadding="0" cellspacing="0">
                <tr><td style="padding:40px 32px 0;">
                  <div style="text-align:center;margin-bottom:24px;">
                    <div style="display:inline-block;width:56px;height:56px;background-color:#0f766e;border-radius:14px;line-height:56px;color:#ffffff;font-size:28px;font-weight:700;">CF</div>
                  </div>
                  <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#1a202c;text-align:center;">Verify Your Email</h1>
                  <p style="margin:0 0 24px;font-size:15px;color:#4a5568;text-align:center;line-height:1.6;">
                    Thank you for signing up with ClinicFlow. Use the code below to complete your registration.
                  </p>
                </td></tr>
                <tr><td style="padding:0 32px;">
                  <div style="background-color:#f0fdfa;border:2px dashed #0f766e;border-radius:10px;padding:24px;text-align:center;margin-bottom:24px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#0f766e;text-transform:uppercase;letter-spacing:1px;">Verification Code</p>
                    <div style="font-size:36px;font-weight:800;color:#1a202c;letter-spacing:8px;font-family:'Courier New',monospace;">${otp}</div>
                  </div>
                </td></tr>
                <tr><td style="padding:0 32px;">
                  <div style="background-color:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:16px;margin-bottom:24px;">
                    <p style="margin:0;font-size:13px;color:#92400e;line-height:1.5;">
                      <strong>Important:</strong> This code expires in <strong>5 minutes</strong>. If you did not request this, please ignore this email.
                    </p>
                  </div>
                </td></tr>
                <tr><td style="padding:0 32px 40px;text-align:center;">
                  <p style="margin:0;font-size:13px;color:#718096;">ClinicFlow Healthcare Platform</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
      </html>
    `;

    sendSmtpEmail.textContent = `Your ClinicFlow verification code is: ${otp}. Expires in 5 minutes.`;
    return await apiInstance.sendTransacEmail(sendSmtpEmail);
  } catch (error) {
    console.error("Brevo OTP Email Error:", error.message);
    throw new Error("Failed to send OTP email. Please try again.");
  }
};

/**
 * Send password-reset OTP email.
 * Replaces the old sendResetLink — no link, just a 6-digit code.
 * @param {string} email  Recipient address
 * @param {string} otp    6-digit reset code
 */
const sendPasswordResetOTP = async (email, otp) => {
  try {
    const apiInstance = getBrevoClient();
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
    sendSmtpEmail.to = [{ email }];
    sendSmtpEmail.subject = "Reset Your ClinicFlow Password";

    sendSmtpEmail.htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f4f6f8;">
          <table role="presentation" style="width:100%;border-collapse:collapse;background-color:#f4f6f8;" cellpadding="0" cellspacing="0">
            <tr><td align="center" style="padding:40px 0;">
              <table role="presentation" style="max-width:480px;width:100%;background-color:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08);" cellpadding="0" cellspacing="0">
                <tr><td style="padding:40px 32px 0;">
                  <div style="text-align:center;margin-bottom:24px;">
                    <div style="display:inline-block;width:56px;height:56px;background-color:#0f766e;border-radius:14px;line-height:56px;color:#ffffff;font-size:28px;font-weight:700;">CF</div>
                  </div>
                  <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#1a202c;text-align:center;">Password Reset Code</h1>
                  <p style="margin:0 0 24px;font-size:15px;color:#4a5568;text-align:center;line-height:1.6;">
                    We received a request to reset your ClinicFlow password. Enter the code below in the app to continue.
                  </p>
                </td></tr>
                <tr><td style="padding:0 32px;">
                  <div style="background-color:#fef2f2;border:2px dashed #ef4444;border-radius:10px;padding:24px;text-align:center;margin-bottom:24px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#dc2626;text-transform:uppercase;letter-spacing:1px;">Reset Code</p>
                    <div style="font-size:36px;font-weight:800;color:#1a202c;letter-spacing:8px;font-family:'Courier New',monospace;">${otp}</div>
                  </div>
                </td></tr>
                <tr><td style="padding:0 32px;">
                  <div style="background-color:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:16px;margin-bottom:24px;">
                    <p style="margin:0;font-size:13px;color:#92400e;line-height:1.5;">
                      <strong>Important:</strong> This code expires in <strong>5 minutes</strong>. If you did not request a password reset, you can safely ignore this email — your account remains secure.
                    </p>
                  </div>
                </td></tr>
                <tr><td style="padding:0 32px 40px;text-align:center;">
                  <p style="margin:0;font-size:13px;color:#718096;">ClinicFlow Healthcare Platform</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
      </html>
    `;

    sendSmtpEmail.textContent = `Your ClinicFlow password reset code is: ${otp}. Expires in 5 minutes. If you did not request this, ignore this email.`;
    return await apiInstance.sendTransacEmail(sendSmtpEmail);
  } catch (error) {
    console.error("Brevo Password Reset OTP Error:", error.message);
    throw new Error("Failed to send password reset email. Please try again.");
  }
};

module.exports = {
  sendOTP,
  sendPasswordResetOTP,
  // sendResetLink kept as a no-op alias so any stale imports don't crash at startup
  sendResetLink: sendPasswordResetOTP,
};
