"use client";
import { createContext, useContext } from "react";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/settings";

const Ctx = createContext<StoreSettings>(DEFAULT_SETTINGS);

export function SettingsProvider({ value, children }: { value: StoreSettings; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
