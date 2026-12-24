import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const PRESET_FILESTEMS = [
  { id: 'kawaii-kitty', stem: 'kawaii-kitty' },
  { id: 'kawaii-bunny', stem: 'kawaii-bunny' },
  { id: 'chibi-sakura', stem: 'chibi-sakura' },
  { id: 'aurora-mystic', stem: 'aurora-mystic' },
  { id: 'luna-nova', stem: 'luna-nova' },
  { id: 'scarlet-neko', stem: 'scarlet-neko' },
  { id: 'valkyrie-prime', stem: 'valkyrie-prime' },
  { id: 'crimson-oni', stem: 'crimson-oni' },
  { id: 'neon-ronin', stem: 'neon-ronin' },
  { id: 'ghost-phantom', stem: 'ghost-phantom' },
  { id: 'mecha-commander', stem: 'mecha-commander' },
  { id: 'cinema-dragon', stem: 'logo' },
];

function toPortableAvatar(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('preset:')) return trimmed;
  const filePart = trimmed.split('?')[0].split('#')[0].split('/').pop() || '';
  const match = PRESET_FILESTEMS.find(
    ({ stem }) => filePart === `${stem}.png` || filePart.startsWith(`${stem}-`)
  );
  if (match) return `preset:${match.id}`;
  return trimmed.length <= 2000 ? trimmed : '';
}

const rootDir = process.cwd();
const keyPath = resolve(rootDir, 'serviceAccountKey.json');

if (!existsSync(keyPath)) {
  console.error('Missing serviceAccountKey.json in project root.');
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
const app = initializeApp({
  credential: cert(serviceAccount),
});

const auth = getAuth(app);
const db = getFirestore(app);

async function backfillDirectory() {
  const userDocsByUid = new Map();
  const usersSnap = await db.collection('users').get();
  for (const docSnap of usersSnap.docs) {
    userDocsByUid.set(docSnap.id, docSnap.data());
  }

  let nextPageToken;
  const authUsers = [];
  do {
    const page = await auth.listUsers(1000, nextPageToken);
    authUsers.push(...page.users);
    nextPageToken = page.pageToken;
  } while (nextPageToken);

  let upserted = 0;
  let skipped = 0;

  for (const authUser of authUsers) {
    if (authUser.disabled || !authUser.email) {
      skipped += 1;
      continue;
    }

    const emailLower = authUser.email.trim().toLowerCase();
    if (!emailLower || authUser.uid.startsWith('usr_')) {
      skipped += 1;
      continue;
    }

    const cloudDoc = userDocsByUid.get(authUser.uid) || {};
    const displayName = String(
      cloudDoc.displayName || authUser.displayName || emailLower.split('@')[0] || 'Cinema Member'
    ).slice(0, 80);

    const rawPhoto = cloudDoc.photoURL || authUser.photoURL || '';
    const photoURL = toPortableAvatar(rawPhoto);

    await db.collection('userDirectory').doc(emailLower).set(
      {
        uid: authUser.uid,
        email: emailLower,
        displayName,
        photoURL,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Keep /users/{uid}.photoURL normalized to portable preset if it held a local file:// path
    if (cloudDoc.photoURL && photoURL && cloudDoc.photoURL !== photoURL) {
      await db.collection('users').doc(authUser.uid).set(
        { photoURL, updatedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }

    upserted += 1;
    console.log(`Synced userDirectory/${emailLower} -> ${displayName} (${photoURL || 'none'})`);
  }

  console.log(`Backfill complete. Upserted: ${upserted}, Skipped: ${skipped}`);
}

backfillDirectory()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Backfill failed:', err);
    process.exit(1);
  });
