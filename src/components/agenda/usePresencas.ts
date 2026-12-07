import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTable } from "@/lib/useRealtimeTable";

export type Presenca = {
  id: string;
  compromisso_id: string;
  user_email: string;
  confirmado: boolean;
  confirmed_at: string | null;
  resposta: "vou" | "nao_vou" | "talvez" | null;
  respondido_em: string | null;
};

export function usePresencas(compromissoIds: string[]) {
  const [items, setItems] = useState<Presenca[]>([]);
  const key = compromissoIds.slice().sort().join(",");
  /** Key of the id set whose rows are currently loaded ("" = none). */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!compromissoIds.length) {
      setItems([]);
      setLoadedKey(key);
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setItems([]);
      return;
    }
    const { data } = await supabase
      .from("compromisso_presencas")
      .select("id, compromisso_id, user_email, confirmado, confirmed_at, resposta, respondido_em")
      .in("compromisso_id", compromissoIds);
    setItems((data ?? []) as Presenca[]);
    setLoadedKey(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useRealtimeTable("compromisso_presencas", reload, { channelName: "presencas", debounceMs: 500 });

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

  /**
   * RSVP before the event. Sends ONLY the RSVP columns so an existing
   * "Participei" (confirmado/confirmed_at) is never overwritten.
   * Passing null clears the answer.
   */
  async function responder(
    compromissoId: string,
    userEmail: string,
    resposta: "vou" | "nao_vou" | "talvez" | null,
  ) {
    const { error } = await supabase
      .from("compromisso_presencas")
      .upsert(
        {
          compromisso_id: compromissoId,
          user_email: userEmail,
          resposta,
          respondido_em: resposta ? new Date().toISOString() : null,
        },
        { onConflict: "compromisso_id,user_email" },
      );
    if (error) throw error;
    await reload();
  }

  return { items, reload, toggle, responder, loaded: loadedKey === key };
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