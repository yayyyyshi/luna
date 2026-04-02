import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDKvZ0ly1xY8LCN4NUdoa4YY0uCdPP046g",
  authDomain: "luma-app-4c03c.firebaseapp.com",
  databaseURL: "https://luma-app-4c03c-default-rtdb.firebaseio.com",
  projectId: "luma-app-4c03c",
  storageBucket: "luma-app-4c03c.firebasestorage.app",
  messagingSenderId: "20340036965",
  appId: "1:20340036965:web:3519ff557120d534613d8c",
  measurementId: "G-QCRN0BKPTZ"
};
//const firebaseConfig = {
  //apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  //authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  //projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  //storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  //messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  //appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
//};

const isClient = typeof window !== "undefined";
const app = isClient ? (!getApps().length ? initializeApp(firebaseConfig) : getApp()) : null;

export const auth = isClient && app ? getAuth(app) : null;
export const provider = new GoogleAuthProvider();
export const db = isClient && app ? getFirestore(app) : null;
export const storage = isClient && app ? getStorage(app) : null;
