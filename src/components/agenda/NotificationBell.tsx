import { useEffect, useMemo, useState } from "react";
import { Bell, Check, CheckCheck, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatDateTimeBR,
  formatRelativeDays,
  type Compromisso,
} from "./utils";
import { NotificationConfigDialog } from "./NotificationConfigDialog";
import { useNotificationConfig } from "./useNotificationConfig";
import { useTeamPresence } from "@/components/team/useTeamPresence";
import {
  daysUntilBirthday,
  formatBirthdayBR,
} from "@/components/team/status";
import {
  formatRelative,
  useComunicados,
} from "@/components/mural/useComunicados";
import { isUnread, useComunicadosRead } from "@/components/mural/useComunicadosRead";
import { useRecados } from "@/components/recados/useRecados";
import { usePresencas } from "./usePresencas";
import { PresencaControl } from "./PresencaControl";
import { RespostaControl } from "./RespostaControl";
import { MeetingInfo } from "./MeetingInfo";
import { isInvolved } from "./meeting";
import { useTarefas, type Tarefa } from "./useTarefas";
import { Checkbox } from "@/components/ui/checkbox";

type Props = {
  items: Compromisso[];
  currentEmail: string;
};

export function NotificationBell({ items, currentEmail }: Props) {
  const { dias, save } = useNotificationConfig(currentEmail);
  const { members } = useTeamPresence();
  const { items: comunicados } = useComunicados();
  const { lastReadAt, markRead } = useComunicadosRead(currentEmail);
  const { items: recados, marcarLido } = useRecados();
  const { items: tarefas, toggleConcluida } = useTarefas();
  const [now, setNow] = useState<number>(() => Date.now());
  const [configOpen, setConfigOpen] = useState(false);

  useEffect(() => {
    const onFocus = () => setNow(Date.now());
    window.addEventListener("focus", onFocus);
    const t = window.setInterval(onFocus, 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(t);
    };
  }, []);

  const upcoming = useMemo(() => {
    if (!currentEmail) return [];
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const limit = now + dias * 24 * 60 * 60 * 1000;
    return items
      .filter((c) => {
        if (!isInvolved(c, currentEmail)) return false;
        const t = new Date(c.data_hora).getTime();
        return t >= startOfToday.getTime() && t <= limit;
      })
      .sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  }, [items, currentEmail, dias, now]);

  const upcomingIds = useMemo(() => upcoming.map((c) => c.id), [upcoming]);
  const { items: presencas, toggle, responder } = usePresencas(upcomingIds);
  const totalAll = members.length;

  const birthdays = useMemo(() => {
    return members
      .filter((m) => m.exibir_aniversario && m.data_nascimento && m.email !== currentEmail)
      .map((m) => ({
        member: m,
        days: daysUntilBirthday(m.data_nascimento) ?? Infinity,
      }))
      .filter((b) => b.days <= dias)
      .sort((a, b) => a.days - b.days);
  }, [members, currentEmail, dias]);

  const unreadComunicados = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return comunicados.filter(
      (c) =>
        isUnread(c.created_at, lastReadAt) &&
        new Date(c.created_at).getTime() >= sevenDaysAgo,
    );
  }, [comunicados, lastReadAt]);

  const unreadRecados = useMemo(
    () => recados.filter((r) => !r.lido_em),
    [recados],
  );

  const pendingTarefas = useMemo<Tarefa[]>(() => {
    if (!currentEmail) return [];
    const limit = now + dias * 24 * 60 * 60 * 1000;
    return tarefas
      .filter((t) => {
        if (t.concluida) return false;
        const mine =
          t.criado_por === currentEmail ||
          t.responsavel_email === currentEmail;
        if (!mine) return false;
        if (!t.prazo) return false;
        const ts = new Date(t.prazo).getTime();
        return ts <= limit;
      })
      .sort((a, b) => (a.prazo ?? "").localeCompare(b.prazo ?? ""));
  }, [tarefas, currentEmail, dias, now]);

  // Future events (not started yet) the user has not answered (Vou/Não vou/Talvez).
  const unansweredUpcoming = useMemo(
    () =>
      upcoming.filter(
        (c) =>
          new Date(c.data_hora).getTime() > now &&
          !presencas.some(
            (p) =>
              p.compromisso_id === c.id &&
              p.user_email === currentEmail &&
              !!p.resposta,
          ),
      ),
    [upcoming, presencas, currentEmail, now],
  );

  // Events the user dismissed from the bell ("Marcar tudo"), per user, in
  // localStorage. Never writes attendance (compromisso_presencas).
  const seenKey = currentEmail ? `hub:eventos_vistos:${currentEmail}` : "";
  const [seenIds, setSeenIds] = useState<string[]>([]);
  useEffect(() => {
    if (!seenKey || typeof window === "undefined") return setSeenIds([]);
    try {
      const raw = JSON.parse(window.localStorage.getItem(seenKey) ?? "[]");
      setSeenIds(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
    } catch {
      setSeenIds([]);
    }
  }, [seenKey]);
  const persistSeen = (ids: string[]) => {
    setSeenIds(ids);
    if (!seenKey) return;
    try {
      window.localStorage.setItem(seenKey, JSON.stringify(ids));
    } catch {
      /* noop */
    }
  };
  // Prune ids of events that already passed (or no longer exist).
  useEffect(() => {
    if (!seenKey || seenIds.length === 0 || items.length === 0) return;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const byId = new Map(items.map((c) => [c.id, c]));
    const kept = seenIds.filter((id) => {
      const c = byId.get(id);
      return !!c && new Date(c.data_hora).getTime() >= startOfToday.getTime();
    });
    if (kept.length !== seenIds.length) persistSeen(kept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, seenIds, seenKey]);

  const pendingEvents = useMemo(() => {
    const seen = new Set(seenIds);
    return unansweredUpcoming.filter((c) => !seen.has(c.id));
  }, [unansweredUpcoming, seenIds]);

  const count =
    pendingEvents.length +
    birthdays.length +
    unreadComunicados.length +
    unreadRecados.length +
    pendingTarefas.length;

  const tooltipLines = [
    pendingEvents.length > 0
      ? `${pendingEvents.length} evento${pendingEvents.length > 1 ? "s" : ""} sem resposta`
      : null,
    unreadRecados.length > 0
      ? `${unreadRecados.length} recado${unreadRecados.length > 1 ? "s" : ""} não lido${unreadRecados.length > 1 ? "s" : ""}`
      : null,
    unreadComunicados.length > 0
      ? `${unreadComunicados.length} comunicado${unreadComunicados.length > 1 ? "s" : ""} não lido${unreadComunicados.length > 1 ? "s" : ""}`
      : null,
    birthdays.length > 0
      ? `${birthdays.length} aniversário${birthdays.length > 1 ? "s" : ""}`
      : null,
    pendingTarefas.length > 0
      ? `${pendingTarefas.length} tarefa${pendingTarefas.length > 1 ? "s" : ""} pendente${pendingTarefas.length > 1 ? "s" : ""}`
      : null,
  ].filter(Boolean) as string[];
  const tooltipText =
    count === 0 ? "Sem pendências" : tooltipLines.join(" · ");

  async function markAllAsRead() {
    const tasks: Promise<unknown>[] = [];
    for (const r of unreadRecados) tasks.push(marcarLido(r.id));
    if (upcoming.length > 0) {
      persistSeen(Array.from(new Set([...seenIds, ...upcoming.map((c) => c.id)])));
    }
    if (unreadComunicados.length > 0) {
      const newest = unreadComunicados.reduce((acc, c) =>
        c.created_at > acc.created_at ? c : acc,
      );
      markRead(newest.created_at);
    }
    await Promise.allSettled(tasks);
  }

  return (
    <>
      <Popover>
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  aria-label="Notificações"
                >
                  <Bell className="w-5 h-5" />
                  {count > 0 && (
                    <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                      {count}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <div className="text-xs whitespace-pre-line">
                {tooltipText}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <PopoverContent align="end" className="w-80 p-0">
          <div className="p-3 border-b border-border flex items-center justify-between gap-2">
            <div className="font-semibold text-sm">Próximos {dias} dias</div>
            {count > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => void markAllAsRead()}
                title="Marcar tudo do dia como lido"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Marcar tudo
              </Button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {upcoming.length === 0 &&
            birthdays.length === 0 &&
            unreadComunicados.length === 0 &&
            unreadRecados.length === 0 &&
            pendingTarefas.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground text-center">
                Nenhum compromisso ou aniversário no período.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {pendingTarefas.length > 0 && (
                  <li className="px-3 py-1.5 bg-primary/10 text-[11px] font-semibold text-primary uppercase tracking-wide">
                    ✅ Tarefas pendentes
                  </li>
                )}
                {pendingTarefas.map((t) => {
                  const overdue =
                    !!t.prazo && new Date(t.prazo).getTime() < Date.now();
                  return (
                    <li key={`tar-${t.id}`} className="p-3">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={t.concluida}
                          onCheckedChange={() => void toggleConcluida(t)}
                          className="mt-0.5"
                          title="Marcar como concluída"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{t.titulo}</div>
                          <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-x-2">
                            {t.prazo && (
                              <span>
                                {formatDateTimeBR(t.prazo)} ·{" "}
                                <span
                                  className={
                                    overdue
                                      ? "text-destructive font-medium"
                                      : "text-primary font-medium"
                                  }
                                >
                                  {overdue
                                    ? "atrasada"
                                    : formatRelativeDays(t.prazo)}
                                </span>
                              </span>
                            )}
                            <span>
                              ●{" "}
                              {t.prioridade === "alta"
                                ? "Alta"
                                : t.prioridade === "media"
                                  ? "Média"
                                  : "Baixa"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
                {unreadRecados.length > 0 && (
                  <li className="px-3 py-1.5 bg-destructive/10 text-[11px] font-semibold text-destructive uppercase tracking-wide">
                    💬 Recados não lidos
                  </li>
                )}
                {unreadRecados.map((r) => (
                  <li
                    key={`rec-${r.id}`}
                    className="p-3 bg-destructive/5 hover:bg-destructive/10"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        className="flex-1 text-left cursor-pointer"
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent("hub:recado-open", {
                              detail: { id: r.id },
                            }),
                          )
                        }
                      >
                        <div className="font-medium text-sm">
                          {r.de_nome ?? r.de_email}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-2">
                          {r.conteudo}
                        </div>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        title="Marcar como lido"
                        onClick={(e) => {
                          e.stopPropagation();
                          void marcarLido(r.id);
                        }}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    </div>
                  </li>
                ))}
                {birthdays.map((b) => {
                  const nome = b.member.full_name?.trim() || b.member.email;
                  const dataFmt = formatBirthdayBR(b.member.data_nascimento!);
                  return (
                    <li key={`bd-${b.member.user_id}`} className="p-3 bg-primary/5">
                      <div className="font-medium text-sm">
                        🎂{" "}
                        {b.days === 0
                          ? `Hoje é aniversário de ${nome}!`
                          : `Aniversário de ${nome} em ${b.days} dia${b.days > 1 ? "s" : ""} (${dataFmt})`}
                      </div>
                    </li>
                  );
                })}
                {upcoming.map((c) => (
                  <li key={c.id} className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-sm">{c.titulo}</div>
                      <PresencaControl
                        compromisso={c}
                        currentEmail={currentEmail}
                        presencas={presencas}
                        onToggle={async (cc) => {
                          const cur = presencas.find(
                            (p) =>
                              p.compromisso_id === cc.id &&
                              p.user_email === currentEmail,
                          );
                          await toggle(cc.id, currentEmail, cur);
                        }}
                        totalParticipantes={
                          c.todos ? totalAll : c.participantes.length
                        }
                        compact
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTimeBR(c.data_hora)} ·{" "}
                      <span className="text-primary font-medium">
                        {formatRelativeDays(c.data_hora)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {c.todos
                        ? "Todos"
                        : c.participantes.length
                          ? c.participantes.join(", ")
                          : "—"}
                    </div>
                    <MeetingInfo compromisso={c} />
                    <RespostaControl
                      compromisso={c}
                      currentEmail={currentEmail}
                      presencas={presencas}
                      team={members}
                      onResponder={(cc, r) => responder(cc.id, currentEmail, r)}
                      compact
                    />
                  </li>
                ))}
                {unreadComunicados.length > 0 && (
                  <li className="px-3 py-1.5 bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                    📌 Comunicados recentes
                  </li>
                )}
                {unreadComunicados.map((c) => (
                  <li key={`com-${c.id}`} className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{c.titulo}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {c.criado_por} · {formatRelative(c.created_at)}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        title="Marcar como lido"
                        onClick={() => markRead(c.created_at)}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            onClick={() => setConfigOpen(true)}
            className="w-full p-2 text-xs text-muted-foreground hover:bg-accent border-t border-border flex items-center justify-center gap-1"
          >
            <Settings className="w-3 h-3" /> Configurar avisos
          </button>
        </PopoverContent>
      </Popover>
      <NotificationConfigDialog
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        initialDays={dias}
        onSave={save}
      />
    </>
  );
}