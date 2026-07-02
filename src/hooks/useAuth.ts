"use client"

import { useEffect, useState, useCallback, useRef } from "react"

export interface AppUser {
  uid: string
  email: string
  displayName?: string | null
}

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  isAnonymous: boolean;
  isAdmin: boolean;
  isCOW: boolean;
  role: string | null;
  isStudent: boolean;
  isSupervisor: boolean;
  isTeamMember: boolean;
  isHostelOffice: boolean;
  adminLoading: boolean;
  employeeName: string | null;
}

const defaultAuthState: AuthState = {
  user: null,
  loading: true,
  isAnonymous: true,
  isAdmin: false,
  isCOW: false,
  role: null,
  isStudent: false,
  isSupervisor: false,
  isTeamMember: false,
  isHostelOffice: false,
  adminLoading: true,
  employeeName: null,
};

async function fetchSessionUser() {
  const response = await fetch("/api/auth/me", { credentials: "include" });
  if (!response.ok) {
    return null;
  }
  const result = await response.json();
  return result.user || null;
}

export function useAuth(): AuthState {
  const [authState, setAuthState] = useState<AuthState>(defaultAuthState);
  const mounted = useRef(true);

  const refreshUserStatus = useCallback(async () => {
    const sessionUser = await fetchSessionUser();
    if (!mounted.current) return;

    if (!sessionUser) {
      setAuthState({
        user: null,
        loading: false,
        isAnonymous: true,
        isAdmin: false,
        isCOW: false,
        role: null,
        isStudent: false,
        isSupervisor: false,
        isTeamMember: false,
        isHostelOffice: false,
        adminLoading: false,
        employeeName: null,
      });
      return;
    }

    const role = sessionUser.role || null;
    const isAdmin = Boolean(sessionUser.isAdmin || role === "admin");
    const isHostelOffice = role === "hostel_office";
    const isCOW = isHostelOffice;
    setAuthState({
      user: {
        uid: sessionUser.id,
        email: sessionUser.email,
        displayName: sessionUser.name,
      },
      loading: false,
      isAnonymous: false,
      isAdmin,
      isCOW,
      role,
      isStudent: role === "student",
      isSupervisor: role === "supervisor",
      isTeamMember: role === "team_member",
      isHostelOffice,
      employeeName: sessionUser.name,
      adminLoading: false,
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    refreshUserStatus();
    return () => {
      mounted.current = false;
    };
  }, [refreshUserStatus]);

  useEffect(() => {
    (window as any).refreshUserStatus = refreshUserStatus;
  }, [refreshUserStatus]);

  return authState;
}
