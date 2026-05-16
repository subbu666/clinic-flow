const SibApiV3Sdk = require("sib-api-v3-sdk");

const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL;
const SENDER_NAME = "ClinicFlow";

// ── Shared helpers ────────────────────────────────────────────────────────────

/** Sets up the Brevo API client and returns the mailer instance. */
const getBrevoClient = () => {
  const defaultClient = SibApiV3Sdk.ApiClient.instance;
  defaultClient.authentications["api-key"].apiKey = process.env.BREVO_API_KEY;
  return new SibApiV3Sdk.TransactionalEmailsApi();
};

/**
 * Renders 6 individual OTP digit boxes as table-cell HTML.
 * Mirrors the app's OTPInput component so the email matches the UI exactly.
 * Compatible with Gmail, Apple Mail, and Outlook 365 web.
 *
 * @param {string} otp          6-digit code string
 * @param {string} borderColor  CSS color for box border
 * @param {string} bgColor      CSS color for box background
 * @param {string} textColor    CSS color for the digit text
 */
const renderDigitBoxes = (otp, borderColor, bgColor, textColor) =>
  otp
    .split("")
    .map(
      (digit) =>
        `<td align="center" valign="middle" style="padding:0 5px;">` +
        `<table cellpadding="0" cellspacing="0" border="0" role="presentation">` +
        `<tr><td align="center" valign="middle" style="` +
        `width:54px;height:70px;line-height:70px;` +
        `border-radius:14px;` +
        `border:2.5px solid ${borderColor};` +
        `background-color:${bgColor};` +
        `font-size:32px;font-weight:900;color:${textColor};` +
        `font-family:'Courier New',Courier,monospace;` +
        `mso-line-height-rule:exactly;text-align:center;` +
        `">${digit}</td></tr>` +
        `</table></td>`,
    )
    .join("");

/**
 * Invisible spacer appended after preheader text so email clients don't
 * show body content in the message preview pane.
 */
const PREHEADER_SPACER = Array(80).fill("&zwnj;&hairsp;").join("&nbsp;");

// ── Signup OTP Email ──────────────────────────────────────────────────────────

/**
 * Sends a premium email-verification OTP.
 * Theme: neon cyan / brand blue — matches ClinicFlow's primary palette.
 *
 * @param {string} email  Recipient address
 * @param {string} otp    6-digit verification code
 */
const sendOTP = async (email, otp) => {
  try {
    const apiInstance = getBrevoClient();
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
    sendSmtpEmail.to = [{ email }];
    sendSmtpEmail.subject = `${otp} is your ClinicFlow verification code`;

    sendSmtpEmail.htmlContent = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Verify your ClinicFlow email</title>
  <style>
    body { margin:0;padding:0;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%; }
    table { border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0; }
    @media only screen and (max-width:620px) {
      .email-card { width:100%!important;border-radius:0!important; }
      .body-pad   { padding-left:24px!important;padding-right:24px!important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#dde6f0;">

  <!-- Hidden preheader -->
  <div style="display:none;max-height:0;overflow:hidden;font-size:0;color:transparent;">
    Your ClinicFlow verification code is ${otp} — expires in 5 minutes ${PREHEADER_SPACER}
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation"
         style="background-color:#dde6f0;min-width:100%;">
    <tr>
      <td align="center" style="padding:48px 20px 60px;">

        <table class="email-card" width="600" cellpadding="0" cellspacing="0" border="0"
               role="presentation"
               style="max-width:600px;width:100%;border-radius:24px;overflow:hidden;
                      box-shadow:0 24px 64px rgba(0,0,0,0.18),0 4px 16px rgba(0,0,0,0.1);">

          <!-- TOP GRADIENT BAR: cyan → blue → violet -->
          <tr>
            <td style="height:6px;font-size:0;line-height:0;
                       background-image:linear-gradient(90deg,#00F0FF 0%,#0066FF 55%,#7C3AED 100%);
                       background-color:#00C4D4;">&nbsp;</td>
          </tr>

          <!-- DARK HEADER -->
          <tr>
            <td align="center"
                style="background-color:#070c14;
                       background-image:radial-gradient(ellipse at 50% -10%,#0e2040 0%,#070c14 65%);
                       padding:48px 40px 44px;">

              <!-- CF Logo badge -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto 24px;">
                <tr>
                  <!-- Outer glow ring -->
                  <td align="center"
                      style="width:90px;height:90px;border-radius:26px;
                             background-image:linear-gradient(135deg,rgba(0,240,255,0.25),rgba(0,102,255,0.12));
                             background-color:rgba(0,180,204,0.15);
                             padding:4px;">
                    <!-- Inner logo square -->
                    <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%">
                      <tr>
                        <td align="center"
                            style="width:82px;height:82px;line-height:82px;
                                   border-radius:22px;
                                   background-image:linear-gradient(145deg,#00F0FF,#0066FF);
                                   background-color:#00B4CC;
                                   font-size:30px;font-weight:900;color:#050810;
                                   font-family:'Segoe UI',Arial,sans-serif;
                                   letter-spacing:-1.5px;
                                   mso-line-height-rule:exactly;text-align:center;">CF</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Brand name -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:30px;font-weight:900;color:#ffffff;
                          letter-spacing:-0.5px;margin-bottom:8px;text-align:center;">
                ClinicFlow
              </div>

              <!-- Neon tagline -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:11px;font-weight:700;color:#00F0FF;
                          letter-spacing:4px;text-transform:uppercase;text-align:center;">
                Premium Healthcare OS
              </div>

              <!-- Glowing separator line -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="margin-top:36px;">
                <tr>
                  <td style="height:1px;font-size:0;line-height:0;
                             background-image:linear-gradient(90deg,transparent 0%,#00F0FF 35%,#0066FF 65%,transparent 100%);
                             background-color:#00C4D4;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- WHITE BODY -->
          <tr>
            <td class="body-pad"
                style="background-color:#ffffff;padding:56px 52px 48px;">

              <!-- Mail icon circle -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto 32px;">
                <tr>
                  <td align="center"
                      style="width:84px;height:84px;line-height:84px;
                             border-radius:50%;
                             background-color:#f0faff;
                             border:2px solid #a5e8f5;
                             font-size:40px;text-align:center;
                             mso-line-height-rule:exactly;">
                    &#9993;
                  </td>
                </tr>
              </table>

              <!-- Heading -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:32px;font-weight:900;color:#07111f;
                          text-align:center;letter-spacing:-0.6px;
                          margin-bottom:16px;line-height:1.2;">
                Verify Your Email
              </div>

              <!-- Subtext -->
              <p style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                        font-size:16px;color:#5a6a85;line-height:1.85;
                        text-align:center;margin:0 0 44px;">
                Welcome to ClinicFlow! Enter the 6-digit code below in the app
                to activate your account.
              </p>

              <!-- OTP LABEL -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:11px;font-weight:800;color:#0099aa;
                          letter-spacing:3.5px;text-transform:uppercase;
                          text-align:center;margin-bottom:20px;">
                Verification Code
              </div>

              <!-- DIGIT BOXES -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto;">
                <tr>
                  ${renderDigitBoxes(otp, "#00C4D4", "#edfbff", "#0c4a5e")}
                </tr>
              </table>

              <!-- Shine line under digit boxes -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:16px auto 0;width:380px;">
                <tr>
                  <td style="height:3px;border-radius:3px;font-size:0;line-height:0;
                             background-image:linear-gradient(90deg,transparent,#00F0FF 35%,#0066FF 65%,transparent);
                             background-color:#00C4D4;">&nbsp;</td>
                </tr>
              </table>

              <!-- Expiry pill badge -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:30px auto 40px;">
                <tr>
                  <td align="center"
                      style="background-color:#fffbeb;
                             border:1px solid #fcd34d;
                             border-radius:100px;padding:10px 24px;
                             font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                             font-size:13px;font-weight:700;color:#78350f;">
                    &#9719;&nbsp;&nbsp;Expires in 5 minutes &nbsp;&#183;&nbsp; One-time use only
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="margin-bottom:28px;">
                <tr>
                  <td style="height:1px;background-color:#edf2f7;font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>

              <!-- Security note (cyan left border) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="background-color:#f4fbff;
                            border-radius:14px;
                            border-left:4px solid #00C4D4;
                            overflow:hidden;">
                <tr>
                  <td style="padding:18px 22px;
                             font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                             font-size:13px;color:#475569;line-height:1.75;">
                    <strong style="color:#07111f;font-size:14px;">&#128274; Security notice</strong><br>
                    ClinicFlow will <strong>never</strong> ask for this code over the phone or by email reply.
                    If you did not create an account, you can safely ignore this message — no action is needed.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:#f2f6fb;padding:30px 52px 36px;
                       border-top:1px solid #e2eaf4;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%">
                <tr>
                  <td align="center">
                    <table cellpadding="0" cellspacing="0" border="0" role="presentation"
                           align="center" style="margin:0 auto 14px;">
                      <tr>
                        <td align="center"
                            style="width:36px;height:36px;line-height:36px;
                                   border-radius:10px;
                                   background-image:linear-gradient(135deg,#00F0FF,#0066FF);
                                   background-color:#00B4CC;
                                   font-size:13px;font-weight:900;color:#050810;
                                   font-family:'Segoe UI',Arial,sans-serif;
                                   mso-line-height-rule:exactly;text-align:center;">CF</td>
                        <td style="padding-left:10px;vertical-align:middle;
                                   font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                                   font-size:17px;font-weight:900;color:#1e2a3b;">
                          ClinicFlow
                        </td>
                      </tr>
                    </table>
                    <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                                font-size:12px;color:#94a3b8;line-height:1.9;">
                      Premium Healthcare Platform &nbsp;&bull;&nbsp; All rights reserved<br>
                      This is an automated email — please do not reply directly.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- BOTTOM GRADIENT BAR: reversed direction -->
          <tr>
            <td style="height:6px;font-size:0;line-height:0;
                       background-image:linear-gradient(90deg,#7C3AED 0%,#0066FF 45%,#00F0FF 100%);
                       background-color:#0066FF;">&nbsp;</td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    sendSmtpEmail.textContent =
      `Verification code: ${otp}\n\n` +
      `Enter this in ClinicFlow to verify your email. Expires in 5 minutes.\n\n` +
      `If you didn't sign up for ClinicFlow, ignore this email.\n\n` +
      `— ClinicFlow Healthcare Platform`;

    return await apiInstance.sendTransacEmail(sendSmtpEmail);
  } catch (error) {
    console.error("Brevo OTP Email Error:", error.message);
    throw new Error("Failed to send verification email. Please try again.");
  }
};

// ── Password Reset OTP Email ──────────────────────────────────────────────────

/**
 * Sends a premium password-reset OTP email.
 * Theme: rose-red / orange — signals urgency and security action.
 * Same structural layout as sendOTP, distinct red palette.
 *
 * @param {string} email  Recipient address
 * @param {string} otp    6-digit reset code
 */
const sendPasswordResetOTP = async (email, otp) => {
  try {
    const apiInstance = getBrevoClient();
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
    sendSmtpEmail.to = [{ email }];
    sendSmtpEmail.subject = `${otp} — Your ClinicFlow password reset code`;

    sendSmtpEmail.htmlContent = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Reset your ClinicFlow password</title>
  <style>
    body { margin:0;padding:0;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%; }
    table { border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0; }
    @media only screen and (max-width:620px) {
      .email-card { width:100%!important;border-radius:0!important; }
      .body-pad   { padding-left:24px!important;padding-right:24px!important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f0dede;">

  <!-- Hidden preheader -->
  <div style="display:none;max-height:0;overflow:hidden;font-size:0;color:transparent;">
    Password reset code: ${otp} — valid for 5 minutes. Didn't request this? Ignore this email. ${PREHEADER_SPACER}
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation"
         style="background-color:#f0dede;min-width:100%;">
    <tr>
      <td align="center" style="padding:48px 20px 60px;">

        <table class="email-card" width="600" cellpadding="0" cellspacing="0" border="0"
               role="presentation"
               style="max-width:600px;width:100%;border-radius:24px;overflow:hidden;
                      box-shadow:0 24px 64px rgba(120,0,0,0.16),0 4px 16px rgba(0,0,0,0.1);">

          <!-- TOP GRADIENT BAR: red → orange → amber -->
          <tr>
            <td style="height:6px;font-size:0;line-height:0;
                       background-image:linear-gradient(90deg,#EF4444 0%,#F97316 45%,#FBBF24 70%,#EF4444 100%);
                       background-color:#EF4444;">&nbsp;</td>
          </tr>

          <!-- DARK HEADER -->
          <tr>
            <td align="center"
                style="background-color:#0f0608;
                       background-image:radial-gradient(ellipse at 50% -10%,#2a0a0e 0%,#0f0608 65%);
                       padding:48px 40px 44px;">

              <!-- CF Logo badge (kept in brand cyan — intentional contrast) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto 24px;">
                <tr>
                  <td align="center"
                      style="width:90px;height:90px;border-radius:26px;
                             background-image:linear-gradient(135deg,rgba(239,68,68,0.25),rgba(249,115,22,0.12));
                             background-color:rgba(239,68,68,0.14);
                             padding:4px;">
                    <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%">
                      <tr>
                        <td align="center"
                            style="width:82px;height:82px;line-height:82px;
                                   border-radius:22px;
                                   background-image:linear-gradient(145deg,#00F0FF,#0066FF);
                                   background-color:#00B4CC;
                                   font-size:30px;font-weight:900;color:#050810;
                                   font-family:'Segoe UI',Arial,sans-serif;
                                   letter-spacing:-1.5px;
                                   mso-line-height-rule:exactly;text-align:center;">CF</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Brand name -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:30px;font-weight:900;color:#ffffff;
                          letter-spacing:-0.5px;margin-bottom:8px;text-align:center;">
                ClinicFlow
              </div>

              <!-- Red security tagline -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:11px;font-weight:700;color:#FCA5A5;
                          letter-spacing:4px;text-transform:uppercase;text-align:center;">
                Security Action Required
              </div>

              <!-- Red glowing separator -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="margin-top:36px;">
                <tr>
                  <td style="height:1px;font-size:0;line-height:0;
                             background-image:linear-gradient(90deg,transparent 0%,#EF4444 35%,#F97316 65%,transparent 100%);
                             background-color:#EF4444;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- WHITE BODY -->
          <tr>
            <td class="body-pad"
                style="background-color:#ffffff;padding:56px 52px 48px;">

              <!-- Lock icon circle -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto 32px;">
                <tr>
                  <td align="center"
                      style="width:84px;height:84px;line-height:84px;
                             border-radius:50%;
                             background-color:#fff5f5;
                             border:2px solid #fecdd3;
                             font-size:40px;text-align:center;
                             mso-line-height-rule:exactly;">
                    &#128272;
                  </td>
                </tr>
              </table>

              <!-- Heading -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:32px;font-weight:900;color:#07111f;
                          text-align:center;letter-spacing:-0.6px;
                          margin-bottom:16px;line-height:1.2;">
                Password Reset Code
              </div>

              <!-- Subtext -->
              <p style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                        font-size:16px;color:#5a6a85;line-height:1.85;
                        text-align:center;margin:0 0 44px;">
                We received a request to reset your ClinicFlow password.
                Enter the 6-digit code below in the app to continue. It expires in
                <strong>5 minutes</strong>.
              </p>

              <!-- OTP LABEL -->
              <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                          font-size:11px;font-weight:800;color:#C0392B;
                          letter-spacing:3.5px;text-transform:uppercase;
                          text-align:center;margin-bottom:20px;">
                Reset Code
              </div>

              <!-- DIGIT BOXES (red theme) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:0 auto;">
                <tr>
                  ${renderDigitBoxes(otp, "#EF4444", "#fff5f5", "#7f1d1d")}
                </tr>
              </table>

              <!-- Shine line under digit boxes (red-orange) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:16px auto 0;width:380px;">
                <tr>
                  <td style="height:3px;border-radius:3px;font-size:0;line-height:0;
                             background-image:linear-gradient(90deg,transparent,#EF4444 30%,#F97316 70%,transparent);
                             background-color:#EF4444;">&nbsp;</td>
                </tr>
              </table>

              <!-- Expiry pill badge -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center"
                     style="margin:30px auto 40px;">
                <tr>
                  <td align="center"
                      style="background-color:#fffbeb;
                             border:1px solid #fcd34d;
                             border-radius:100px;padding:10px 24px;
                             font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                             font-size:13px;font-weight:700;color:#78350f;">
                    &#9719;&nbsp;&nbsp;Expires in 5 minutes &nbsp;&#183;&nbsp; One-time use only
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="margin-bottom:20px;">
                <tr>
                  <td style="height:1px;background-color:#edf2f7;font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>

              <!-- Didn't request this? (red left border) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="background-color:#fff9f9;border-radius:14px;
                            border-left:4px solid #EF4444;overflow:hidden;
                            margin-bottom:16px;">
                <tr>
                  <td style="padding:18px 22px;
                             font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                             font-size:13px;color:#475569;line-height:1.75;">
                    <strong style="color:#07111f;font-size:14px;">&#9888; Didn't request this?</strong><br>
                    If you did <strong>not</strong> request a password reset, your account is still safe —
                    simply ignore this email. Your password will <strong>not</strong> change.
                  </td>
                </tr>
              </table>

              <!-- One-time use note (neutral) -->
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%"
                     style="background-color:#f6f8fc;border-radius:14px;overflow:hidden;">
                <tr>
                  <td style="padding:14px 22px;
                             font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                             font-size:13px;color:#64748b;line-height:1.75;text-align:center;">
                    &#128274; ClinicFlow will <strong>never</strong> ask for this code by phone
                    or in an email reply. This code is for one-time use only.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:#f2f6fb;padding:30px 52px 36px;
                       border-top:1px solid #e2eaf4;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%">
                <tr>
                  <td align="center">
                    <table cellpadding="0" cellspacing="0" border="0" role="presentation"
                           align="center" style="margin:0 auto 14px;">
                      <tr>
                        <td align="center"
                            style="width:36px;height:36px;line-height:36px;
                                   border-radius:10px;
                                   background-image:linear-gradient(135deg,#00F0FF,#0066FF);
                                   background-color:#00B4CC;
                                   font-size:13px;font-weight:900;color:#050810;
                                   font-family:'Segoe UI',Arial,sans-serif;
                                   mso-line-height-rule:exactly;text-align:center;">CF</td>
                        <td style="padding-left:10px;vertical-align:middle;
                                   font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                                   font-size:17px;font-weight:900;color:#1e2a3b;">
                          ClinicFlow
                        </td>
                      </tr>
                    </table>
                    <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;
                                font-size:12px;color:#94a3b8;line-height:1.9;">
                      Premium Healthcare Platform &nbsp;&bull;&nbsp; All rights reserved<br>
                      This is an automated security email — please do not reply directly.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- BOTTOM GRADIENT BAR: amber → orange → red -->
          <tr>
            <td style="height:6px;font-size:0;line-height:0;
                       background-image:linear-gradient(90deg,#FBBF24 0%,#F97316 45%,#EF4444 100%);
                       background-color:#EF4444;">&nbsp;</td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    sendSmtpEmail.textContent =
      `ClinicFlow Password Reset Code: ${otp}\n\n` +
      `Enter this code in the app to reset your password. Expires in 5 minutes.\n\n` +
      `Didn't request this? Ignore this email — your account remains safe.\n\n` +
      `— ClinicFlow Healthcare Platform`;

    return await apiInstance.sendTransacEmail(sendSmtpEmail);
  } catch (error) {
    console.error("Brevo Password Reset OTP Error:", error.message);
    throw new Error("Failed to send password reset email. Please try again.");
  }
};

module.exports = {
  sendOTP,
  sendPasswordResetOTP,
  // Backward-compat alias so any stale controller imports don't crash at startup
  sendResetLink: sendPasswordResetOTP,
};
