import type { ComponentProps } from "react";
import { CalendarDayButton } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { categoriaData, getDataCalendario } from "./holidays";
import { ymd } from "./utils";

export function HolidayCalendarDayButton(props: ComponentProps<typeof CalendarDayButton>) {
  const data = getDataCalendario(ymd(props.day.date));
  const label = data ? `${categoriaData(data)} · ${data.nome}${data.periodo ? ` · ${data.periodo}` : ""}` : null;
  return (
    <CalendarDayButton
      {...props}
      title={label ?? props.title}
      aria-label={label ? `${props["aria-label"] ?? props.day.date.toLocaleDateString("pt-BR")} · ${label}` : props["aria-label"]}
      className={cn(props.className, data && "font-bold ring-1 ring-inset ring-holiday-border", data?.tipo === "facultativo" && "border border-dashed border-holiday-border")}
    />
  );
}