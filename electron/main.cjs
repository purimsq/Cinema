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

  // 3. ATTACH REQUIRED STREAMING HEADERS (Referer / Origin) FOR UNRESTRICTED HLS .m3u8 PLAYBACK
  customSession.webRequest.onBeforeSendHeaders({ urls: ['*://*/*'] }, (details, callback) => {
    const url = details.url;
    // For media manifests (.m3u8), segments (.ts), and video files (.mp4)
    if (
      url.includes('.m3u8') ||
      url.includes('.ts') ||
      url.includes('.mp4') ||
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

  // 4. INJECT PERMISSIVE CORS HEADERS INTO RESPONSES
  customSession.webRequest.onHeadersReceived({ urls: ['*://*/*'] }, (details, callback) => {
    const responseHeaders = Object.assign({}, details.responseHeaders);
    responseHeaders['access-control-allow-origin'] = ['*'];
    responseHeaders['access-control-allow-headers'] = ['*'];
    responseHeaders['access-control-allow-methods'] = ['GET, HEAD, OPTIONS'];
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

