import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type Theme = "light" | "dark" | "classic" | "custom";
type CustomColours = { background: string; foreground: string; accent: string };

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  customColours: CustomColours;
  setCustomColours: (colours: CustomColours) => void;
  resetCustomColours: () => void;
  switchable: boolean;
}

const DEFAULT_CUSTOM: CustomColours = { background: "#ffffff", foreground: "#0a0a0a", accent: "#ffc400" };
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readStored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = "classic",
  switchable = true,
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => switchable ? readStored<Theme>("lb-theme", defaultTheme) : defaultTheme);
  const [customColours, setCustomColours] = useState<CustomColours>(() => readStored("lb-theme-custom", DEFAULT_CUSTOM));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.setProperty("--custom-background", customColours.background);
    root.style.setProperty("--custom-foreground", customColours.foreground);
    root.style.setProperty("--custom-accent", customColours.accent);
    if (switchable) {
      localStorage.setItem("lb-theme", theme);
      localStorage.setItem("lb-theme-custom", JSON.stringify(customColours));
    }
  }, [theme, customColours, switchable]);

  const value = useMemo(() => ({
    theme,
    setTheme,
    customColours,
    setCustomColours,
    resetCustomColours: () => setCustomColours(DEFAULT_CUSTOM),
    switchable,
  }), [theme, customColours, switchable]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}

export type { CustomColours, Theme };
