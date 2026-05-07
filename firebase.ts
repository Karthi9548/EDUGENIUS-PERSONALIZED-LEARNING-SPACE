import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

const firebaseConfig = {
  "apiKey": "AIzaSyDGYyFqBqjlASVzUt3eFstCGpP_kJm_EUY",
  "authDomain": "learning-ce12e.firebaseapp.com",
  "projectId": "learning-ce12e",
  "storageBucket": "learning-ce12e.firebasestorage.app",
  "messagingSenderId": "65235015145",
  "appId": "1:65235015145:web:f793bf5b4ef0f66fc86778",
  "firestoreDatabaseId": "(default)"
};

// Simple check for placeholders
const isConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY";

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId === "(default)" ? undefined : firebaseConfig.firestoreDatabaseId);

// Validate connection if configured
if (isConfigured) {
  const testConnection = async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  };
  testConnection();
}

export { isConfigured };
