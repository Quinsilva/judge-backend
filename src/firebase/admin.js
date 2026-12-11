import 'dotenv/config';
import admin from 'firebase-admin';

/**
 * Credentials come from one of two places, in order:
 *
 * 1. The FIREBASE_* environment variables (local development, or a service
 *    account supplied explicitly).
 * 2. The ambient Google credentials the process already runs as. On Cloud Run
 *    that is the Compute Engine default service account, which already has
 *    Firestore access - this is how the deployed revision runs.
 *
 * Falling back instead of throwing matters because the container exits with
 * code 1 if this module throws, and Cloud Run then fails the health check.
 */

const DEFAULT_STORAGE_BUCKET = 'unititledrun.firebasestorage.app';

const projectId = process.env.FIREBASE_PROJECT_ID || '';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || '';
const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

const hasServiceAccount = Boolean(projectId && clientEmail && privateKey);

const storageBucket =
  process.env.FIREBASE_STORAGE_BUCKET || DEFAULT_STORAGE_BUCKET;

if (!admin.apps.length) {
  const options = { storageBucket };

  if (hasServiceAccount) {
    options.credential = admin.credential.cert({
      projectId,
      clientEmail,
      privateKey
    });
  } else {
    // applicationDefault() resolves to the attached service account on Cloud
    // Run and to GOOGLE_APPLICATION_CREDENTIALS locally.
    options.credential = admin.credential.applicationDefault();
    options.projectId = projectId || undefined;
  }

  admin.initializeApp(options);
}

const firestore = admin.firestore();
const storage = admin.storage().bucket(storageBucket);

export { admin, firestore, storage, hasServiceAccount, storageBucket };
export default admin;
