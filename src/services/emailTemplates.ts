export function generateOtpEmailHtml(
  otp: string,
  isRecovery: boolean,
  name?: string
): string {
  const currentYear = new Date().getFullYear();
  const recipientName = name ? ` ${name}` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark light">
  <meta name="supported-color-schemes" content="dark light">
  <title>${isRecovery ? 'Cinema Account Recovery' : 'Verify Your Cinema Passcode'}</title>
  <style>
    :root {
      color-scheme: dark light;
      supported-color-schemes: dark light;
    }
    body, table, td, p, a, li, blockquote {
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #07070a !important;
      color: #e4e4e7 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    }
    @media (prefers-color-scheme: light) {
      .email-bg { background-color: #09090d !important; }
      .text-main { color: #f4f4f5 !important; }
      .text-muted { color: #a1a1aa !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #07070a; color: #e4e4e7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #07070a;">
    <tr>
      <td align="center" style="padding: 48px 20px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; text-align: left;">
          
          <!-- Brand Header with Actual Dragon Logo -->
          <tr>
            <td style="padding-bottom: 28px; border-bottom: 1px solid #1f1f28;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <img src="cid:cinemalogo" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px; object-fit: contain;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">
                      Cinema
                    </span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">
                      • Security
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Title & Editorial Intro -->
          <tr>
            <td style="padding-top: 36px; padding-bottom: 20px;">
              <h1 style="margin: 0 0 16px 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">
                ${isRecovery ? 'Account Recovery Passcode' : 'Confirm Your Email Address'}
              </h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
                Hello${recipientName},<br>
                ${
                  isRecovery
                    ? 'We received a request to recover your Cinema streaming account and restore your saved Watchlist and Continue Watching history. Use the one-time passcode below to verify your identity.'
                    : 'Thank you for registering with Cinema. Use the verification passcode below to complete your registration and activate cloud synchronization across your devices.'
                }
              </p>
            </td>
          </tr>

          <!-- Typographic Passcode Display (No Clunky Box / Card) -->
          <tr>
            <td style="padding: 24px 0 28px 0;">
              <div style="padding-bottom: 6px; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #E50914;">
                Single-Use Verification Passcode
              </div>
              <div style="font-family: 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', monospace; font-size: 42px; font-weight: 900; letter-spacing: 12px; color: #ffffff; padding: 12px 0 16px 0; border-bottom: 2px solid #E50914; display: inline-block;">
                ${otp}
              </div>
              <p style="margin: 14px 0 0 0; font-size: 12px; color: #71717a; line-height: 1.5;">
                This passcode is valid for <strong style="color: #d4d4d8;">10 minutes</strong> and can only be used once. Never share this code with anyone.
              </p>
            </td>
          </tr>

          <!-- Text Details: Account & Security Notice -->
          <tr>
            <td style="padding: 20px 0 32px 0; border-top: 1px solid #1a1a24; font-size: 13px; line-height: 1.6; color: #71717a;">
              <p style="margin: 0 0 12px 0;">
                If you did not request this verification code, it is safe to ignore this message. Your account remains protected, and no actions will be taken without this code.
              </p>
              <p style="margin: 0;">
                Need assistance? Contact our direct support line at <a href="mailto:primemonexa@gmail.com" style="color: #e4e4e7; text-decoration: underline;">primemonexa@gmail.com</a>.
              </p>
            </td>
          </tr>

          <!-- Minimal Footer -->
          <tr>
            <td style="padding-top: 24px; border-top: 1px solid #14141c; font-size: 11px; color: #52525b; line-height: 1.5;">
              &copy; ${currentYear} Cinema. High-performance, ad-free streaming engine.<br>
              Zero popups. Zero trackers. Encrypted session verification.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function generateWelcomeEmailHtml(name: string, email: string): string {
  const currentYear = new Date().getFullYear();
  const displayName = name || email.split('@')[0] || 'Member';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark light">
  <meta name="supported-color-schemes" content="dark light">
  <title>Welcome to Cinema</title>
  <style>
    :root {
      color-scheme: dark light;
      supported-color-schemes: dark light;
    }
    body, table, td, p, a, li, blockquote {
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #07070a !important;
      color: #e4e4e7 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #07070a; color: #e4e4e7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #07070a;">
    <tr>
      <td align="center" style="padding: 48px 20px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; text-align: left;">
          
          <!-- Brand Header with Actual Dragon Logo -->
          <tr>
            <td style="padding-bottom: 28px; border-bottom: 1px solid #1f1f28;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <img src="cid:cinemalogo" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px; object-fit: contain;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">
                      Cinema
                    </span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">
                      • Onboarding Guide
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Welcome Headline & Narrative -->
          <tr>
            <td style="padding-top: 36px; padding-bottom: 24px;">
              <h1 style="margin: 0 0 16px 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">
                Welcome to Cinema, ${displayName}.
              </h1>
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.65; color: #a1a1aa;">
                Your account is verified and ready. You now have unfiltered access to a pure, ad-free streaming engine engineered for speed, high dynamic range, and seamless multi-device synchronization.
              </p>
              <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #a1a1aa;">
                Here is a quick overview of what we built for you and how to get the most out of your Cinema experience.
              </p>
            </td>
          </tr>

          <!-- What We Have (Pure Text & Editorial Layout, No Cards) -->
          <tr>
            <td style="padding: 24px 0; border-top: 1px solid #1a1a24; border-bottom: 1px solid #1a1a24;">
              
              <div style="margin-bottom: 28px;">
                <div style="font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 6px;">
                  1. Zero Ads & Instant Playback
                </div>
                <div style="font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                  Never suffer through popups, malicious redirect loops, or intrusive banners. Cinema strips away trackers and delivers clean native streams directly to your display.
                </div>
              </div>

              <div style="margin-bottom: 28px;">
                <div style="font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 6px;">
                  2. 4K Ultra-HD & TorBox Debrid Integration
                </div>
                <div style="font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                  Connect your TorBox API key in settings to unlock high-speed torrent-cached streams with zero buffering, multi-audio tracks, and crisp 1080p / 4K resolution.
                </div>
              </div>

              <div style="margin-bottom: 28px;">
                <div style="font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 6px;">
                  3. Cloud Synchronization & Account Recovery
                </div>
                <div style="font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                  Every title added to your <strong style="color: #ffffff;">My List</strong> and every timestamp in your <strong style="color: #ffffff;">Continue Watching</strong> feed is synced to your secure cloud profile. If you switch devices or clear your browser cache, simply log in to pick up right where you left off.
                </div>
              </div>

              <div>
                <div style="font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 6px;">
                  4. Resilient Multi-Provider Fallbacks
                </div>
                <div style="font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                  Our streaming resolver cycles through top streaming backends automatically so you never hit a dead end or broken link.
                </div>
              </div>

            </td>
          </tr>

          <!-- Keyboard Shortcuts & Power Tips -->
          <tr>
            <td style="padding: 28px 0; border-bottom: 1px solid #1a1a24;">
              <div style="font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #E50914; margin-bottom: 12px;">
                Power User Shortcuts
              </div>
              <p style="margin: 0 0 10px 0; font-size: 13px; line-height: 1.6; color: #d4d4d8;">
                • <strong style="color: #ffffff;">/ (Slash)</strong> — Instant Search from any page<br>
                • <strong style="color: #ffffff;">Space</strong> — Play / Pause playback<br>
                • <strong style="color: #ffffff;">F</strong> — Fullscreen toggle<br>
                • <strong style="color: #ffffff;">← / →</strong> — Skip 10 seconds backward or forward with live HUD feedback
              </p>
            </td>
          </tr>

          <!-- Support & Feedback -->
          <tr>
            <td style="padding: 28px 0 36px 0;">
              <div style="font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 8px;">
                Need help or have feature requests?
              </div>
              <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #a1a1aa;">
                We are actively enhancing the Cinema streaming engine. If you ever experience issues with stream quality, subtitle synchronization, or account recovery, please reach out to our direct support email:
              </p>
              <div style="font-size: 14px; font-weight: 600;">
                <a href="mailto:primemonexa@gmail.com" style="color: #E50914; text-decoration: none;">
                  primemonexa@gmail.com
                </a>
              </div>
            </td>
          </tr>

          <!-- Signoff & Footer -->
          <tr>
            <td style="padding-top: 24px; border-top: 1px solid #14141c; font-size: 11px; color: #52525b; line-height: 1.5;">
              Sent to ${email} for your Cinema account registration.<br>
              &copy; ${currentYear} Cinema. All rights reserved.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
