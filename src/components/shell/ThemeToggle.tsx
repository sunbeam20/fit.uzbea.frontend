"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { readThemeChoice, saveThemeChoice, type ThemeChoice } from "@/lib/theme";
import { Button } from "@/components/ui";

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<ThemeChoice, string> = { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" };

/** Cycles system → light → dark. The choice is remembered in this browser. */
export function ThemeToggle({ className }: { className?: string }) {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    setChoice(readThemeChoice());
    // Follow OS changes while on "system".
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => readThemeChoice() === "system" && saveThemeChoice("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const Icon = choice === "dark" ? Moon : choice === "light" ? Sun : Monitor;
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label={`${LABEL[choice]}. Switch theme`}
      title={LABEL[choice]}
      onClick={() => {
        const next = NEXT[choice];
        setChoice(next);
        saveThemeChoice(next);
      }}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}
