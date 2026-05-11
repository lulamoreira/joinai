import { useEffect, useState } from "react";

export type CalendarMode = "calendario" | "folhinha";
const KEY = "hub:agenda_view_mode";

function read(): CalendarMode {
  if (typeof window === "undefined") return "calendario";
  const v = window.localStorage.getItem(KEY);
  return v === "folhinha" ? "folhinha" : "calendario";
}

export function useCalendarMode() {
  const [mode, setMode] = useState<CalendarMode>(read);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setMode(read());
    };
    const onCustom = () => setMode(read());
    window.addEventListener("storage", onStorage);
    window.addEventListener("hub:calendar-mode-changed", onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("hub:calendar-mode-changed", onCustom);
    };
  }, []);

  function update(next: CalendarMode) {
    window.localStorage.setItem(KEY, next);
    setMode(next);
    window.dispatchEvent(new Event("hub:calendar-mode-changed"));
  }

  return { mode, setMode: update };
}