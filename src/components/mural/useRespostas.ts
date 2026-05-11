import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Resposta = {
  id: string;
  comunicado_id: string;
  autor_email: string;
  conteudo: string;
  created_at: string;
  updated_at: string;
};

export function useRespostas(comunicadoId: string | null) {
  const [items, setItems] = useState<Resposta[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    if (!comunicadoId) {
      setItems([]);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("comunicado_respostas")
      .select("*")
      .eq("comunicado_id", comunicadoId)
      .order("created_at", { ascending: true });
    if (!error) setItems((data ?? []) as Resposta[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    if (!comunicadoId) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`respostas-${comunicadoId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "comunicado_respostas",
            filter: `comunicado_id=eq.${comunicadoId}`,
          },
          () => load(),
        )
        .subscribe();
    } catch {
      /* noop */
    }
    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comunicadoId]);

  return { items, loading, reload: load };
}

export function formatDateTimeBR(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
