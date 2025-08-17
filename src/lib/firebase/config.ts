
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, sendEmailVerification } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

// Add a check for the project ID and API Key to provide a better error message.
if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.warn("Firebase project ID or API Key is not set in your environment variables. The application may not connect to Firebase correctly. Please check your .env file and restart your server.");
}


const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const sendVerification = async () => {
    const user = auth.currentUser;
    if (user) {
        await sendEmailVerification(user);
    }
}

export { app, auth, db, storage, sendVerification };

    
