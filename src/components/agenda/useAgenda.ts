import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Compromisso } from "./utils";
import { useInsertContext, useCanParticipate } from "@/lib/superAdmin";

export type CreateInput = Omit<Compromisso, "id" | "created_at" | "criado_por">;

export function useAgenda() {
  const [items, setItems] = useState<Compromisso[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentEmail, setCurrentEmail] = useState<string>("");
  const insertContext = useInsertContext();
  const { requireParticipation } = useCanParticipate();

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setItems([]);
      return;
    }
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
    async (rows: CreateInput | CreateInput[]) => {
      if (!currentEmail) {
        toast.error("Sessão expirada");
        return false;
      }
      if (!requireParticipation()) return false;
      const list = Array.isArray(rows) ? rows : [rows];
      if (list.length === 0) return false;
      const { error } = await supabase
        .from("compromissos")
        .insert(list.map((r) => ({ ...r, ...insertContext, criado_por: currentEmail })));
      if (error) {
        toast.error(`Erro ao criar: ${error.message}`);
        return false;
      }
      toast.success(
        list.length > 1
          ? `${list.length} compromissos criados`
          : "Compromisso criado",
      );
      return true;
    },
    [currentEmail, insertContext, requireParticipation],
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

  const deleteSeries = useCallback(async (grupo: string) => {
    const { error } = await supabase
      .from("compromissos")
      .delete()
      .eq("recorrencia_grupo", grupo);
    if (error) {
      toast.error(`Erro ao excluir série: ${error.message}`);
      return false;
    }
    toast.success("Série excluída");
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
    deleteSeries,
  };
}