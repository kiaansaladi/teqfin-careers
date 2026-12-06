"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";

const AuthContext = createContext({
  ready: false,
  configured: false,
  user: null,
  profile: null,
  isTeam: false,
  isStaff: false,
  isAdmin: false,
  signOut: async () => {},
  refreshProfile: () => {},
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionReady, setSessionReady] = useState(!supabase);
  // The account id whose profile has been loaded (null = none yet).
  const [profileFor, setProfileFor] = useState(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  const [profileVersion, setProfileVersion] = useState(0);
  const refreshProfile = useCallback(() => setProfileVersion((v) => v + 1), []);

  useEffect(() => {
    if (!supabase || !userId) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    supabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.error("Could not load profile:", error.message);
        setProfile(data || null);
        setProfileFor(userId);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, profileVersion]);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
  }, []);

  const role = profile?.role;
  const value = {
    // Ready once we know who is signed in and (if anyone) their role.
    ready: sessionReady && (!userId || profileFor === userId),
    configured: !!supabase,
    user: session?.user || null,
    profile,
    // isTeam: can open the team dashboard (helpdesk is view-only).
    isTeam: role === "helpdesk" || role === "staff" || role === "admin",
    // isStaff: can add, edit and delete jobs and change applications.
    isStaff: role === "staff" || role === "admin",
    isAdmin: role === "admin",
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
