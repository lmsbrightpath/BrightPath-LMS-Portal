import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const existingFirebaseConfig = {
  apiKey: "AIzaSyD26txZTQTEMfNh0LNgJ6axDaZhP3T8s8c",
  authDomain: "brightpath-lms-9418e.firebaseapp.com",
  databaseURL: "https://brightpath-lms-9418e-default-rtdb.firebaseio.com",
  projectId: "brightpath-lms-9418e",
  storageBucket: "brightpath-lms-9418e.firebasestorage.app",
  messagingSenderId: "303721945140",
  appId: "1:303721945140:web:d63100399920f0408ed261",
  measurementId: "G-0MTQM8HPWD"
};

const env = import.meta.env;
const envFirebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  databaseURL: env.VITE_FIREBASE_DATABASE_URL?.trim(),
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: env.VITE_FIREBASE_APP_ID?.trim(),
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim()
};
const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
const hasEnvironmentConfig = Object.values(envFirebaseConfig).some(Boolean);
const missingEnvironmentKeys = hasEnvironmentConfig
  ? requiredConfigKeys.filter((key) => !envFirebaseConfig[key])
  : [];
if (missingEnvironmentKeys.length) {
  throw new Error(`Missing Firebase environment variables: ${missingEnvironmentKeys.map((key) =>
    `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`
  ).join(", ")}`);
}

const firebaseConfig = hasEnvironmentConfig
  ? Object.fromEntries(Object.entries(envFirebaseConfig).filter(([, value]) => value))
  : existingFirebaseConfig;

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
export const firebaseConfigured = requiredConfigKeys.every((key) => Boolean(firebaseConfig[key]));
