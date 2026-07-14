import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";


const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Diagnostic function
export const runFirebaseDiagnostics = () => {
  console.group("🔥 Firebase Diagnostics");
  console.log("Firebase Config Status:");
  
  // Verify environment variables are loaded
  const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const missingKeys = [];
  
  requiredKeys.forEach(key => {
    if (!firebaseConfig[key]) {
      missingKeys.push(key);
    }
  });

  if (missingKeys.length > 0) {
    console.error("❌ MISSING FIREBASE CONFIG KEYS:", missingKeys);
  } else {
    console.log("✅ All required config keys are present.");
  }

  console.log("- Auth Domain:", firebaseConfig.authDomain || "MISSING");
  console.log("- Project ID:", firebaseConfig.projectId || "MISSING");
  console.log("- App ID:", firebaseConfig.appId || "MISSING");
  
  // Partial logging for API key to verify it's the right one without exposing it
  if (firebaseConfig.apiKey) {
    console.log("- API Key Prefix:", firebaseConfig.apiKey.substring(0, 7) + "...");
  } else {
    console.error("- API Key: MISSING");
  }

  console.groupEnd();
};

runFirebaseDiagnostics();

// Initialize Firebase
let app;
try {
  app = initializeApp(firebaseConfig);
  console.log("✅ Firebase initialized successfully.");
} catch (error) {
  console.error("❌ Firebase initialization failed:", error);
}
// Firebase Services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Firestore connectivity diagnostic warning
console.log("🔍 Checking Firestore initialization...");
if (!db) {
  console.error("❌ Failed to initialize Firestore.");
} else {
  console.log("✅ Firestore initialized locally.");
}

export const storage = getStorage(app);

export default app;