const { app, BrowserWindow, session, ipcMain, Menu, screen } = require('electron');
const path = require('path');

let mainWindow = null;

const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

// In development, isolate userData to temp folder to prevent lock collisions and access denied errors
if (isDev) {
  try {
    const devUserData = path.join(app.getPath('temp'), 'cinema-electron-dev-profile');
    app.setPath('userData', devUserData);
  } catch (e) {}
}

// Hardware acceleration & performance switches for 4K 60fps streaming
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Known advertising networks, pop-unders, clickjackers & malicious trackers to kill at network layer
const AD_PATTERNS = [
  /doubleclick\.net/i,
  /adsterra/i,
  /popads/i,
  /propellerads/i,
  /clickadu/i,
  /alwingulla/i,
  /monetag/i,
  /adservice/i,
  /adnxs/i,
  /adsco\.re/i,
  /popcash/i,
  /exoclick/i,
  /trafficjunky/i,
  /yandex\.(ru|com)\/ads/i,
  /googleads/i,
  /adrun/i,
  /onclick/i,
  /bet(365|winner|way|ano|fair|9ja)/i,
  /1xbet/i,
  /gamble/i,
  /casino/i,
  /whomeeto/i,
  /deloton/i,
  /tsyndicate/i,
  /creative\.live/i,
  /chaturbate/i,
  /stripchat/i,
  /bongacams/i,
  /cpmstar/i,
  /smartadserver/i,
  /adcolony/i,
  /applovin/i,
  /unityads/i,
  /vungle/i,
  /inmobi/i,
  /admaven/i,
  /adcash/i,
  /yllix/i,
  /hilltopads/i,
  /histats/i,
  /clksite/i,
  /clickaine/i,
  /popmyads/i,
  /juicyads/i,
  /revcontent/i,
  /mgid/i,
  /outbrain/i,
  /taboola/i,
  /bidvertiser/i,
  /infolinks/i,
  /linkvertise/i,
  /bidgear/i,
  /openx/i,
  /rubiconproject/i,
  /pubmatic/i,
  /criteo/i,
  /zedo/i,
  /yieldmo/i,
  /sharethrough/i,
  /teads/i,
  /adform/i,
  /spotx/i,
  /sovrn/i,
  /trafficfactory/i,
  /ero-advertising/i,
  /adbuffs/i,
  /coinhive/i,
  /adkeep/i,
  /adbutler/i,
  /adzerk/i,
  /kevel/i,
  /adroll/i,
  /adblade/i,
  /fastclick/i,
  /valueclick/i,
  /tribalfusion/i,
  /advertising\.com/i,
  /richaudience/i,
  /aniview/i,
  /vidazoo/i,
  /springserve/i,
  /connatix/i,
  /undertone/i,
  /appnexus/i,
  /amazon-adsystem/i,
  /serving-sys/i,
  /flashtalking/i,
  /sizmek/i,
];

function isAdUrl(url) {
  if (!url) return false;
  return AD_PATTERNS.some((pattern) => pattern.test(url));
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
  const initialWidth = Math.min(1280, Math.max(960, Math.floor(screenWidth * 0.85)));
  const initialHeight = Math.min(720, Math.max(580, Math.floor(screenHeight * 0.82)));

  mainWindow = new BrowserWindow({
    width: initialWidth,
    height: initialHeight,
    minWidth: 960,
    minHeight: 560,
    center: true,
    backgroundColor: '#07070a',
    title: 'Cinema',
    icon: path.join(__dirname, '../build/icon.ico'),
    show: false,
    frame: false, // Frameless custom window like Muse
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // Bypasses browser CORS & iframe security boundaries
      allowRunningInsecureContent: true,
    },
  });

  Menu.setApplicationMenu(null);

  // 1. ROOT-LEVEL AD & POPUP INTERCEPTION (Kills 100% of popup ad tabs & ad requests)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    console.log('[Cinema Electron Shield] Blocked popup window attempt:', url);
    return { action: 'deny' }; // Strictly blocks any window.open or popup tab
  });

  // 2. PREVENT TOP-LEVEL CLICKJACKING & UNWANTED REDIRECTS (Keeps Cinema pinned to the app)
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const isAllowed =
      navigationUrl.startsWith('http://localhost:') ||
      navigationUrl.startsWith('https://cinema-three-alpha.vercel.app') ||
      navigationUrl.startsWith('file://');

    if (!isAllowed) {
      console.log('[Cinema Electron Shield] Blocked top-level navigation attempt:', navigationUrl);
      event.preventDefault();
    }
  });

  // 3. BLOCK SUBFRAME AD REDIRECTS (Prevents clickjacking redirects inside iframes)
  mainWindow.webContents.on('will-frame-navigate', (event) => {
    if (isAdUrl(event.url)) {
      console.log('[Cinema Electron Shield] Blocked subframe ad redirect:', event.url);
      event.preventDefault();
    }
  });

  const customSession = session.defaultSession;

  // 2. BLOCK AD NETWORK SOCKET REQUESTS BEFORE THEY REACH THE INTERNET
  customSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    // Kill requests to known ad, pop-under, and malware networks
    if (isAdUrl(details.url)) {
      console.log('[Cinema Electron Shield] Terminated ad network socket:', details.url.slice(0, 80));
      return callback({ cancel: true });
    }
    callback({ cancel: false });
  });

  // 3. ATTACH REQUIRED STREAMING HEADERS (Referer / Origin) FOR HLS STREAMS & YOUTUBE TRAILER EMBEDS
  customSession.webRequest.onBeforeSendHeaders({ urls: ['*://*/*'] }, (details, callback) => {
    const url = details.url;
    const isMediaStreamPath = /\.(m3u8|ts|mp4)(\?|$)/i.test(url);
    // Prevent YouTube Error 153 when Electron runs from file:// without corrupting googlevideo signatures
    if (
      url.includes('youtube.com/') ||
      url.includes('youtube-nocookie.com/') ||
      url.includes('ytimg.com/') ||
      url.includes('googlevideo.com/')
    ) {
      const ref = details.requestHeaders['Referer'] || '';
      if (!ref || ref.startsWith('file://')) {
        details.requestHeaders['Referer'] = 'https://cinema-three-alpha.vercel.app/';
      }
      const orig = details.requestHeaders['Origin'] || '';
      if (orig === 'null' || orig.startsWith('file://')) {
        details.requestHeaders['Origin'] = 'https://www.youtube.com';
      }
    } else if (
      isMediaStreamPath ||
      url.includes('vidlink') ||
      url.includes('vidsrc')
    ) {
      try {
        const parsed = new URL(url);
        details.requestHeaders['Referer'] = `${parsed.protocol}//${parsed.hostname}/`;
        details.requestHeaders['Origin'] = `${parsed.protocol}//${parsed.hostname}`;
      } catch (err) {}
    }
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });

  // 4. INJECT PERMISSIVE CORS HEADERS INTO RESPONSES (Preserve Google/YouTube & Credentialed Headers)
  customSession.webRequest.onHeadersReceived({ urls: ['*://*/*'] }, (details, callback) => {
    const url = details.url || '';
    if (
      url.includes('youtube.com') ||
      url.includes('youtube-nocookie.com') ||
      url.includes('googlevideo.com') ||
      url.includes('ytimg.com') ||
      url.includes('googleapis.com') ||
      url.includes('gstatic.com') ||
      url.includes('firebase')
    ) {
      return callback({ responseHeaders: details.responseHeaders });
    }

    const responseHeaders = Object.assign({}, details.responseHeaders);
    const hasCreds = Object.keys(responseHeaders).some(
      (k) =>
        k.toLowerCase() === 'access-control-allow-credentials' &&
        String(responseHeaders[k]?.[0]).toLowerCase() === 'true'
    );
    if (!hasCreds) {
      responseHeaders['access-control-allow-origin'] = ['*'];
      responseHeaders['access-control-allow-headers'] = ['*'];
      responseHeaders['access-control-allow-methods'] = ['GET, HEAD, OPTIONS'];
    }
    callback({ responseHeaders });
  });

  // 5. LOAD APPLICATION (Remote Vercel URL, Local Dev Server, or Built HTML)
  const remoteUrl = process.env.CINEMA_REMOTE_URL;
  const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

  if (remoteUrl) {
    console.log('[Cinema Electron] Loading remote Vercel / production URL:', remoteUrl);
    mainWindow.loadURL(remoteUrl);
  } else if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5174';
    console.log('[Cinema Electron] Connecting to local Vite dev server:', devUrl);
    
    const tryLoad = (attempts = 10) => {
      mainWindow.loadURL(devUrl).catch(() => {
        mainWindow.loadURL('http://localhost:5175').catch(() => {
          if (attempts > 0) {
            setTimeout(() => tryLoad(attempts - 1), 600);
          } else {
            mainWindow.loadURL('http://localhost:5173').catch(() => {});
          }
        });
      });
    };
    tryLoad();
  } else {
    // Packaged production build
    const indexPath = path.join(__dirname, '../dist/index.html');
    console.log('[Cinema Electron] Loading local production bundle:', indexPath);
    mainWindow.loadFile(indexPath).catch((err) => {
      console.error('[Cinema Electron] Error loading local bundle, falling back to Vercel:', err);
      mainWindow.loadURL('https://cinema-three-alpha.vercel.app');
    });
  }

  // Developer tools toggle (F12 or Ctrl+Shift+I) for diagnostics
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      if (mainWindow.webContents.isDevToolsOpened()) {
        mainWindow.webContents.closeDevTools();
      } else {
        mainWindow.webContents.openDevTools({ mode: 'detach' });
      }
    }
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('[Cinema Electron Shield] did-fail-load:', errorCode, errorDescription, validatedURL);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('[Cinema Electron Shield] Renderer process gone:', details);
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-maximized-state', true);
    }
  });

  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-maximized-state', false);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Window control IPC handlers
ipcMain.handle('window-is-maximized', () => {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow.isMaximized() : false;
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-toggle-fullscreen', () => {
  if (mainWindow) {
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

// Native direct email dispatcher via Nodemailer in Electron main process
let nodemailerInstance = null;
try {
  nodemailerInstance = require('nodemailer');
} catch (e) {
  console.warn('[Cinema Electron] nodemailer require failed:', e);
}

ipcMain.handle('send-otp-email', async (_event, { email, otp, type, name }) => {
  if (!nodemailerInstance) {
    return { success: false, error: 'Local mailer module not loaded' };
  }
  try {
    const transporter = nodemailerInstance.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
      },
    });

    const isRecovery = type === 'recovery';
    const subject = isRecovery
      ? `[Cinema] Your Account Recovery Passcode: ${otp}`
      : `[Cinema] Your Verification Passcode: ${otp}`;
    const currentYear = new Date().getFullYear();
    const recipientName = name ? ` ${name}` : '';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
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
                    <img src="https://cinema-three-alpha.vercel.app/favicon.png" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">Cinema</span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">• Security</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 36px; padding-bottom: 20px;">
              <h1 style="margin: 0 0 16px 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">
                ${isRecovery ? 'Account Recovery Passcode' : 'Confirm Your Email Address'}
              </h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
                Hello${recipientName},<br>
                ${
                  isRecovery
                    ? 'We received a request to recover your Cinema streaming account. Use the one-time passcode below to verify your identity.'
                    : 'Thank you for registering with Cinema. Use the verification passcode below to complete your registration.'
                }
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 0 28px 0;">
              <div style="padding-bottom: 6px; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #E50914;">Single-Use Verification Passcode</div>
              <div style="font-family: monospace; font-size: 42px; font-weight: 900; letter-spacing: 12px; color: #ffffff; padding: 12px 0 16px 0; border-bottom: 2px solid #E50914; display: inline-block;">${otp}</div>
              <p style="margin: 14px 0 0 0; font-size: 12px; color: #71717a; line-height: 1.5;">
                This passcode is valid for <strong style="color: #d4d4d8;">10 minutes</strong>. Never share this code with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 0 32px 0; border-top: 1px solid #1a1a24; font-size: 13px; line-height: 1.6; color: #71717a;">
              <p style="margin: 0;">Need assistance? Contact our support line at <a href="mailto:primemonexa@gmail.com" style="color: #e4e4e7; text-decoration: underline;">primemonexa@gmail.com</a>.</p>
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

    await transporter.sendMail({
      from: '"Cinema Streaming" <primemonexa@gmail.com>',
      to: email,
      subject,
      html,
    });

    console.log('[Cinema Native Mailer] Successfully dispatched OTP to:', email);
    return { success: true };
  } catch (err) {
    console.error('[Cinema Native Mailer] Dispatch error:', err);
    return { success: false, error: err && err.message ? err.message : 'Failed to send OTP' };
  }
});

ipcMain.handle('send-welcome-email', async (_event, { email, name }) => {
  if (!nodemailerInstance) {
    return { success: false, error: 'Local mailer module not loaded' };
  }
  try {
    const transporter = nodemailerInstance.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
      },
    });

    const currentYear = new Date().getFullYear();
    const displayName = name || email.split('@')[0] || 'Member';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Welcome to Cinema</title>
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
                    <img src="https://cinema-three-alpha.vercel.app/favicon.png" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px;" />
                  </td>
                  <td style="vertical-align: middle;">
                    <span style="font-size: 21px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; text-transform: uppercase;">Cinema</span>
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #E50914; margin-left: 8px; text-transform: uppercase;">• Streaming Platform</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top: 36px; padding-bottom: 20px;">
              <h1 style="margin: 0 0 16px 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">Welcome to Cinema, ${displayName}</h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">Your account is ready. You now have full access to high-definition movies, anime, and series with zero ads.</p>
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

    await transporter.sendMail({
      from: '"Cinema Streaming" <primemonexa@gmail.com>',
      to: email,
      subject: 'Welcome to Cinema — Your Ad-Free Streaming Hub is Ready',
      html,
    });

    console.log('[Cinema Native Mailer] Successfully dispatched welcome email to:', email);
    return { success: true };
  } catch (err) {
    console.error('[Cinema Native Mailer] Welcome dispatch error:', err);
    return { success: false, error: err && err.message ? err.message : 'Failed to send welcome email' };
  }
});

ipcMain.handle('send-friend-status-email', async (_event, { toEmail, requesterName, responderName, status }) => {
  if (!nodemailerInstance) {
    return { success: false, error: 'Local mailer module not loaded' };
  }
  const cleanTo = String(toEmail || '').trim().toLowerCase();
  if (!cleanTo || !cleanTo.includes('@')) {
    return { success: false, error: 'Invalid recipient email' };
  }
  try {
    const transporter = nodemailerInstance.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
      },
    });

    const safeActor = String(responderName || 'A Cinema member').trim();
    const safeRecipient = String(requesterName || 'there').trim();
    const currentYear = new Date().getFullYear();
    const copyByStatus = {
      requested: {
        subject: `[Cinema] ${safeActor} sent you a friend request`,
        headline: `${safeActor} sent you a friend request`,
        message: `${safeActor} wants to connect with you on Cinema so you can recommend movies, anime, and series to each other. Open Cinema and check the Bell icon to accept or decline.`,
      },
      accepted: {
        subject: `[Cinema] ${safeActor} accepted your friend request`,
        headline: `${safeActor} accepted your friend request`,
        message: `You and ${safeActor} are now connected on Cinema. Open the app anytime to suggest movies, anime, and series with a note right inside Cinema.`,
      },
      declined: {
        subject: `[Cinema] Update on your friend request to ${safeActor}`,
        headline: 'Update on your friend request',
        message: `${safeActor} declined your friend request on Cinema.`,
      },
    };
    const copy = copyByStatus[status] || copyByStatus.accepted;
    const subject = copy.subject;
    const headline = copy.headline;
    const message = copy.message;

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${headline}</title></head>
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
                    <img src="https://cinema-three-alpha.vercel.app/favicon.png" width="36" height="36" alt="Cinema Logo" style="display: block; width: 36px; height: 36px;" />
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
              <h1 style="margin: 0 0 14px 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; line-height: 1.25;">${headline}</h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #a1a1aa;">Hi ${safeRecipient},<br><br>${message}</p>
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

    await transporter.sendMail({
      from: '"Cinema Friends" <primemonexa@gmail.com>',
      to: cleanTo,
      subject,
      html,
    });
    return { success: true };
  } catch (err) {
    console.error('[Cinema Native Mailer] Friend status dispatch error:', err);
    return { success: false, error: err && err.message ? err.message : 'Failed to send email' };
  }
});

// Single instance management
if (!isDev) {
  const gotTheLock = app.requestSingleInstanceLock();
  if (!gotTheLock) {
    app.quit();
  } else {
    app.on('second-instance', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
    });
    setupAppLifecycle();
  }
} else {
  setupAppLifecycle();
}

function setupAppLifecycle() {
  app.whenReady().then(createWindow);

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}

