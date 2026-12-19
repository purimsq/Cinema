function escapeHtml(input = '') {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates Cinema's dual-theme (Light & Dark), mobile-responsive product newsletter HTML
 * with real app UI screenshots and a single primary Download CTA.
 */
export function generateBroadcastEmailHtml({
  recipientName = 'Member',
  recipientEmail = '',
  subject = "Cinema Newsletter — Meet Pick For Me, Smart Search & v1.0.0",
  downloadUrl = 'https://github.com/purimsq/Cinema/releases/tag/1.0.0',
  assets = {
    logoSrc: 'cid:cinema-logo',
    homeBannerSrc: 'cid:cinema-home-filters',
    matcherBannerSrc: 'cid:cinema-pick-matcher',
  },
} = {}) {
  const currentYear = new Date().getFullYear();
  const safeFirstName = escapeHtml(
    (recipientName || recipientEmail.split('@')[0] || 'there').trim().split(/\s+/)[0]
  );
  const safeEmail = escapeHtml(recipientEmail);
  const safeSubject = escapeHtml(subject);
  const safeDownloadUrl = escapeHtml(downloadUrl);

  return `<!DOCTYPE html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${safeSubject}</title>
  <style>
    :root {
      color-scheme: light dark;
      supported-color-schemes: light dark;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
    }
    body, table, td, p, a, li {
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    table {
      border-collapse: collapse;
    }
    img {
      border: 0;
      outline: none;
      text-decoration: none;
      -ms-interpolation-mode: bicubic;
    }

    /* Responsive Scaling: Tablet & Standard Phones */
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; max-width: 100% !important; border-radius: 14px !important; }
      .pad-outer { padding: 14px 10px 28px 10px !important; }
      .pad-card { padding: 24px 20px !important; }
      .hero-title { font-size: 23px !important; line-height: 1.24 !important; margin-bottom: 12px !important; }
      .section-title { font-size: 17px !important; line-height: 1.3 !important; }
      .lead-copy { font-size: 14px !important; line-height: 1.58 !important; }
      .feature-copy { font-size: 13.5px !important; line-height: 1.55 !important; }
      .feature-img { width: 100% !important; max-width: 100% !important; height: auto !important; border-radius: 10px !important; }
      .intro-pad { padding-top: 18px !important; padding-bottom: 22px !important; }
      .section-gap { margin-bottom: 24px !important; }
      .summary-pad { padding: 16px 18px !important; }
    }

    /* Responsive Scaling: Narrow / Small Phones (<= 440px) */
    @media only screen and (max-width: 440px) {
      .container { border-radius: 12px !important; }
      .pad-outer { padding: 10px 8px 24px 8px !important; }
      .pad-card { padding: 18px 15px !important; }
      .header-pad { padding-bottom: 16px !important; }
      .brand-logo { width: 24px !important; height: 24px !important; }
      .brand-title { font-size: 15px !important; }
      .brand-sub { font-size: 9.5px !important; letter-spacing: 1px !important; }
      .tip-box { margin-top: 14px !important; border-radius: 8px !important; }
      .tip-copy { padding: 9px 12px !important; font-size: 11.5px !important; line-height: 1.45 !important; }
      .hero-title { font-size: 20px !important; line-height: 1.25 !important; letter-spacing: -0.3px !important; }
      .lead-copy { font-size: 13px !important; line-height: 1.55 !important; margin-bottom: 12px !important; }
      .cta-wrap { width: 100% !important; }
      .cta-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; padding: 11px 18px !important; font-size: 13px !important; }
      .eyebrow-label { font-size: 10px !important; letter-spacing: 0.7px !important; }
      .section-title { font-size: 15.5px !important; line-height: 1.3 !important; margin-bottom: 6px !important; }
      .feature-copy { font-size: 12.5px !important; line-height: 1.52 !important; }
      .summary-pad { padding: 14px 14px !important; }
      .summary-heading { font-size: 13px !important; margin-bottom: 8px !important; }
      .summary-copy { font-size: 12px !important; line-height: 1.5 !important; }
      .footer-copy { padding-top: 16px !important; font-size: 10.5px !important; }
    }

    /* Dark Mode Support (Apple Mail, iOS, macOS, Android, modern webmail) */
    @media (prefers-color-scheme: dark) {
      .email-canvas { background-color: #07070a !important; }
      .email-card { background-color: #0e0e14 !important; border-color: #20202b !important; }
      .email-surface { background-color: #15151f !important; border-color: #252533 !important; }
      .email-divider { border-color: #1e1e28 !important; }
      .text-heading { color: #f8fafc !important; }
      .text-body { color: #a1a1aa !important; }
      .text-muted { color: #71717a !important; }
    }

    /* Outlook.com / Webmail Dark Mode Hooks */
    [data-ogsc] .email-canvas, [data-ogsb] .email-canvas { background-color: #07070a !important; }
    [data-ogsc] .email-card, [data-ogsb] .email-card { background-color: #0e0e14 !important; border-color: #20202b !important; }
    [data-ogsc] .email-surface, [data-ogsb] .email-surface { background-color: #15151f !important; border-color: #252533 !important; }
    [data-ogsc] .email-divider, [data-ogsb] .email-divider { border-color: #1e1e28 !important; }
    [data-ogsc] .text-heading { color: #f8fafc !important; }
    [data-ogsc] .text-body { color: #a1a1aa !important; }
    [data-ogsc] .text-muted { color: #71717a !important; }
  </style>
</head>
<body class="email-canvas" style="margin: 0; padding: 0; background-color: #f4f5f7; color: #374151; font-family: 'Google Sans', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: #f4f5f7;">
    Cinema Newsletter: Meet Pick For Me, minimalist navbar filters, smart K-Drama &amp; genre search, In-Theaters release checks, and the new desktop installer.
  </div>

  <table role="presentation" class="email-canvas" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f5f7; width: 100%;">
    <tr>
      <td class="pad-outer" align="center" style="padding: 36px 16px 48px 16px;">
        <table role="presentation" class="container email-card" width="600" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; text-align: left; word-wrap: break-word; overflow-wrap: break-word;">
          <tr>
            <td class="pad-card" style="padding: 34px 36px;">

              <!-- Brand Header: CINEMA. NEWSLETTER -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="email-divider header-pad" style="padding-bottom: 22px; border-bottom: 1px solid #eceef2;">
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="vertical-align: middle; padding-right: 10px;">
                          <img class="brand-logo" src="${assets.logoSrc}" width="28" height="28" alt="Cinema" style="display: block; width: 28px; height: 28px; object-fit: contain;" />
                        </td>
                        <td style="vertical-align: middle;">
                          <span class="text-heading brand-title" style="font-size: 18px; font-weight: 800; letter-spacing: 0.4px; color: #111827; text-transform: uppercase;">
                            CINEMA.
                          </span><span class="brand-sub" style="font-size: 11px; font-weight: 700; letter-spacing: 1.3px; color: #e50914; text-transform: uppercase; margin-left: 4px;">
                            NEWSLETTER
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Desktop Recommendation Banner (Top) -->
              <table role="presentation" class="email-surface tip-box" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; margin-top: 20px;">
                <tr>
                  <td class="text-body tip-copy" style="padding: 10px 14px; font-size: 12px; line-height: 1.5; color: #4b5563;">
                    <strong class="text-heading" style="color: #111827;">Tip:</strong> Best opened on desktop &mdash; view this email on a PC to download and install the latest Cinema Windows build directly.
                  </td>
                </tr>
              </table>

              <!-- Intro + Primary Download Button -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="intro-pad" style="padding-top: 22px; padding-bottom: 28px;">
                    <h1 class="text-heading hero-title" style="margin: 0 0 14px 0; font-size: 27px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.22; color: #111827;">
                      Smarter discovery, less scrolling, cleaner playback
                    </h1>
                    <p class="text-body lead-copy" style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
                      Hi ${safeFirstName}, we&rsquo;ve shipped a major Cinema update focused on helping you decide what to watch faster and making every session feel smoother from start to finish.
                    </p>
                    <p class="text-body lead-copy" style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
                      From a personalized recommendation engine that scores movies and series around your mood, to smart genre search, minimalist navbar filters, and real digital-release checks, everything is live and ready in the latest build.
                    </p>
                    <table role="presentation" class="cta-wrap" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="border-radius: 999px; background-color: #e50914;">
                          <a class="cta-btn" href="${safeDownloadUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 999px;">
                            Download Cinema for Windows
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Feature 1: Pick For Me (Real App Screenshot + Rich Copy) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 32px;">
                <tr>
                  <td style="padding-bottom: 14px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 5px;">
                      New Feature &bull; Pick For Me
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #111827;">
                      Find tonight&rsquo;s watch in seconds
                    </h2>
                    <p class="text-body feature-copy" style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Not sure what to put on tonight? Click the new <strong class="text-heading" style="color: #111827;">Pick</strong> button next to the navigation bar to open Cinema&rsquo;s recommendation engine. Pick a format, mood, runtime, or discovery style &mdash; or tap a one-click vibe like <strong class="text-heading" style="color: #111827;">Under 100 Min</strong> or <strong class="text-heading" style="color: #111827;">Hidden Gems</strong>.
                    </p>
                    <p class="text-body feature-copy" style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Once you submit, the preference panel smoothly minimizes out of the way and scores live playable titles alongside your Watchlist and Continue Watching history to highlight your #1 match and runner-ups.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <img class="feature-img" src="${assets.matcherBannerSrc}" width="528" alt="Cinema Pick For Me recommendation view" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 12px; border: 1px solid #262633;" />
                  </td>
                </tr>
              </table>

              <!-- Feature 2: Home Slideshow + Filters + Smart Search (Real App Screenshot + Rich Copy) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                <tr>
                  <td style="padding-bottom: 14px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 5px;">
                      Upgraded &bull; Navigation, Search &amp; Hero
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #111827;">
                      Minimalist filters, smarter search &amp; brighter covers
                    </h2>
                    <p class="text-body feature-copy" style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Browse without visual clutter. The new subtle <strong class="text-heading" style="color: #111827;">Filters</strong> pill sits cleanly beside the nav bar with an active count badge, expanding smoothly when needed to combine genres, Movies, TV Series, Anime, K-Drama, Year, and Rating.
                    </p>
                    <p class="text-body feature-copy" style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      In the single top search bar, typing categories like <strong class="text-heading" style="color: #111827;">K-Drama</strong>, <strong class="text-heading" style="color: #111827;">Sci-Fi</strong>, or <strong class="text-heading" style="color: #111827;">Action Comedy</strong> now pulls the full matching catalog right alongside exact title matches &mdash; while theatrical-only movies are checked for digital release availability so they accurately display <strong class="text-heading" style="color: #111827;">In Theaters</strong> instead of broken streams.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <img class="feature-img" src="${assets.homeBannerSrc}" width="528" alt="Cinema home slideshow and navbar filters" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 12px; border: 1px solid #262633;" />
                  </td>
                </tr>
              </table>

              <!-- Additional Improvements Summary Card -->
              <table role="presentation" class="email-surface section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; margin-bottom: 26px;">
                <tr>
                  <td class="summary-pad" style="padding: 20px 22px;">
                    <div class="text-heading summary-heading" style="font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 10px;">
                      Also improved in this release
                    </div>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Brighter, Taller Slideshow:</strong> Reduced dark scrims on the home hero so cover artwork shines clearly while keeping titles crisp.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Auto-Play &amp; Clean Bookmarks:</strong> Streams now start automatically, with Continue Watching taking you straight back to the Season and Episode you left off on.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Windows Ad Shield &amp; Security:</strong> Built-in popup and ad blocking in the desktop app, plus stronger account sync protection.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">A quick note on Server 2:</strong> Server 2 might not work on some devices right now. Please use <strong class="text-heading" style="color: #111827;">Server 1</strong> if it doesn&rsquo;t play &mdash; we&rsquo;re working on fixing it!
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Minimal Footer -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="email-divider text-muted footer-copy" style="padding-top: 20px; border-top: 1px solid #eceef2; font-size: 11px; line-height: 1.6; color: #6b7280; word-break: break-word;">
                    ${
                      safeEmail
                        ? `Sent to ${safeEmail} &bull; `
                        : ''
                    }&copy; ${currentYear} Cinema Streaming
                  </td>
                </tr>
              </table>

            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
