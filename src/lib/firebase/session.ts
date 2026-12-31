import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirebase } from "./client.ts";

export async function signInToRally() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(getFirebase().auth, provider);
}

export async function signOutOfRally() {
  await signOut(getFirebase().auth);
}

export function explainError(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled. You can try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow popups for Rally and try again.";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed":
    case "auth/invalid-api-key":
      return "Sign-in is not configured for this app yet. Check the Firebase setup guide.";
    case "auth/network-request-failed":
    case "unavailable":
      return "Could not connect. Check your connection and try again.";
    case "permission-denied":
      return "Access was denied. Make sure the Rally Firestore rules are deployed and your account has a verified email.";
    default:
      return code
        ? "The request could not be completed. Refresh and try again."
        : error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";
  }
}
