import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type Visibility = {
  mostrar_agenda: boolean;
  mostrar_mural: boolean;
  mostrar_links: boolean;
  permitir_agenda: boolean;
  permitir_mural: boolean;
  permitir_links: boolean;
};

const DEFAULTS: Visibility = {
  mostrar_agenda: true,
  mostrar_mural: true,
  mostrar_links: true,
  permitir_agenda: true,
  permitir_mural: true,
  permitir_links: true,
};

export function useMyVisibility(): Visibility {
  const { user } = useAuth();
  const [vis, setVis] = useState<Visibility>(DEFAULTS);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      const row = data as
        | (Partial<Visibility> & Record<string, unknown>)
        | null;
      if (!cancelled && row) {
        setVis({
          mostrar_agenda: row.mostrar_agenda ?? true,
          mostrar_mural: row.mostrar_mural ?? true,
          mostrar_links: row.mostrar_links ?? true,
          permitir_agenda: row.permitir_agenda ?? true,
          permitir_mural: row.permitir_mural ?? true,
          permitir_links: row.permitir_links ?? true,
        });
      }
    }
    load();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`profile-vis-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "profiles",
            filter: `user_id=eq.${user.id}`,
          },
          () => load(),
        )
        .subscribe();
    } catch {
      /* noop */
    }
    return () => {
      cancelled = true;
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
    };
  }, [user]);

  return vis;
}
