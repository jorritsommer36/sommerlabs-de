"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, getSettings, setSettings, subscribeSettings, type Settings } from ".";

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const settings = useSyncExternalStore(subscribeSettings, getSettings, () => DEFAULT_SETTINGS);
  return [settings, setSettings];
}
