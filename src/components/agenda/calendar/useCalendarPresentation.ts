import { useEffect, useState } from "react";
import { addDays, startOfDay, ymd } from "../utils";
import type { CalendarMode } from "../useCalendarMode";
import { monthDays, type CalendarVision } from "./calendarModel";
const VISION_KEY = "hub:calendario_visao";
const FILTER_KEY = "hub:calendario_filtros";
export function useCalendarPresentation(
  open: boolean,
  calendarMode: CalendarMode,
  suspended?: boolean,
) {
  const [vision, setVision] = useState<CalendarVision>("mes");
  const [mine, setMine] = useState(false);
  const [tasks, setTasks] = useState(true);
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [highlight, setHighlight] = useState<string | null>(null);
  const [count, setCount] = useState(30);
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(VISION_KEY);
      setVision(
        saved === "mes" || saved === "semana" || saved === "lista"
          ? saved
          : calendarMode === "folhinha"
            ? "mes"
            : "lista",
      );
      const filters: unknown = JSON.parse(localStorage.getItem(FILTER_KEY) ?? "null");
      if (filters && typeof filters === "object") {
        if ("mine" in filters && typeof filters.mine === "boolean") setMine(filters.mine);
        if ("tasks" in filters && typeof filters.tasks === "boolean") setTasks(filters.tasks);
      }
    } catch {
      /* Storage can be unavailable in private browser modes. */
    }
  }, [open, calendarMode]);
  function changeVision(v: CalendarVision) {
    setVision(v);
    setCount(30);
    const date = v === "lista" ? startOfDay(new Date()) : selected;
    setAnchor(date);
    setSelected(date);
    try {
      localStorage.setItem(VISION_KEY, v);
    } catch {
      /* Keep in-memory choice. */
    }
  }
  function changeFilters(m: boolean, t: boolean) {
    setMine(m);
    setTasks(t);
    try {
      localStorage.setItem(FILTER_KEY, JSON.stringify({ mine: m, tasks: t }));
    } catch {
      /* Keep in-memory filters. */
    }
  }
  function navigate(n: number) {
    setCount(30);
    setHighlight(null);
    const date =
      vision === "mes"
        ? new Date(anchor.getFullYear(), anchor.getMonth() + n, 1)
        : addDays(anchor, n * (vision === "semana" ? 7 : 30));
    setAnchor(date);
    setSelected(date);
  }
  function today() {
    const d = startOfDay(new Date());
    setAnchor(d);
    setSelected(d);
    setCount(30);
    setHighlight(null);
  }
  function select(date: Date, id?: string) {
    setSelected(date);
    setHighlight(id ?? null);
    if (vision === "mes" && !monthDays(anchor).some((d) => ymd(d) === ymd(date))) setAnchor(date);
  }
  useEffect(() => {
    if (!open || suspended) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.closest("input,textarea,select,[contenteditable=true],[role=switch]") ||
          target.closest("[data-calendar-day]"))
      )
        return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        navigate(e.key === "ArrowLeft" ? -1 : 1);
      } else if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        today();
      } else {
        const v = ({ m: "mes", s: "semana", l: "lista" } as const)[
          e.key.toLowerCase() as "m" | "s" | "l"
        ];
        if (v) {
          e.preventDefault();
          changeVision(v);
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, suspended, vision, anchor, selected]);
  return {
    vision,
    mine,
    tasks,
    anchor,
    selected,
    highlight,
    count,
    setCount,
    changeVision,
    changeFilters,
    navigate,
    today,
    select,
  };
}
