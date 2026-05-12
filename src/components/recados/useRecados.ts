import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type Recado = {
  id: string;
  de_email: string;
  de_nome: string | null;
  para_user_id: string;
  para_email: string;
  conteudo: string;
  resposta_de: string | null;
  lido_em: string | null;
  created_at: string;
};

export function useRecados() {
  const { user } = useAuth();
  const [items, setItems] = useState<Recado[]>([]);
  const [sent, setSent] = useState<Recado[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    const [recRes, sentRes] = await Promise.all([
      supabase
        .from("recados")
        .select("*")
        .eq("para_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
      user.email
        ? supabase
            .from("recados")
            .select("*")
            .eq("de_email", user.email)
            .order("created_at", { ascending: false })
            .limit(100)
        : Promise.resolve({ data: [] as unknown[] } as { data: unknown[] }),
    ]);
    setItems(((recRes.data ?? []) as unknown) as Recado[]);
    setSent(((sentRes.data ?? []) as unknown) as Recado[]);
    setLoading(false);
  }

  useEffect(() => {
    if (!user) return;
    load();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let sentChannel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`recados-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "recados",
            filter: `para_user_id=eq.${user.id}`,
          },
          () => load(),
        )
        .subscribe();
      if (user.email) {
        sentChannel = supabase
          .channel(`recados-sent-${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "recados",
              filter: `de_email=eq.${user.email}`,
            },
            () => load(),
          )
          .subscribe();
      }
    } catch {
      /* noop */
    }
    return () => {
      for (const ch of [channel, sentChannel]) {
        if (ch) {
          try {
            supabase.removeChannel(ch);
          } catch {
            /* noop */
          }
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function marcarLido(id: string) {
    await supabase
      .from("recados")
      .update({ lido_em: new Date().toISOString() })
      .eq("id", id);
  }

  return { items, sent, loading, reload: load, marcarLido };
}

export async function enviarRecado(payload: {
  de_email: string;
  de_nome: string | null;
  para_user_id: string;
  para_email: string;
  conteudo: string;
  resposta_de?: string | null;
}) {
  return supabase.from("recados").insert(payload as never);
}