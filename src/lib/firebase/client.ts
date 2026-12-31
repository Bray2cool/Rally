import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

// Next.js inlines these explicit public environment references at build time.
// This is web app configuration, never an Admin SDK/service-account credential.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(config).every(Boolean);

function initializeClient() {
  if (typeof window === "undefined")
    throw new Error("Firebase runs in the browser.");
  if (!firebaseConfigured)
    throw new Error(
      "Firebase configuration is missing. Follow docs/FIREBASE_SETUP.md.",
    );
  const app =
    getApps().find((app) => app.name === "rally") ??
    initializeApp(config, "rally");
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
    if (
      !config.projectId?.startsWith("demo-") ||
      !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
    ) {
      throw new Error(
        "Emulator mode requires a demo- project ID and a localhost URL.",
      );
    }
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return { auth, db };
}

const globalClient = globalThis as typeof globalThis & {
  __rallyFirebaseClient?: ReturnType<typeof initializeClient>;
};
export function getFirebase() {
  globalClient.__rallyFirebaseClient ??= initializeClient();
  return globalClient.__rallyFirebaseClient;
}
