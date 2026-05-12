import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type LinkRapido = {
  id: string;
  nome: string;
  url: string;
  icone_emoji: string;
  categoria: string;
  sort_order: number;
};

export function useLinksRapidos() {
  const [items, setItems] = useState<LinkRapido[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setItems([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("links_rapidos")
      .select("id, nome, url, icone_emoji, categoria, sort_order")
      .order("categoria", { ascending: true })
      .order("sort_order", { ascending: true });
    if (!error) setItems((data ?? []) as LinkRapido[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel("links-rapidos-feed")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "links_rapidos" },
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
  }, []);

  return { items, loading, reload: load };
}
