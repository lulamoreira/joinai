import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ymd } from "./utils";

export type Prioridade = "alta" | "media" | "baixa";

export type Tarefa = {
  id: string;
  titulo: string;
  descricao: string | null;
  prazo: string | null;
  prioridade: Prioridade;
  responsavel_email: string | null;
  criado_por: string;
  concluida: boolean;
  concluida_em: string | null;
  created_at: string;
  updated_at: string;
};

export type TarefaInput = {
  titulo: string;
  descricao?: string | null;
  prazo?: string | null;
  prioridade: Prioridade;
  responsavel_email?: string | null;
};

export function groupTarefasByDay(
  items: Tarefa[],
): { byDay: Map<string, Tarefa[]>; overdue: Tarefa[]; noPrazo: Tarefa[] } {
  const byDay = new Map<string, Tarefa[]>();
  const overdue: Tarefa[] = [];
  const noPrazo: Tarefa[] = [];
  const todayKey = ymd(new Date());
  for (const t of items) {
    if (t.concluida) continue;
    if (!t.prazo) {
      noPrazo.push(t);
      continue;
    }
    const key = ymd(new Date(t.prazo));
    if (key < todayKey) {
      overdue.push(t);
      continue;
    }
    const arr = byDay.get(key) ?? [];
    arr.push(t);
    byDay.set(key, arr);
  }
  return { byDay, overdue, noPrazo };
}

export function useTarefas() {
  const [items, setItems] = useState<Tarefa[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentEmail, setCurrentEmail] = useState<string>("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("tarefas")
      .select("*")
      .order("concluida", { ascending: true })
      .order("prazo", { ascending: true, nullsFirst: false });
    if (error) {
      toast.error("Erro ao carregar tarefas");
      return;
    }
    setItems((data ?? []) as Tarefa[]);
  }, []);

  useEffect(() => {
    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;

    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (mounted) setCurrentEmail(u.user?.email ?? "");
      await load();
      if (mounted) setLoading(false);
    })();

    try {
      channel = supabase
        .channel("tarefas-rt")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "tarefas" },
          () => load(),
        )
        .subscribe((status) => {
          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            if (!pollId) pollId = setInterval(() => load(), 30000);
          }
        });
    } catch {
      pollId = setInterval(() => load(), 30000);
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

  const createTarefa = useCallback(
    async (input: TarefaInput) => {
      if (!currentEmail) {
        toast.error("Sessão expirada");
        return false;
      }
      const { error } = await supabase.from("tarefas").insert({
        titulo: input.titulo,
        descricao: input.descricao ?? null,
        prazo: input.prazo ?? null,
        prioridade: input.prioridade,
        responsavel_email: input.responsavel_email ?? null,
        criado_por: currentEmail,
      });
      if (error) {
        toast.error(`Erro ao criar tarefa: ${error.message}`);
        return false;
      }
      toast.success("Tarefa criada");
      return true;
    },
    [currentEmail],
  );

  const updateTarefa = useCallback(
    async (id: string, patch: Partial<Tarefa>) => {
      const { error } = await supabase
        .from("tarefas")
        .update(patch)
        .eq("id", id);
      if (error) {
        toast.error(`Erro ao atualizar: ${error.message}`);
        return false;
      }
      return true;
    },
    [],
  );

  const toggleConcluida = useCallback(
    async (t: Tarefa) => {
      const next = !t.concluida;
      return updateTarefa(t.id, {
        concluida: next,
        concluida_em: next ? new Date().toISOString() : null,
      });
    },
    [updateTarefa],
  );

  const deleteTarefa = useCallback(async (id: string) => {
    const { error } = await supabase.from("tarefas").delete().eq("id", id);
    if (error) {
      toast.error(`Erro ao excluir: ${error.message}`);
      return false;
    }
    toast.success("Tarefa excluída");
    return true;
  }, []);

  return {
    items,
    loading,
    currentEmail,
    createTarefa,
    updateTarefa,
    toggleConcluida,
    deleteTarefa,
    reload: load,
  };
}