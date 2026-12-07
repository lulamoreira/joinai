import { cn } from "@/lib/utils";
import { categoriaData, type DataCalendario } from "./holidays";

export interface CalendarDateBannerProps {
  data: DataCalendario | null;
}

export function CalendarDateBanner({ data }: CalendarDateBannerProps) {
  if (!data) return null;
  return (
    <div className={cn("border border-holiday-border bg-holiday text-holiday-foreground rounded-md p-2 text-sm", data.tipo === "facultativo" && "border-dashed")}>
      <div className="text-xs font-semibold">{data.tipo === "feriado" ? "🇧🇷" : "◌"} {categoriaData(data)}</div>
      <div className="font-semibold">{data.nome}</div>
      {data.periodo && <div className="text-xs">{data.periodo}</div>}
      {data.tipo === "facultativo" && <div className="text-xs mt-1">Referência federal; sujeito à portaria anual e às regras da empresa.</div>}
    </div>
  );
}