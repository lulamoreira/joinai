import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useRealtimeTable } from "@/lib/useRealtimeTable";

export type PersonalLink = {
  id: string;
  user_id: string;
  nome: string;
  url: string;
  icone_emoji: string;
  categoria: string;
  sort_order: number;
  descricao: string;
  icon_base64: string | null;
};

export function usePersonalLinks() {
  const { user } = useAuth();
  const [items, setItems] = useState<PersonalLink[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) { setItems([]); setLoading(false); return; }
    const { data, error } = await supabase
      .from("personal_links")
      .select("id, user_id, nome, url, icone_emoji, categoria, sort_order, descricao, icon_base64")
      .eq("user_id", user.id)
      .order("categoria", { ascending: true })
      .order("sort_order", { ascending: true });
    if (!error) setItems((data ?? []) as PersonalLink[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  useRealtimeTable("personal_links", load, { enabled: !!user });

  return { items, loading, reload: load };
}
