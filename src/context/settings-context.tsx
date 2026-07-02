"use client"

import * as React from "react"
import { useToast } from "@/hooks/use-toast"
import { INITIAL_DEPARTMENTS, INITIAL_ROLES, INITIAL_STATUSES } from "@/lib/mock-data"
import { useAuth } from "@/hooks/useAuth"

type SettingsType = {
  departments: string[];
  statuses: string[];
  roles: string[];
  hostels: string[];
  priorities: string[];
};

interface SettingsContextType {
  settings: SettingsType;
  loading: boolean;
  addSetting: (type: keyof SettingsType, value: string) => Promise<void>;
  updateSetting: (type: keyof SettingsType, oldValue: string, newValue: string) => Promise<void>;
  deleteSetting: (type: keyof SettingsType, value: string) => Promise<void>;
  seedDatabase: () => Promise<void>;
}

const SettingsContext = React.createContext<SettingsContextType | undefined>(undefined);

const initialSettings: SettingsType = {
  departments: INITIAL_DEPARTMENTS,
  statuses: INITIAL_STATUSES,
  roles: INITIAL_ROLES,
  hostels: ["Hostel A", "Hostel B", "Hostel C", "Hostel D"],
  priorities: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
};

async function fetchSettings() {
  const response = await fetch("/api/settings", { credentials: "include" });
  if (!response.ok) {
    throw new Error("Failed to load settings");
  }
  return response.json();
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<SettingsType>(initialSettings);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const { user, isAnonymous, loading: authLoading, isAdmin } = useAuth();

  const refreshSettings = React.useCallback(async () => {
    if (!user || isAnonymous) {
      setSettings(initialSettings);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const result = await fetchSettings();
      setSettings({ ...initialSettings, ...result.settings });
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast({ title: "Could not load settings", description: "Loading default settings as a fallback.", variant: "destructive" });
      setSettings(initialSettings);
    } finally {
      setLoading(false);
    }
  }, [toast, user, isAnonymous]);

  React.useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }

    void refreshSettings();
  }, [authLoading, refreshSettings]);

  const updateServerSettings = async (method: "POST" | "PUT" | "DELETE", body: unknown) => {
    const response = await fetch("/api/settings", {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || "Could not save settings");
    }
  };

  const addSetting = async (type: keyof SettingsType, value: string) => {
    if (!isAdmin) {
      toast({ title: "Access Denied", description: "Only administrators can modify settings.", variant: "destructive" });
      return;
    }
    await updateServerSettings("POST", { type, value });
    await refreshSettings();
  };

  const updateSetting = async (type: keyof SettingsType, oldValue: string, newValue: string) => {
    if (!isAdmin) {
      toast({ title: "Access Denied", description: "Only administrators can modify settings.", variant: "destructive" });
      return;
    }
    await updateServerSettings("PUT", { type, oldValue, newValue });
    await refreshSettings();
  };

  const deleteSetting = async (type: keyof SettingsType, value: string) => {
    if (!isAdmin) {
      toast({ title: "Access Denied", description: "Only administrators can modify settings.", variant: "destructive" });
      return;
    }
    await updateServerSettings("DELETE", { type, value });
    await refreshSettings();
  };

  const seedDatabase = async () => {
    if (!isAdmin) {
      toast({ title: "Access Denied", description: "Only administrators can seed the database.", variant: "destructive" });
      return;
    }
    const response = await fetch("/api/settings/seed", {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || "Could not seed the database.");
    }
    await refreshSettings();
  };

  const value = { settings, loading, addSetting, updateSetting, deleteSetting, seedDatabase };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettingsContext() {
  const context = React.useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettingsContext must be used within a SettingsProvider");
  }
  return context;
}
