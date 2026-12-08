import { useState, useCallback, useEffect } from "react";
import { Settings, DEFAULT_SETTINGS } from "../types";

async function fetchSettings(): Promise<Settings> {
  try {
    const res = await fetch("/api/settings");
    if (!res.ok) throw new Error("Failed to fetch");
    const data = await res.json();
    if (data.settings) {
      return { ...DEFAULT_SETTINGS, ...(data.settings as Partial<Settings>) };
    }
  } catch {
  }
  return DEFAULT_SETTINGS;
}

export function useSettings() {
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings().then((s) => {
      setSettingsState(s);
      setLoading(false);
    });
  }, []);

  const saveSettings = useCallback(async (newSettings: Settings, password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: newSettings, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? "Save failed" };
      }
      setSettingsState(newSettings);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error" };
    }
  }, []);

  const resetSettings = useCallback(async (password: string) => {
    return saveSettings(DEFAULT_SETTINGS, password);
  }, [saveSettings]);

  return { settings, loading, saveSettings, resetSettings };
}
