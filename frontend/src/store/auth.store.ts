"use client";

import { create } from "zustand";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
};

type AuthState = {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
  setUser: (user: User | null) => void;
  clearAuth: () => void;
  endSession: () => Promise<void>;
  setError: (error: string | null) => void;
  init: () => () => void;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  setLocalDisplayName: (name: string) => void;
};

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

const SESSION_ENDED = "Your last sign-in has ended. Please sign in again.";

let unsubscribeAuth: (() => void) | null = null;
let authInitialized = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: "loading",
  error: null,

  setUser: (user) =>
    set({
      user: toAuthUser(user),
      status: user ? "authenticated" : "unauthenticated",
      error: null,
    }),

  clearAuth: () => set({ user: null, status: "unauthenticated", error: null }),

  // The server no longer accepts this sign-in. Firebase must forget it too: it is
  // kept in the browser, and would send the person straight back to the dashboard.
  endSession: async () => {
    try {
      await firebaseSignOut(getFirebaseAuth());
    } finally {
      set({ user: null, status: "unauthenticated", error: SESSION_ENDED });
    }
  },

  setError: (error) => set({ error }),

  init: () => {
    if (authInitialized) {
      return () => {};
    }
    authInitialized = true;
    const auth = getFirebaseAuth();
    unsubscribeAuth = onAuthStateChanged(
      auth,
      (user) => {
        get().setUser(user);
      },
      (error) => {
        set({
          user: null,
          status: "unauthenticated",
          error: error.message,
        });
      },
    );
    return () => {
      if (unsubscribeAuth) {
        unsubscribeAuth();
        unsubscribeAuth = null;
      }
      authInitialized = false;
    };
  },

  signOut: async () => {
    await firebaseSignOut(getFirebaseAuth());
    set({ user: null, status: "unauthenticated", error: null });
  },

  updateDisplayName: async (name: string) => {
    const auth = getFirebaseAuth();
    if (!auth.currentUser) throw new Error("Not signed in.");
    await updateProfile(auth.currentUser, { displayName: name.trim() });
    get().setUser(auth.currentUser);
  },

  setLocalDisplayName: (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((state) => (state.user ? { user: { ...state.user, displayName: trimmed } } : {}));
  },
}));

// The dashboard greets once per sign-in, so signing out makes it greet again.
export const GREETED_KEY = "modano-greeted";
useAuthStore.subscribe((state) => {
  if (state.status === "unauthenticated") sessionStorage.removeItem(GREETED_KEY);
});

export function getUserDisplayName(user: AuthUser | null): string {
  if (!user) return "Member";
  const name = user.displayName?.trim();
  if (name) return name;
  if (user.email) return user.email.split("@")[0];
  return "Member";
}

export function getUserFirstName(user: AuthUser | null): string {
  return getUserDisplayName(user).split(/\s+/)[0] || "Member";
}

export function getUserInitials(user: AuthUser | null): string {
  const name = getUserDisplayName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
