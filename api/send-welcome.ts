import nodemailer from 'nodemailer';

function generateWelcomeEmailHtml(name: string, email: string): string {
  const currentYear = new Date().getFullYear();
  const displayName = name || email.split('@')[0] || 'Member';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Cinema</title>
  <style>
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #07070a !important;
      color: #e4e4e7 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #07070a; color: #e4e4e7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #07070a;">
    <tr>
      <td align="center" style="padding: 48px 20px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; text-align: left;">
          <tr>
            <td style="padding-bottom: 28px; border-bottom: 1px solid #1f1f28;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <img src="https://cinema-three-alpha.vercel.app/favicon.png" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px; object-fit: contain;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">
                      Cinema
                    </span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">
                      • Streaming Platform
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 36px; padding-bottom: 20px;">
              <h1 style="margin: 0 0 16px 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">
                Welcome to Cinema, ${displayName}
              </h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
                Your account is ready. You now have full access to high-definition movies, anime, and series with zero ads.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 24px; border-top: 1px solid #14141c; font-size: 11px; color: #52525b; line-height: 1.5;">
              &copy; ${currentYear} Cinema. High-performance, ad-free streaming engine.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        body = {};
      }
    }
    body = body || {};

    const { email, name } = body;

    if (!email) {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
      },
    });

    await transporter.sendMail({
      from: `"Cinema Streaming" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
      to: email,
      subject: 'Welcome to Cinema — Your Ad-Free Streaming Hub is Ready',
      html: generateWelcomeEmailHtml(name, email),
    });

    res.status(200).json({ success: true, message: 'Welcome email sent successfully' });
  } catch (error: any) {
    console.error('[Vercel Welcome Error]:', error?.message || error);
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch welcome email',
    });
  }
}
