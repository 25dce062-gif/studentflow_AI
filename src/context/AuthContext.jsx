import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sign up with Email & Password
  async function signup(email, password, name) {
    console.log(`🚀 Starting Email/Password Sign-Up for: ${email}`);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log("✅ Auth created successfully. UID:", userCredential.user.uid);
      
      console.log("Creating user profile in Firestore...");
      try {
        // Create user profile in Firestore
        await setDoc(doc(db, "Users", userCredential.user.uid), {
          name: name || '',
          email: email,
          photo: '',
          streak: 0,
          totalStudyHours: 0
        });
        console.log("✅ Firestore profile created successfully.");
      } catch (firestoreError) {
        console.error("❌ Firestore Error during signup:", firestoreError);
        console.warn("⚠️ Sign-up successful but Firestore is unavailable. User profile will not be saved.");
        if (firestoreError.code === 'unavailable') {
          console.warn("🔍 DIAGNOSIS: Firestore 'unavailable' usually means: \n1. Your Firestore Database hasn't been created in the Firebase Console yet. Go to Build -> Firestore Database and click 'Create database'. \n2. You have an Adblocker (like Brave Shields) blocking Firestore network requests. \n3. You are offline.");
        }
      }
      return userCredential;
    } catch (error) {
      console.error("❌ Sign-Up Failed!");
      console.error("Error Code:", error.code);
      console.error("Error Message:", error.message);
      throw error;
    }
  }

  // Login with Email & Password
  async function login(email, password) {
    console.log(`🚀 Starting Email/Password Login for: ${email}`);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log("✅ Login successful. UID:", result.user.uid);
      return result;
    } catch (error) {
      console.error("❌ Login Failed!");
      console.error("Error Code:", error.code);
      console.error("Error Message:", error.message);
      
      if (error.code === 'auth/invalid-credential') {
        console.error("🔍 DIAGNOSIS: auth/invalid-credential. The email or password may be incorrect, or the user does not exist.");
        throw new Error("Invalid email or password. Please try again.");
      }
      throw error;
    }
  }

  // Google Sign In
  async function googleSignIn() {
    const provider = new GoogleAuthProvider();

    try {
      const userCredential = await signInWithPopup(auth, provider);

      console.log("Google Login Success");

      const userRef = doc(db, "Users", userCredential.user.uid);

      try {
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          await setDoc(userRef, {
            name: userCredential.user.displayName,
            email: userCredential.user.email,
            photo: userCredential.user.photoURL,
            streak: 0,
            totalStudyHours: 0
          });
        }
      } catch (firestoreError) {
        console.error("❌ Firestore Error:", firestoreError);
        console.warn("⚠️ Login successful but Firestore is unavailable. Could not fetch or create profile.");
        if (firestoreError.code === 'unavailable') {
          console.warn("🔍 DIAGNOSIS: Firestore 'unavailable' usually means: \n1. Your Firestore Database hasn't been created in the Firebase Console yet. Go to Build -> Firestore Database and click 'Create database'. \n2. You have an Adblocker (like Brave Shields) blocking Firestore network requests. \n3. You are offline.");
        }
      }

      return userCredential;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  // Logout
  function logout() {
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    googleSignIn,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
