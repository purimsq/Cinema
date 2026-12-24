import nodemailer from 'nodemailer';

type FriendEmailStatus = 'requested' | 'accepted' | 'declined';

function generateFriendStatusEmail(
  recipientName: string,
  actorName: string,
  status: FriendEmailStatus
): { subject: string; html: string } {
  const currentYear = new Date().getFullYear();
  const safeRecipient = recipientName || 'there';
  const safeActor = actorName || 'A Cinema member';

  const copyByStatus: Record<
    FriendEmailStatus,
    { subject: string; headline: string; body: string }
  > = {
    requested: {
      subject: `[Cinema] ${safeActor} sent you a friend request`,
      headline: `${safeActor} sent you a friend request`,
      body: `${safeActor} wants to connect with you on Cinema so you can recommend movies, anime, and series to each other. Open Cinema and check the Bell icon to accept or decline.`,
    },
    accepted: {
      subject: `[Cinema] ${safeActor} accepted your friend request`,
      headline: `${safeActor} accepted your friend request`,
      body: `You and ${safeActor} are now connected on Cinema. Open the app anytime to suggest movies, anime, and series with a note right inside Cinema.`,
    },
    declined: {
      subject: `[Cinema] Update on your friend request to ${safeActor}`,
      headline: 'Update on your friend request',
      body: `${safeActor} declined your friend request on Cinema.`,
    },
  };

  const copy = copyByStatus[status] || copyByStatus.accepted;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${copy.headline}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #07070a; color: #e4e4e7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #07070a;">
    <tr>
      <td align="center" style="padding: 48px 20px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; text-align: left;">
          <tr>
            <td style="padding-bottom: 28px; border-bottom: 1px solid #1f1f28;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <img src="https://cinema-three-alpha.vercel.app/favicon.png" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px; object-fit: contain;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">Cinema</span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">• Friends</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 36px; padding-bottom: 20px;">
              <h1 style="margin: 0 0 14px 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">
                ${copy.headline}
              </h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #a1a1aa;">
                Hi ${safeRecipient},<br><br>${copy.body}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 24px; border-top: 1px solid #14141c; font-size: 11px; color: #52525b; line-height: 1.5;">
              &copy; ${currentYear} Cinema. Ad-Free Streaming Hub.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: copy.subject, html };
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
      } catch {
        body = {};
      }
    }
    body = body || {};

    const toEmail = String(body.toEmail || '').trim().toLowerCase();
    const requesterName = String(body.requesterName || '').trim();
    const responderName = String(body.responderName || 'A Cinema member').trim();
    const status: FriendEmailStatus =
      body.status === 'declined'
        ? 'declined'
        : body.status === 'requested'
        ? 'requested'
        : 'accepted';

    if (!toEmail || !toEmail.includes('@')) {
      res.status(400).json({ success: false, error: 'Valid recipient email is required' });
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
      },
    });

    const { subject, html } = generateFriendStatusEmail(requesterName, responderName, status);

    await transporter.sendMail({
      from: `"Cinema Friends" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
      to: toEmail,
      subject,
      html,
    });

    res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('[Vercel Friend Status Email Error]:', error?.message || error);
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch friend status email',
    });
  }
}
