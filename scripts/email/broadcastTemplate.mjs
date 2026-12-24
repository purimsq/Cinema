function escapeHtml(input = '') {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates Cinema's dual-theme (Light & Dark), mobile-responsive v1.0.1 product newsletter HTML
 * with real app UI screenshots and a single primary Download CTA.
 */
export function generateBroadcastEmailHtml({
  recipientName = 'Member',
  recipientEmail = '',
  subject = "Cinema Newsletter — Friends & Suggestions, Pick For Me Vibes & v1.0.1",
  downloadUrl = 'https://github.com/purimsq/Cinema/releases/tag/1.0.1',
  assets = {
    logoSrc: 'cid:cinema-logo',
    friendsBannerSrc: 'cid:cinema-friends-suggestions',
    matcherBannerSrc: 'cid:cinema-pick-matcher',
    castNextBannerSrc: 'cid:cinema-cast-next',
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
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; font-size: 1px; line-height: 1px; color: #f4f5f7;">
    Cinema v1.0.1 is here: Friends &amp; In-App Movie Suggestions, Play Next, Netflix &amp; Chill Vibes, New Girls&rsquo; Profile Pics, Upgraded Trailers &amp; Actor Profiles.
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
                    <strong class="text-heading" style="color: #111827;">Tip:</strong> Best opened on desktop &mdash; view this email on a PC to download and install the latest Cinema v1.0.1 Windows build directly.
                  </td>
                </tr>
              </table>

              <!-- Intro + Primary Download Button -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="intro-pad" style="padding-top: 22px; padding-bottom: 28px;">
                    <h1 class="text-heading hero-title" style="margin: 0 0 14px 0; font-size: 27px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.22; color: #111827;">
                      Cinema v1.0.1: Share with friends, vibe picks &amp; smoother binging
                    </h1>
                    <p class="text-body lead-copy" style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
                      Hi ${safeFirstName}, Cinema <strong class="text-heading" style="color: #111827;">v1.0.1</strong> has arrived &mdash; bringing social watch recommendations with friends, smarter movie &amp; series discovery, upgraded trailers and cast pages, and faster episode transitions.
                    </p>
                    <p class="text-body lead-copy" style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
                      Download the updated desktop release below to get every improvement, live across both web and Windows.
                    </p>
                    <table role="presentation" class="cta-wrap" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="border-radius: 999px; background-color: #e50914;">
                          <a class="cta-btn" href="${safeDownloadUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 999px;">
                            Download Cinema v1.0.1
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Feature 1: Friends & In-App Suggestions (Real v1.0.1 Feature Showcase) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                <tr>
                  <td style="padding-bottom: 14px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 5px;">
                      New &bull; Friends &amp; Suggestions
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #111827;">
                      Recommend movies &amp; series inside Cinema
                    </h2>
                    <p class="text-body feature-copy" style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Connect with friends by email via the new <strong class="text-heading" style="color: #111827;">Bell Inbox</strong> next to your profile picture. Tap <strong class="text-heading" style="color: #111827;">Share</strong> on any movie or series to pick friends (or queue friend requests) in a Gmail-style recipient bar, attach a quick personal note, and send it straight to their Cinema inbox.
                    </p>
                    <p class="text-body feature-copy" style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Real-time notifications sync across all your devices, group multiple friends&rsquo; notes under one clean title entry, update friend avatars live, and let you jump straight to <strong class="text-heading" style="color: #111827;">Details</strong> or add picks to <strong class="text-heading" style="color: #111827;">+ My List</strong>.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <img class="feature-img" src="${assets.friendsBannerSrc}" width="528" alt="Cinema v1.0.1 Friends and In-App Suggestions Inbox and Suggest modal" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 12px; border: 1px solid #262633;" />
                  </td>
                </tr>
              </table>

              <!-- Feature 2: Pick For Me + Pre-Made Vibes (Updated v1.0.1 Visual) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                <tr>
                  <td style="padding-bottom: 14px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 5px;">
                      Upgraded &bull; Pick For Me &amp; Instant Vibes
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #111827;">
                      Pre-made moods like Netflix &amp; Chill in one tap
                    </h2>
                    <p class="text-body feature-copy" style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Reach <strong class="text-heading" style="color: #111827;">Pick For Me</strong> right from the top bar or the bottom of Home. A sleek scrollable vibe bar lets you switch in one click between <strong class="text-heading" style="color: #111827;">Netflix &amp; Chill</strong>, <strong class="text-heading" style="color: #111827;">Friday Popcorn</strong>, <strong class="text-heading" style="color: #111827;">Mind-Bender</strong>, <strong class="text-heading" style="color: #111827;">Late-Night Thriller</strong>, <strong class="text-heading" style="color: #111827;">K-Drama Fix</strong>, <strong class="text-heading" style="color: #111827;">Top Anime</strong>, and <strong class="text-heading" style="color: #111827;">Under 100 Min</strong>.
                    </p>
                    <p class="text-body feature-copy" style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Each preset configures custom format, mood, runtime, and genre weights automatically and ranks the strongest playable picks tailored to your Watchlist and Continue Watching history.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <img class="feature-img" src="${assets.matcherBannerSrc}" width="528" alt="Cinema v1.0.1 Pick For Me with Netflix and Chill vibe bar" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 12px; border: 1px solid #262633;" />
                  </td>
                </tr>
              </table>

              <!-- Feature 3: Filters, Smart Search, Trailers & Actors (Updated v1.0.1 Visual) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 28px;">
                <tr>
                  <td style="padding-bottom: 14px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 5px;">
                      Upgraded &bull; Search, Cast, Trailers &amp; Playback
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: #111827;">
                      Smarter search, cast pages &amp; faster next episodes
                    </h2>
                    <p class="text-body feature-copy" style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      Searching joined names or alternate spellings (like <strong class="text-heading" style="color: #111827;">moneyheist</strong>, <strong class="text-heading" style="color: #111827;">solo levelling</strong>, <strong class="text-heading" style="color: #111827;">K-Drama</strong>, or <strong class="text-heading" style="color: #111827;">Sci-Fi</strong>) now resolves the full catalog reliably alongside exact titles &mdash; while theatrical-only films show <strong class="text-heading" style="color: #111827;">In Theaters</strong> until digitally released.
                    </p>
                    <p class="text-body feature-copy" style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                      You can also tap any cast member to explore their dedicated <strong class="text-heading" style="color: #111827;">Actor Profile</strong> and full filmography, watch verified official trailers cleanly without endless loading, choose from our refreshed <strong class="text-heading" style="color: #111827;">Girls&rsquo; Profile Pictures</strong> collection, and breeze through series with the new <strong class="text-heading" style="color: #111827;">Next Episode</strong> player button and auto-play next.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <img class="feature-img" src="${assets.castNextBannerSrc}" width="528" alt="Cinema v1.0.1 Actor Profile filmography and Series Play Next HUD" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 12px; border: 1px solid #262633;" />
                  </td>
                </tr>
              </table>

              <!-- Also Improved + Server 2 Notice -->
              <table role="presentation" class="email-surface section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; margin-bottom: 22px;">
                <tr>
                  <td class="summary-pad" style="padding: 18px 22px;">
                    <div class="text-heading summary-heading" style="font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 10px;">
                      Release notes &amp; playback tip
                    </div>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">New Girls&rsquo; Profile Pictures:</strong> Replaced the Girls tab in the Profile Picture selector with 6 brand-new cute anime, cozy aesthetic, and kitty bow avatars.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Cleaner Window Controls:</strong> Improved top spacing in the desktop player, Episodes drawer, and Friends panel so nothing overlaps your window close buttons.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Synced Across Devices:</strong> Your friends, inbox notifications, Watchlist, and avatars stay synced across Windows desktop and web automatically.
                    </p>
                    <p class="text-body summary-copy" style="margin: 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                      &bull; <strong class="text-heading" style="color: #111827;">Quick note on Server 2:</strong> Server 2 might not work on some devices right now. Please switch to <strong class="text-heading" style="color: #111827;">Server 1</strong> if it doesn&rsquo;t load &mdash; we&rsquo;re working on fixing it!
                    </p>
                  </td>
                </tr>
              </table>

              <!-- What We're Working On Next (Separate, Well-Explained Roadmap Items) -->
              <table role="presentation" class="section-gap" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 26px;">
                <tr>
                  <td style="padding-bottom: 12px;">
                    <div class="eyebrow-label" style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #e50914; margin-bottom: 4px;">
                      What We&rsquo;re Working On Next
                    </div>
                    <h2 class="text-heading section-title" style="margin: 0; font-size: 18px; font-weight: 700; color: #111827;">
                      Your feedback shapes our next updates
                    </h2>
                  </td>
                </tr>

                <!-- Roadmap Item 1: Skip Intro & Player Requests -->
                <tr>
                  <td style="padding-bottom: 10px;">
                    <table role="presentation" class="email-surface" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px;">
                      <tr>
                        <td class="summary-pad" style="padding: 16px 20px;">
                          <div class="eyebrow-label" style="font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #e50914; margin-bottom: 4px;">
                            Investigating &bull; Playback Requests
                          </div>
                          <div class="text-heading summary-heading" style="font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 6px;">
                            Skip Intro, Skip Credits &amp; deeper player controls
                          </div>
                          <p class="text-body summary-copy" style="margin: 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                            Many of you asked for <strong class="text-heading" style="color: #111827;">Skip Intro</strong>, <strong class="text-heading" style="color: #111827;">Skip Credits</strong>, and tighter playback controls. Right now our third-party streaming providers control the video frame directly, which stops us from reading exact intro/credit timestamps or modifying their player buttons. While we can&rsquo;t ship that yet, we&rsquo;re actively researching cleaner ways to make those controls possible.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Roadmap Item 2: Offline Movie Downloads -->
                <tr>
                  <td style="padding-bottom: 10px;">
                    <table role="presentation" class="email-surface" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px;">
                      <tr>
                        <td class="summary-pad" style="padding: 16px 20px;">
                          <div class="eyebrow-label" style="font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #e50914; margin-bottom: 4px;">
                            Upcoming &bull; Offline Access
                          </div>
                          <div class="text-heading summary-heading" style="font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 6px;">
                            Movie &amp; episode downloads for offline viewing
                          </div>
                          <p class="text-body summary-copy" style="margin: 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                            We&rsquo;re working toward letting you save movies and episodes directly to your device so you can watch anytime without Wi-Fi, cellular data, or buffering &mdash; ideal for travel and unreliable connections. We&rsquo;ll send an email alert as soon as offline downloads are ready to try.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Roadmap Item 3: Cinema on Mobile -->
                <tr>
                  <td>
                    <table role="presentation" class="email-surface" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px;">
                      <tr>
                        <td class="summary-pad" style="padding: 16px 20px;">
                          <div class="eyebrow-label" style="font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #e50914; margin-bottom: 4px;">
                            Upcoming &bull; Mobile Experience
                          </div>
                          <div class="text-heading summary-heading" style="font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 6px;">
                            Cinema on Mobile (Android &amp; Mobile Devices)
                          </div>
                          <p class="text-body summary-copy" style="margin: 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                            Cinema is currently focused on Windows desktop and web, and a dedicated mobile version is on our roadmap next &mdash; bringing the same clean, ad-free viewing, <strong class="text-heading" style="color: #111827;">Pick For Me</strong> vibes, <strong class="text-heading" style="color: #111827;">Friends Inbox</strong>, and automatic Watchlist sync to your phone. You&rsquo;ll be the first to know when mobile builds launch.
                          </p>
                        </td>
                      </tr>
                    </table>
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
