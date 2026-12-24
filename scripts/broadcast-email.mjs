import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { generateBroadcastEmailHtml } from './email/broadcastTemplate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ASSET_PATHS = {
  logo: path.join(ROOT_DIR, 'public', 'logo.png'),
  friendsBanner: path.join(__dirname, 'assets', 'app-friends-suggestions.jpg'),
  matcherBanner: path.join(__dirname, 'assets', 'app-pick-matcher-v2.jpg'),
  castNextBanner: path.join(__dirname, 'assets', 'app-cast-next-v2.jpg'),
};

const DEFAULT_SUBJECT = "Cinema Newsletter — Friends & Suggestions, Pick For Me Vibes & v1.0.1";

function loadEnvFiles() {
  const candidates = ['.env', '.env.local'];
  for (const rel of candidates) {
    const fullPath = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

function parseArgs(argv) {
  const args = {
    mode: 'preview',
    yes: false,
    testEmail: '',
    previewName: 'Alex',
    subject: DEFAULT_SUBJECT,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--preview') args.mode = 'preview';
    else if (token === '--dry-run') args.mode = 'dry-run';
    else if (token === '--send') args.mode = 'send';
    else if (token === '--yes' || token === '-y') args.yes = true;
    else if (token === '--test') {
      args.mode = 'test';
      args.testEmail = argv[i + 1] || '';
      i++;
    } else if (token.startsWith('--test=')) {
      args.mode = 'test';
      args.testEmail = token.slice('--test='.length);
    } else if (token === '--subject') {
      args.subject = argv[i + 1] || DEFAULT_SUBJECT;
      i++;
    } else if (token.startsWith('--subject=')) {
      args.subject = token.slice('--subject='.length) || DEFAULT_SUBJECT;
    } else if (token === '--name') {
      args.previewName = argv[i + 1] || 'Alex';
      i++;
    } else if (token.startsWith('--name=')) {
      args.previewName = token.slice('--name='.length) || 'Alex';
    } else if (token === '--help' || token === '-h') {
      args.mode = 'help';
    }
  }

  return args;
}

function fileToDataUri(filePath, mimeType) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing visual asset at: ${filePath}`);
  }
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:${mimeType};base64,${b64}`;
}

function resolveServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (rawJson) {
    try {
      return JSON.parse(rawJson);
    } catch {
      const decoded = Buffer.from(rawJson, 'base64').toString('utf8');
      return JSON.parse(decoded);
    }
  }

  const candidatePaths = [
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
    path.join(ROOT_DIR, 'serviceAccountKey.json'),
  ].filter(Boolean);

  for (const p of candidatePaths) {
    const resolved = path.isAbsolute(p) ? p : path.resolve(ROOT_DIR, p);
    if (fs.existsSync(resolved)) {
      return JSON.parse(fs.readFileSync(resolved, 'utf8'));
    }
  }

  // Also auto-detect any *-firebase-adminsdk-*.json key dropped into the project root
  try {
    const match = fs
      .readdirSync(ROOT_DIR)
      .find((name) => name.includes('firebase-adminsdk') && name.endsWith('.json'));
    if (match) {
      return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, match), 'utf8'));
    }
  } catch {
    // Ignore directory scan errors
  }

  return null;
}

function initFirebaseAdmin() {
  if (getApps().length > 0) return getApp();

  const serviceAccount = resolveServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      [
        'Firebase Admin credentials not found.',
        'To read users from Firestore & Firebase Auth:',
        '  1. Open Firebase Console (cinema-2b339) -> Project Settings -> Service accounts -> Generate new private key.',
        '  2. Drop the downloaded JSON file in the project root (or rename it serviceAccountKey.json — both are gitignored).',
      ].join('\n')
    );
  }

  return initializeApp({
    credential: cert(serviceAccount),
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || serviceAccount.project_id || 'cinema-2b339',
  });
}

async function fetchRegisteredUsers() {
  const app = initFirebaseAdmin();
  const db = getFirestore(app);
  const auth = getAuth(app);

  const recipients = new Map();

  const upsert = (email, name, source) => {
    const clean = (email || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    const existing = recipients.get(clean);
    const cleanName = (name || '').trim();
    if (!existing) {
      recipients.set(clean, {
        email: clean,
        name: cleanName || clean.split('@')[0],
        sources: [source],
      });
    } else {
      if (!existing.sources.includes(source)) existing.sources.push(source);
      if (cleanName && existing.name === clean.split('@')[0]) {
        existing.name = cleanName;
      }
    }
  };

  // 1. Query Firestore /users collection
  const snap = await db.collection('users').get();
  snap.forEach((docSnap) => {
    const data = docSnap.data() || {};
    upsert(data.email, data.displayName, 'firestore');
  });

  // 2. Query Firebase Authentication users (paginated)
  let nextPageToken;
  do {
    const listResult = await auth.listUsers(1000, nextPageToken);
    for (const userRecord of listResult.users) {
      if (userRecord.disabled) continue;
      upsert(userRecord.email, userRecord.displayName, 'auth');
    }
    nextPageToken = listResult.pageToken;
  } while (nextPageToken);

  return Array.from(recipients.values());
}

function createTransporter() {
  const user = (process.env.GMAIL_USER || '').trim();
  const pass = (process.env.GMAIL_PASS || '').trim();

  if (!user || !pass) {
    throw new Error(
      'Missing GMAIL_USER or GMAIL_PASS in environment / .env file. Set your Gmail address and App Password before sending.'
    );
  }

  return {
    fromUser: user,
    transporter: nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    }),
  };
}

function getCidAttachments() {
  for (const [label, filePath] of Object.entries(ASSET_PATHS)) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing required email attachment (${label}): ${filePath}`);
    }
  }

  return [
    {
      filename: 'logo.png',
      path: ASSET_PATHS.logo,
      cid: 'cinema-logo',
    },
    {
      filename: 'app-friends-suggestions.jpg',
      path: ASSET_PATHS.friendsBanner,
      cid: 'cinema-friends-suggestions',
    },
    {
      filename: 'app-pick-matcher-v2.jpg',
      path: ASSET_PATHS.matcherBanner,
      cid: 'cinema-pick-matcher',
    },
    {
      filename: 'app-cast-next-v2.jpg',
      path: ASSET_PATHS.castNextBanner,
      cid: 'cinema-cast-next',
    },
  ];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function printHelp() {
  console.log(`
Cinema Email Broadcast CLI

Usage:
  node scripts/broadcast-email.mjs --preview              Generate standalone browser preview (scripts/preview-broadcast.html)
  node scripts/broadcast-email.mjs --dry-run              List all users from Firestore + Firebase Auth without sending
  node scripts/broadcast-email.mjs --test <email>         Send a single test email with inline images
  node scripts/broadcast-email.mjs --send [--yes]         Broadcast to all registered Firebase users

Options:
  --subject "..."   Override email subject line
  --name "..."      Sample recipient name for --preview / --test
`);
}

async function main() {
  loadEnvFiles();
  const args = parseArgs(process.argv.slice(2));

  if (args.mode === 'help') {
    printHelp();
    return;
  }

  const appUrl = process.env.BROADCAST_APP_URL || 'https://cinema-three-alpha.vercel.app';
  const downloadUrl =
    process.env.BROADCAST_DOWNLOAD_URL || 'https://github.com/purimsq/Cinema/releases/tag/1.0.1';

  if (args.mode === 'preview') {
    const html = generateBroadcastEmailHtml({
      recipientName: args.previewName,
      recipientEmail: process.env.GMAIL_USER || 'member@cinema.app',
      subject: args.subject,
      appUrl,
      downloadUrl,
      assets: {
        logoSrc: fileToDataUri(ASSET_PATHS.logo, 'image/png'),
        friendsBannerSrc: fileToDataUri(ASSET_PATHS.friendsBanner, 'image/jpeg'),
        matcherBannerSrc: fileToDataUri(ASSET_PATHS.matcherBanner, 'image/jpeg'),
        castNextBannerSrc: fileToDataUri(ASSET_PATHS.castNextBanner, 'image/jpeg'),
      },
    });

    const outPath = path.join(__dirname, 'preview-broadcast.html');
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(`[Broadcast Preview] Generated standalone preview at:\n  ${outPath}`);
    return;
  }

  if (args.mode === 'dry-run') {
    const users = await fetchRegisteredUsers();
    console.log(`\n[Broadcast Dry-Run] Found ${users.length} unique registered recipient(s):\n`);
    users.forEach((u, idx) => {
      console.log(`  ${String(idx + 1).padStart(3, ' ')}. ${u.email} (${u.name}) [${u.sources.join('+')}]`);
    });
    console.log('\nNo emails were sent.');
    return;
  }

  if (args.mode === 'test') {
    if (!args.testEmail || !args.testEmail.includes('@')) {
      throw new Error('Provide a valid email address: --test you@example.com');
    }
    const { fromUser, transporter } = createTransporter();
    const html = generateBroadcastEmailHtml({
      recipientName: args.previewName,
      recipientEmail: args.testEmail,
      subject: args.subject,
      appUrl,
      downloadUrl,
    });

    await transporter.sendMail({
      from: `"Cinema Streaming" <${fromUser}>`,
      to: args.testEmail,
      subject: `[TEST] ${args.subject}`,
      html,
      attachments: getCidAttachments(),
    });
    console.log(`[Broadcast Test] Sent test email to ${args.testEmail}`);
    return;
  }

  if (args.mode === 'send') {
    const users = await fetchRegisteredUsers();
    if (users.length === 0) {
      console.log('[Broadcast] No registered recipients found in Firestore or Firebase Auth.');
      return;
    }

    const { fromUser, transporter } = createTransporter();
    const attachments = getCidAttachments();

    console.log(`[Broadcast] Preparing to email ${users.length} recipient(s) from ${fromUser}`);
    console.log(`[Broadcast] Subject: "${args.subject}"`);

    if (!args.yes) {
      console.log('[Broadcast] Starting in 4 seconds... (Press Ctrl+C to abort, or pass --yes)');
      await sleep(4000);
    }

    let sent = 0;
    let failed = 0;

    for (let i = 0; i < users.length; i++) {
      const recipient = users[i];
      const html = generateBroadcastEmailHtml({
        recipientName: recipient.name,
        recipientEmail: recipient.email,
        subject: args.subject,
        appUrl,
        downloadUrl,
      });

      try {
        await transporter.sendMail({
          from: `"Cinema Streaming" <${fromUser}>`,
          to: recipient.email,
          subject: args.subject,
          html,
          attachments,
        });
        sent++;
        console.log(`  [${i + 1}/${users.length}] SENT   -> ${recipient.email}`);
      } catch (err) {
        failed++;
        console.error(`  [${i + 1}/${users.length}] FAILED -> ${recipient.email}: ${err?.message || err}`);
      }

      if (i < users.length - 1) {
        await sleep(650);
      }
    }

    console.log(`\n[Broadcast Complete] Sent: ${sent}, Failed: ${failed}`);
  }
}

main().catch((err) => {
  console.error('\n[Broadcast Error]', err?.message || err);
  process.exit(1);
});

