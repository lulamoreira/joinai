import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Compromisso } from "./utils";
import { useRealtimeTable } from "@/lib/useRealtimeTable";
import { fetchAllRows } from "@/lib/fetchAllRows";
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
    // Paginated: the Data API caps each request at 1000 rows.
    const { data, error } = await fetchAllRows<Compromisso>((from, to) =>
      supabase
        .from("compromissos")
        .select("*", { count: "exact" })
        .order("data_hora", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to) as unknown as PromiseLike<{ data: Compromisso[] | null; error: { message: string } | null; count: number | null }>,
    );
    if (error) {
      toast.error("Erro ao carregar agenda");
      return;
    }
    setItems(data);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (mounted) setCurrentEmail(u.user?.email ?? "");
      await load();
      if (mounted) setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [load]);

  useRealtimeTable("compromissos", load, { channelName: "compromissos-rt", debounceMs: 500 });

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
      const { data, error } = await supabase
        .from("compromissos")
        .update(patch)
        .eq("id", id)
        .select("id");
      if (error) {
        toast.error(`Erro ao atualizar: ${error.message}`);
        return false;
      }
      // RLS bloqueia silenciosamente (0 linhas) quando não é o criador.
      if (!data || data.length === 0) {
        toast.error("Só quem criou o compromisso pode editá-lo");
        return false;
      }
      toast.success("Compromisso atualizado");
      return true;
    },
    [],
  );

  const deleteCompromisso = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from("compromissos")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) {
      toast.error(`Erro ao excluir: ${error.message}`);
      return false;
    }
    if (!data || data.length === 0) {
      toast.error("Só quem criou o compromisso pode excluí-lo");
      return false;
    }
    toast.success("Compromisso excluído");
    return true;
  }, []);

  const deleteSeries = useCallback(async (grupo: string, aPartir?: string) => {
    let q = supabase.from("compromissos").delete().eq("recorrencia_grupo", grupo);
    if (aPartir) q = q.gte("data_hora", aPartir);
    const { data, error } = await q.select("id");
    if (error) {
      toast.error(`Erro ao excluir série: ${error.message}`);
      return false;
    }
    if (!data || data.length === 0) {
      toast.error("Só quem criou o compromisso pode excluí-lo");
      return false;
    }
    toast.success("Série excluída");
    return true;
  }, []);

  /** Edits many occurrences atomically via RPC (RLS still applies: SECURITY INVOKER). */
  const updateSerie = useCallback(
    async (params: {
      grupo: string;
      aPartir: string | null;
      titulo: string;
      descricao: string | null;
      participantes: string[];
      todos: boolean;
      diaInteiro: boolean;
      horaInicio: string | null;
      horaFim: string | null;
      local: string | null;
      linkReuniao: string | null;
      lembreteMinutos: number | null;
    }) => {
      const { data, error } = await supabase.rpc("editar_serie_compromissos", {
        p_grupo: params.grupo,
        p_a_partir: params.aPartir as string,
        p_titulo: params.titulo,
        p_descricao: params.descricao as string,
        p_participantes: params.participantes,
        p_todos: params.todos,
        p_dia_inteiro: params.diaInteiro,
        p_hora_inicio: params.horaInicio as string,
        p_hora_fim: params.horaFim as string,
        p_fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
        p_local: params.local as string,
        p_link_reuniao: params.linkReuniao as string,
        p_lembrete_minutos: params.lembreteMinutos as number,
      });
      if (error) {
        toast.error(error.message);
        return false;
      }
      toast.success(`${data} ocorrências atualizadas`);
      await load();
      return true;
    },
    [load],
  );

  return {
    updateSerie,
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