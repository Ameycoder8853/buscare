
import admin from 'firebase-admin';

/**
 * @returns A promise that resolves to the initialized Firebase Admin app.
 * Throws an error if the service account key is not available or invalid.
 */
export function getAdminApp(): admin.app.App {
  // If the app is already initialized, return it.
  if (admin.apps.length > 0 && admin.apps[0]) {
    return admin.apps[0];
  }

  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (!serviceAccountString) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT_KEY environment variable is not set. ' +
      'Please add it to your .env file and restart the server.'
    );
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } catch (error: any) {
    throw new Error(
      'Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY. ' +
      'Ensure it is a valid JSON string. ' +
      `Original error: ${error.message}`
    );
  }
}
