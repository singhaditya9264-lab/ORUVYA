import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { getMe, registerProfile } from "../api/authApi";

const AuthContext = createContext(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [profile, setProfile] = useState(null); // { user, vendor }
  const [loading, setLoading] = useState(true);
  const registering = useRef(false);

  const loadProfile = useCallback(async () => {
    const { data } = await getMe();
    setProfile({ user: data.user, vendor: data.vendor });
    return data;
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (registering.current) return; // register() sets the profile itself
      if (!fbUser) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        await loadProfile();
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
  }, [loadProfile]);

  const login = async (email, password) => {
    await signInWithEmailAndPassword(auth, email, password);
    return loadProfile();
  };

  const register = async ({ email, password, name, phone, role, vendor }) => {
    registering.current = true;
    let cred;
    try {
      cred = await createUserWithEmailAndPassword(auth, email, password);
      const { data } = await registerProfile({ name, phone, role, vendor });
      setProfile({ user: data.user, vendor: data.vendor });
      return data;
    } catch (err) {
      // Don't leave a Firebase account without a matching MongoDB profile
      if (cred?.user) await cred.user.delete().catch(() => signOut(auth));
      throw err;
    } finally {
      registering.current = false;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  const value = {
    user: profile?.user || null,
    vendor: profile?.vendor || null,
    loading,
    login,
    register,
    logout,
    resetPassword,
    refresh: loadProfile,
    setVendor: (vendor) => setProfile((p) => (p ? { ...p, vendor } : p)),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
