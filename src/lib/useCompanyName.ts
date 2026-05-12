import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useCompanyName() {
  const [name, setName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) { setName(""); setLoading(false); return; }
    const { data } = await supabase
      .from("profiles")
      .select("company")
      .eq("user_id", uid)
      .maybeSingle();
    setName(((data?.company as string | null) ?? "").trim());
    setLoading(false);
  }

  useEffect(() => {
    load();
    let ch: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (pollId) return;
      pollId = setInterval(() => load(), 30000);
    };
    try {
      ch = supabase
        .channel("my-profile-company-feed")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "profiles" },
          () => load(),
        )
        .subscribe((status) => {
          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            startPolling();
          }
        });
    } catch {
      startPolling();
    }
    return () => {
      if (ch) try { supabase.removeChannel(ch); } catch { /* noop */ }
      if (pollId) clearInterval(pollId);
    };
  }, []);

  async function save(next: string) {
    const v = next.trim();
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) return false;
    const { error } = await supabase
      .from("profiles")
      .update({ company: v || null })
      .eq("user_id", uid);
    if (!error) setName(v);
    return !error;
  }

  return { name, loading, save, reload: load };
}
