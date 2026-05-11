import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useCompanyName() {
  const [name, setName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "company_name")
      .maybeSingle();
    setName((data?.value ?? "").trim());
    setLoading(false);
  }

  useEffect(() => {
    load();
    let ch: ReturnType<typeof supabase.channel> | null = null;
    try {
      ch = supabase
        .channel("app-settings-feed")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "app_settings" },
          () => load(),
        )
        .subscribe();
    } catch {
      /* noop */
    }
    return () => {
      if (ch) try { supabase.removeChannel(ch); } catch { /* noop */ }
    };
  }, []);

  async function save(next: string) {
    const v = next.trim();
    const { error } = await supabase
      .from("app_settings")
      .upsert({ key: "company_name", value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (!error) setName(v);
    return !error;
  }

  return { name, loading, save, reload: load };
}
