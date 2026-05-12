import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Presenca = {
  id: string;
  compromisso_id: string;
  user_email: string;
  confirmado: boolean;
  confirmed_at: string | null;
};

export function usePresencas(compromissoIds: string[]) {
  const [items, setItems] = useState<Presenca[]>([]);
  const key = compromissoIds.slice().sort().join(",");

  const reload = useCallback(async () => {
    if (!compromissoIds.length) {
      setItems([]);
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setItems([]);
      return;
    }
    const { data } = await supabase
      .from("compromisso_presencas")
      .select("id, compromisso_id, user_email, confirmado, confirmed_at")
      .in("compromisso_id", compromissoIds);
    setItems((data ?? []) as Presenca[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    reload();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (pollId) return;
      pollId = setInterval(() => reload(), 30000);
    };

    try {
      channel = supabase
        .channel("presencas-" + key)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "compromisso_presencas" },
          () => reload(),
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
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      if (pollId) clearInterval(pollId);
    };
  }, [key, reload]);

  async function toggle(compromissoId: string, userEmail: string, current: Presenca | undefined) {
    const willConfirm = !current?.confirmado;
    const { error } = await supabase
      .from("compromisso_presencas")
      .upsert(
        {
          compromisso_id: compromissoId,
          user_email: userEmail,
          confirmado: willConfirm,
          confirmed_at: willConfirm ? new Date().toISOString() : null,
        },
        { onConflict: "compromisso_id,user_email" },
      );
    if (error) throw error;
    await reload();
  }

  return { items, reload, toggle };
}

export function getPresenca(items: Presenca[], compromissoId: string, email: string) {
  return items.find((p) => p.compromisso_id === compromissoId && p.user_email === email);
}

export function getConfirmados(items: Presenca[], compromissoId: string) {
  return items.filter((p) => p.compromisso_id === compromissoId && p.confirmado);
}

export function totalParticipantes(c: { todos: boolean; participantes: string[] }, allEmails: string[]) {
  if (c.todos) return allEmails.length;
  return c.participantes.length;
}

/** Show button if compromisso is in the past or today (regardless of time) */
export function canConfirm(dataHora: string): boolean {
  const d = new Date(dataHora);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return d.getTime() <= today.getTime();
}