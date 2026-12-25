import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const STORAGE_KEY = "vit-assistant-theme";

export default function DarkModeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia?.(
      "(prefers-color-scheme: dark)"
    ).matches;

    if (stored === "dark" || (!stored && prefersDark)) {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      window.localStorage.setItem(STORAGE_KEY, "dark");
    } else {
      document.documentElement.classList.remove("dark");
      window.localStorage.setItem(STORAGE_KEY, "light");
    }
  }, [isDark]);

  return (
    <motion.button
      type="button"
      onClick={() => setIsDark((prev) => !prev)}
      className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/80 px-3 py-1.5 text-xs text-purple-800 hover:border-purple-400 hover:text-purple-600 transition-colors dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-primary-500 dark:hover:text-primary-400"
      whileTap={{ scale: 0.96 }}
    >
      <span
        className="inline-flex h-5 w-10 items-center rounded-full bg-slate-200 relative dark:bg-slate-800"
        aria-hidden="true"
      >
        <motion.span
          className="absolute h-4 w-4 rounded-full bg-purple-500 shadow-md dark:bg-primary-500"
          initial={false}
          animate={{ x: isDark ? "16px" : "0px" }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
        />
      </span>
      <span className="hidden sm:inline">
        {isDark ? "Dark mode" : "Light mode"}
      </span>
    </motion.button>
  );
}

