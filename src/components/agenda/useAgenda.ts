import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Compromisso } from "./utils";

export function useAgenda() {
  const [items, setItems] = useState<Compromisso[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentEmail, setCurrentEmail] = useState<string>("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("compromissos")
      .select("*")
      .order("data_hora", { ascending: true });
    if (error) {
      toast.error("Erro ao carregar agenda");
      return;
    }
    setItems((data ?? []) as Compromisso[]);
  }, []);

  useEffect(() => {
    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (pollId) return;
      pollId = setInterval(() => {
        load();
      }, 30000);
    };

    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (mounted) setCurrentEmail(u.user?.email ?? "");
      await load();
      if (mounted) setLoading(false);
    })();

    try {
      channel = supabase
        .channel("compromissos-rt")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "compromissos" },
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
    } catch (err) {
      console.warn("Realtime indisponível para compromissos:", err);
      startPolling();
    }

    return () => {
      mounted = false;
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      if (pollId) clearInterval(pollId);
    };
  }, [load]);

  const createCompromisso = useCallback(
    async (input: Omit<Compromisso, "id" | "created_at" | "criado_por">) => {
      if (!currentEmail) {
        toast.error("Sessão expirada");
        return false;
      }
      const { error } = await supabase
        .from("compromissos")
        .insert({ ...input, criado_por: currentEmail });
      if (error) {
        toast.error(`Erro ao criar: ${error.message}`);
        return false;
      }
      toast.success("Compromisso criado");
      return true;
    },
    [currentEmail],
  );

  const updateCompromisso = useCallback(
    async (id: string, patch: Partial<Compromisso>) => {
      const { error } = await supabase
        .from("compromissos")
        .update(patch)
        .eq("id", id);
      if (error) {
        toast.error(`Erro ao atualizar: ${error.message}`);
        return false;
      }
      toast.success("Compromisso atualizado");
      return true;
    },
    [],
  );

  const deleteCompromisso = useCallback(async (id: string) => {
    const { error } = await supabase.from("compromissos").delete().eq("id", id);
    if (error) {
      toast.error(`Erro ao excluir: ${error.message}`);
      return false;
    }
    toast.success("Compromisso excluído");
    return true;
  }, []);

  return {
    items,
    loading,
    currentEmail,
    reload: load,
    createCompromisso,
    updateCompromisso,
    deleteCompromisso,
  };
}