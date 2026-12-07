import type { ComponentProps } from "react";
import { CalendarDayButton } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { getFeriado } from "./holidays";
import { ymd } from "./utils";

export function HolidayCalendarDayButton(props: ComponentProps<typeof CalendarDayButton>) {
  const feriado = getFeriado(ymd(props.day.date));
  return (
    <CalendarDayButton
      {...props}
      title={feriado ? `Feriado nacional · ${feriado}` : props.title}
      aria-label={feriado ? `${props["aria-label"] ?? props.day.date.toLocaleDateString("pt-BR")} · Feriado nacional: ${feriado}` : props["aria-label"]}
      className={cn(props.className, feriado && "font-bold ring-1 ring-inset ring-holiday-border")}
    />
  );
}