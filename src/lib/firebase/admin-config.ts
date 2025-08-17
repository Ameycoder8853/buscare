
import admin from 'firebase-admin';

// This file is only intended to be used on the server side.

let adminApp: admin.app.App;

try {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
    : null;

  if (serviceAccount) {
    adminApp =
      admin.apps.length > 0
        ? admin.app()
        : admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
          });
  } else {
    console.warn("Firebase Admin SDK service account key is not set. Server-side Firebase features like sending verification emails will not work. Please set FIREBASE_SERVICE_ACCOUNT_KEY in your .env file.");
  }
} catch (error: any) {
    console.error("Error initializing Firebase Admin SDK:", error.message);
}


// @ts-ignore
export { adminApp };
