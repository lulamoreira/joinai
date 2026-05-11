import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Comunicado = {
  id: string;
  titulo: string;
  conteudo: string;
  criado_por: string;
  fixado: boolean;
  created_at: string;
};

export function useComunicados() {
  const [items, setItems] = useState<Comunicado[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data, error } = await supabase
      .from("comunicados")
      .select("id, titulo, conteudo, criado_por, fixado, created_at")
      .order("fixado", { ascending: false })
      .order("created_at", { ascending: false });
    if (!error) setItems((data ?? []) as Comunicado[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    try {
      channel = supabase
        .channel("comunicados-feed")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "comunicados" },
          () => load(),
        )
        .subscribe();
    } catch {
      pollId = setInterval(load, 30000);
    }
    if (!channel) pollId = setInterval(load, 30000);
    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      if (pollId) clearInterval(pollId);
    };
  }, []);

  return { items, loading, reload: load };
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} hora${h > 1 ? "s" : ""}`;
  const d = Math.round(h / 24);
  if (d < 30) return `há ${d} dia${d > 1 ? "s" : ""}`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `há ${mo} mês${mo > 1 ? "es" : ""}`;
  const y = Math.round(mo / 12);
  return `há ${y} ano${y > 1 ? "s" : ""}`;
}