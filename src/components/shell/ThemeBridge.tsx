"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/app/redux";
import { setIsDarkMode } from "@/state";

/**
 * Older pages read state.global.isDarkMode. The theme now lives on <html>
 * (lib/theme); this mirrors it into Redux until those pages are rewritten.
 */
export function ThemeBridge() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => dispatch(setIsDarkMode(root.classList.contains("dark")));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [dispatch]);
  return null;
}
