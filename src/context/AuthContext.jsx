import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile as updateAuthProfile
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured, googleProvider } from "../firebase/config";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseConfigured) { setLoading(false); return undefined; }
    return onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (!firebaseUser) { setUser(null); return; }
        const snapshot = await getDoc(doc(db, "users", firebaseUser.uid));
        if (!snapshot.exists()) {
          setUser(null);
          return;
        }
        const profile = snapshot.data();
        if (profile.role !== "student" && profile.role !== "admin") {
          setUser(null);
          return;
        }
        setUser({ uid: firebaseUser.uid, ...profile, email: firebaseUser.email });
      } catch (error) {
        console.error("Could not load the account profile.", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const value = useMemo(() => ({
    user, loading, firebaseConfigured,
    login: async (email, password) => {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const profile = await getDoc(doc(db, "users", credential.user.uid));
      if (!profile.exists()) throw new Error("Your account profile is missing. Contact your administrator.");
      const data = profile.data();
      if (data.role !== "student" && data.role !== "admin") throw new Error("This account does not have a valid access role.");
      const signedInUser = { uid: credential.user.uid, ...data, email: credential.user.email };
      setUser(signedInUser);
      return signedInUser;
    },
    signup: async ({ name, email, password, grade }) => {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateAuthProfile(credential.user, { displayName: name });
      const profile = {
        name, email, grade: Number(grade), role: "student", photoURL: "",
        fatherName: "", fatherProfession: "", caste: "", city: "",
        nationality: "Pakistani", contactNumber: "", school: "", createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", credential.user.uid), profile);
      setUser({ uid: credential.user.uid, ...profile });
      return profile;
    },
    loginWithGoogle: async (grade = 1) => {
      const credential = await signInWithPopup(auth, googleProvider);
      const reference = doc(db, "users", credential.user.uid);
      const snapshot = await getDoc(reference);
      if (!snapshot.exists()) {
        const profile = {
          name: credential.user.displayName || "Learner", email: credential.user.email,
          grade: Number(grade), role: "student", photoURL: credential.user.photoURL || "",
          fatherName: "", fatherProfession: "", caste: "", city: "",
          nationality: "Pakistani", contactNumber: "", school: "", createdAt: serverTimestamp()
        };
        await setDoc(reference, profile);
        setUser({ uid: credential.user.uid, ...profile });
      } else {
        const profile = snapshot.data();
        if (profile.role !== "student" && profile.role !== "admin") {
          throw new Error("This account does not have a valid access role.");
        }
        setUser({ uid: credential.user.uid, ...profile, email: credential.user.email });
      }
    },
    logout: () => signOut(auth),
    updateProfile: async (updates) => {
      const safeUpdates = {
        name: updates.name.trim(),
        grade: Number(updates.grade),
        photoURL: updates.photoURL || "",
        fatherName: updates.fatherName.trim(),
        fatherProfession: updates.fatherProfession.trim(),
        caste: updates.caste.trim(),
        city: updates.city.trim(),
        nationality: updates.nationality.trim(),
        contactNumber: updates.contactNumber.trim(),
        school: updates.school.trim()
      };
      await updateDoc(doc(db, "users", user.uid), safeUpdates);
      if (updates.name !== user.name) await updateAuthProfile(auth.currentUser, { displayName: updates.name });
      setUser((current) => ({ ...current, ...safeUpdates }));
    },
    updateProfilePhoto: async (photoURL) => {
      await updateDoc(doc(db, "users", user.uid), { photoURL });
      setUser((current) => ({ ...current, photoURL }));
    },
    resetPassword: (email) => sendPasswordResetEmail(auth, email)
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
