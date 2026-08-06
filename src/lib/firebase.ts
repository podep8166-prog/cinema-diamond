import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDVqBKBQ6DsI_tKfqHLL6RLGFtny9GSibY",
  authDomain: "cinema-diamond.firebaseapp.com",
  projectId: "cinema-diamond",
  storageBucket: "cinema-diamond.firebasestorage.app",
  messagingSenderId: "157948446210",
  appId: "1:157948446210:web:33f25cdc4ef4e743b9491b",
  measurementId: "G-WQ3LXD5H7X"
};

// Initialize Firebase securely for SSR and Client-side
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Core Services
const auth = getAuth(app);
const db = getFirestore(app);

// Initialize Analytics conditionally (Client-side only)
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch((error) => {
    console.error("Firebase Analytics Support Error: ", error);
  });
}

export { app, auth, db, analytics };
