import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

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
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name || '',
          }
        }
      });

      if (error) throw error;
      
      console.log("✅ Auth created successfully. UID:", data.user?.id);
      
      // We don't need to manually create the profile row here if we set up the 
      // PostgreSQL trigger (handle_new_user) in our schema. 
      // But we can verify or handle manual inserts if needed.
      
      return data;
    } catch (error) {
      console.error("❌ Sign-Up Failed!");
      console.error("Error Message:", error.message);
      throw error;
    }
  }

  // Login with Email & Password
  async function login(email, password) {
    console.log(`🚀 Starting Email/Password Login for: ${email}`);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          throw new Error("Invalid email or password. Please try again.");
        }
        throw error;
      }

      console.log("✅ Login successful. UID:", data.user?.id);
      return data;
    } catch (error) {
      console.error("❌ Login Failed!");
      console.error("Error Message:", error.message);
      throw error;
    }
  }

  // Google Sign In
  async function loginWithGoogle() {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/dashboard'
        }
      });

      if (error) throw error;
      
      console.log("Google Login Initiated");
      return data;
    } catch (error) {
      console.error("❌ Google Login Failed:", error);
      throw error;
    }
  }

  // Logout
  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  const saveUserToProfile = async (user) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || '',
          avatar_url: user.user_metadata?.avatar_url || ''
        });
        
      if (error) {
        console.error("Error creating/updating profile:", error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user || null);
      if (session?.user) saveUserToProfile(session.user);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setCurrentUser(session?.user || null);
        if (session?.user) saveUserToProfile(session.user);
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    loginWithGoogle,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
