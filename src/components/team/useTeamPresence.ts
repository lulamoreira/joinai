import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { UserStatus } from "./status";
import { useHideSuperAdmins } from "@/lib/superAdmin";

export type TeamMember = {
  user_id: string;
  email: string;
  full_name: string | null;
  user_status: UserStatus;
  status_updated_at: string;
  data_nascimento: string | null;
  exibir_aniversario: boolean;
};

/**
 * Loads all approved team profiles + listens to realtime updates on profiles.
 * Falls back to 30s polling if realtime fails.
 */
export function useTeamPresence() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { shouldHideEmail } = useHideSuperAdmins();

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;

    async function load() {
      const { data } = await supabase
        .from("profiles")
        .select(
          "user_id, email, full_name, user_status, status_updated_at, data_nascimento, exibir_aniversario, status",
        )
        .eq("status", "approved")
        .order("full_name", { ascending: true, nullsFirst: false });
      if (!active) return;
      setMembers(((data ?? []) as any[]).map((p) => ({
        user_id: p.user_id,
        email: p.email,
        full_name: p.full_name,
        user_status: (p.user_status ?? "disponivel") as UserStatus,
        status_updated_at: p.status_updated_at,
        data_nascimento: p.data_nascimento ?? null,
        exibir_aniversario: p.exibir_aniversario ?? true,
      })));
      setLoading(false);
    }

    load();

    try {
      channel = supabase
        .channel("profiles-presence")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "profiles" },
          () => load(),
        )
        .subscribe();
    } catch {
      pollId = setInterval(load, 30000);
    }
    if (!channel) {
      pollId = setInterval(load, 30000);
    }

    return () => {
      active = false;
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

  const visibleMembers = useMemo(
    () => members.filter((m) => !shouldHideEmail(m.email)),
    [members, shouldHideEmail],
  );
  return { members: visibleMembers, loading };
}