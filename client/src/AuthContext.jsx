import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  getAdditionalUserInfo,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { api, setAuthTokenGetter } from "./api";
import { TERMS_VERSION } from "./legal";
import { resetPlanCache } from "./hooks/usePlan";

// Records which Terms/Privacy version a new account accepted. Never blocks
// sign-up: if it fails, it's kept in this browser and sent the next time the
// same person opens the app.
const TERMS_KEY = "pp.terms";

async function recordConsent(method, uid) {
  try {
    await api.recordConsent({ termsVersion: TERMS_VERSION, method });
    localStorage.removeItem(TERMS_KEY);
  } catch (err) {
    console.error("Could not record terms acceptance", err);
    try {
      localStorage.setItem(TERMS_KEY, JSON.stringify({ uid, method, terms: TERMS_VERSION }));
    } catch {
      /* storage is off */
    }
  }
}

function resendConsent(uid) {
  try {
    const waiting = JSON.parse(localStorage.getItem(TERMS_KEY));
    if (!uid || waiting?.uid !== uid) return;
    if (waiting.terms === TERMS_VERSION) recordConsent(waiting.method, uid);
    else localStorage.removeItem(TERMS_KEY); // they accepted an earlier text, not this one
  } catch {
    /* storage is off, or not ours */
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Give api.js a way to fetch a fresh ID token for every request without
    // importing React into that plain module.
    setAuthTokenGetter(() => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null)));
    let lastUid;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const uid = firebaseUser?.uid ?? null;
      // A different person (or nobody) is signed in: never show the previous user's plan.
      if (lastUid !== undefined && uid !== lastUid) resetPlanCache();
      lastUid = uid;
      setUser(firebaseUser);
      resendConsent(uid);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = useCallback(
    (email, password) => signInWithEmailAndPassword(auth, email, password),
    []
  );

  const signup = useCallback(async (email, password, name) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    await recordConsent("signup", cred.user.uid);
    return cred;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (getAdditionalUserInfo(cred)?.isNewUser) await recordConsent("google", cred.user.uid);
    return cred;
  }, []);

  const logout = useCallback(() => signOut(auth), []);

  // Returns a fresh Firebase ID token for attaching to API requests. Firebase
  // caches/refreshes automatically; this only forces a network call if the
  // cached token is close to expiry.
  const getToken = useCallback(() => {
    if (!auth.currentUser) return Promise.resolve(null);
    return auth.currentUser.getIdToken();
  }, []);

  const value = { user, loading, login, signup, loginWithGoogle, logout, getToken };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
