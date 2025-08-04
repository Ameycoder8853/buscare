
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: "buscare",
  appId: "1:945925422748:web:6e7d4a3f4b35e97b9c7759",
  storageBucket: "buscare.appspot.com",
  apiKey: "AIzaSyC8mG8_4VkVAJ1qDY75_dl9N8M6bjNfqG8",
  authDomain: "buscare.firebaseapp.com",
  messagingSenderId: "945925422748",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
