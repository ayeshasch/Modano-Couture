"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-api-key",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "demo-modano.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-modano",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:0:web:modano-demo",
};

export function getFirebaseApp() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

let authInstance: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth {
  if (typeof window === "undefined") {
    throw new Error("Firebase Auth is only available in the browser.");
  }
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  if (
    !emulatorConnected &&
    process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATOR === "true"
  ) {
    const host =
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
    connectAuthEmulator(authInstance, `http://${host}`, {
      disableWarnings: true,
    });
    emulatorConnected = true;
  }
  return authInstance;
}
