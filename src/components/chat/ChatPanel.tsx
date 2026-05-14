import { useEffect, useMemo, useRef, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/lib/auth";
import { useTeamPresence, type TeamMember } from "@/components/team/useTeamPresence";
import { toast } from "sonner";
import {
  useChatMessages,
  useAllChatMessages,
  sendChatMessage,
  deleteChatMessage,
  editChatMessage,
  toggleReaction,
} from "./useChat";
import {
  type ChatMessage,
  type ChatScope,
  formatRelative,
  avatarColor,
  previewOf,
  readKey,
  loadNotifSettings,
  saveNotifSettings,
  type ChatNotifSettings,
  type ChatOpenDetail,
} from "./types";
import { EmojiPicker } from "./EmojiPicker";
import { GifPicker } from "./GifPicker";
import { Switch } from "@/components/ui/switch";
import { Settings, X } from "lucide-react";
import { useChatGroups, type ChatGroup } from "./useChat";
import { supabase } from "@/integrations/supabase/client";
import { CreateGroupDialog, ManageGroupDialog } from "./GroupDialog";
import { useInsertContext, useCanParticipate, useSuperAdmin } from "@/lib/superAdmin";

/* -------------------------------------------------------------- */
/* Mention helpers                                                 */
/* -------------------------------------------------------------- */

const MENTION_RE = /@\[([^\]]+)\]/g;

function renderWithMentions(text: string, myEmail: string, myName: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  text.replace(MENTION_RE, (match, name: string, offset: number) => {
    if (offset > last) out.push(text.slice(last, offset));
    const isMe =
      name.toLowerCase() === (myName ?? "").toLowerCase() ||
      name.toLowerCase() === (myEmail ?? "").toLowerCase();
    out.push(
      <span
        key={`m-${i++}-${offset}`}
        className={`inline-block px-1 rounded font-medium ${
          isMe ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary"
        }`}
      >
        @{name}
      </span>,
    );
    last = offset + match.length;
    return match;
  });
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function isMentioned(content: string | null, myName: string, myEmail: string): boolean {
  if (!content) return false;
  const m = content.match(MENTION_RE);
  if (!m) return false;
  const targets = new Set([myName.toLowerCase(), myEmail.toLowerCase()].filter(Boolean));
  return m.some((s) => {
    const inner = s.slice(2, -1).toLowerCase();
    return targets.has(inner);
  });
}

export function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const { groups, loading: groupsLoading, reload: reloadGroups } = useChatGroups();
  const [tab, setTab] = useState<"geral" | "setor" | "groups" | "dms">("geral");
  const [activeDm, setActiveDm] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);

  // Determine the effective setor for the current viewer:
  // - Super admin: only when an active context selects a SPECIFIC setor.
  //   "Todos os setores" (setor_id=null) → no setor channel exists.
  // - Regular / company_admin user: their profile's setor.
  const {
    isSuperAdmin,
    context: superCtx,
    profileEmpresaId,
    profileSetorId,
  } = useSuperAdmin();
  const setorScope = useMemo<{ setorId: string; empresaId: string | null } | null>(() => {
    if (isSuperAdmin) {
      if (superCtx?.ativo && superCtx.setor_id) {
        return { setorId: superCtx.setor_id, empresaId: superCtx.empresa_id ?? null };
      }
      return null;
    }
    if (profileSetorId) {
      return { setorId: profileSetorId, empresaId: profileEmpresaId };
    }
    return null;
  }, [isSuperAdmin, superCtx, profileEmpresaId, profileSetorId]);

  // Resolve setor name for the tab label.
  const [setorNome, setSetorNome] = useState<string>("");
  useEffect(() => {
    if (!setorScope) {
      setSetorNome("");
      return;
    }
    let cancel = false;
    (async () => {
      const { data } = await supabase
        .from("setores" as never)
        .select("nome")
        .eq("id", setorScope.setorId)
        .maybeSingle();
      if (!cancel) setSetorNome((data as any)?.nome ?? "");
    })();
    return () => {
      cancel = true;
    };
  }, [setorScope]);

  // If the setor tab disappears (e.g. super admin leaves context), drop back to geral.
  useEffect(() => {
    if (tab === "setor" && !setorScope) setTab("geral");
  }, [tab, setorScope]);

  // Reset selections when sheet closes
  useEffect(() => {
    if (!open) {
      setActiveDm(null);
      setActiveGroup(null);
    }
  }, [open]);

  // Open with a specific scope via `hub:chat-open` event detail.
  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent<ChatOpenDetail>).detail;
      const s = detail?.scope;
      if (!s) return;
      if (s.kind === "geral") {
        setTab("geral");
        setActiveDm(null);
        setActiveGroup(null);
      } else if (s.kind === "setor") {
        setTab("setor");
        setActiveDm(null);
        setActiveGroup(null);
      } else if (s.kind === "dm") {
        setTab("dms");
        setActiveDm(s.other);
        setActiveGroup(null);
      } else if (s.kind === "group") {
        setTab("groups");
        setActiveGroup(s.groupId);
        setActiveDm(null);
      }
    }
    window.addEventListener("hub:chat-open", onOpen as EventListener);
    return () => window.removeEventListener("hub:chat-open", onOpen as EventListener);
  }, []);

  const scope: ChatScope | null = !open
    ? null
    : tab === "geral"
      ? { kind: "geral" }
      : tab === "setor" && setorScope
        ? { kind: "setor", setorId: setorScope.setorId, empresaId: setorScope.empresaId }
        : tab === "dms" && activeDm
          ? { kind: "dm", other: activeDm }
          : tab === "groups" && activeGroup
            ? { kind: "group", groupId: activeGroup }
            : null;

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[460px] p-0 flex flex-col"
        hideCloseButton
      >
        <SheetHeader className="p-3 sm:p-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-1 sm:gap-2">
            <SheetTitle className="text-base sm:text-lg truncate">💬 Chat</SheetTitle>
            <div className="flex items-center gap-1 shrink-0">
              <NotifSettingsButton />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onClose}
                aria-label="Fechar chat"
                title="Fechar chat"
                className="h-9 w-9 sm:h-8 sm:w-8 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetHeader>
        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v as "geral" | "setor" | "groups" | "dms");
            setActiveDm(null);
            setActiveGroup(null);
          }}
          className="flex-1 flex flex-col min-h-0"
        >
          <TabsList
            className={`mx-3 sm:mx-4 mt-2 grid w-auto ${
              setorScope ? "grid-cols-4" : "grid-cols-3"
            }`}
          >
            <TabsTrigger value="geral"># Geral</TabsTrigger>
            {setorScope && (
              <TabsTrigger value="setor" className="truncate">
                # {setorNome || "Setor"}
              </TabsTrigger>
            )}
            <TabsTrigger value="groups">👥 Grupos</TabsTrigger>
            <TabsTrigger value="dms">💬 DMs</TabsTrigger>
          </TabsList>
          <TabsContent value="geral" className="flex-1 min-h-0 mt-2 mx-0">
            {scope && scope.kind === "geral" && <ChannelView scope={scope} myEmail={myEmail} />}
          </TabsContent>
          {setorScope && (
            <TabsContent value="setor" className="flex-1 min-h-0 mt-2 mx-0">
              {scope && scope.kind === "setor" && (
                <ChannelView scope={scope} myEmail={myEmail} />
              )}
            </TabsContent>
          )}
          <TabsContent value="groups" className="flex-1 min-h-0 mt-2 mx-0">
            {activeGroup ? (
              <GroupChannel
                groupId={activeGroup}
                myEmail={myEmail}
                groups={groups}
                groupsLoading={groupsLoading}
                reloadGroups={reloadGroups}
                onBack={() => setActiveGroup(null)}
              />
            ) : (
              <GroupList
                myEmail={myEmail}
                groups={groups}
                loading={groupsLoading}
                reloadGroups={reloadGroups}
                onOpen={(id) => setActiveGroup(id)}
              />
            )}
          </TabsContent>
          <TabsContent value="dms" className="flex-1 min-h-0 mt-2 mx-0">
            {activeDm ? (
              <ChannelView
                scope={{ kind: "dm", other: activeDm }}
                myEmail={myEmail}
                onBack={() => setActiveDm(null)}
              />
            ) : (
              <DmList myEmail={myEmail} onOpen={(email) => setActiveDm(email)} />
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

/* -------------------------------------------------------------- */
/* Notification settings popover                                   */
/* -------------------------------------------------------------- */

function NotifSettingsButton() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<ChatNotifSettings>(() => loadNotifSettings());

  function update(patch: Partial<ChatNotifSettings>) {
    const next = { ...s, ...patch };
    setS(next);
    saveNotifSettings(next);
  }

  async function enableOs(v: boolean) {
    if (v && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        try {
          const r = await Notification.requestPermission();
          if (r !== "granted") {
            toast.error("Permissão de notificações negada pelo navegador");
            return;
          }
        } catch {
          /* noop */
        }
      } else if (Notification.permission === "denied") {
        toast.error("Notificações bloqueadas — habilite nas configurações do navegador");
        return;
      }
    }
    update({ os: v });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 sm:h-8 sm:w-8 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          aria-label="Configurações de notificação"
          title="Configurações de notificação"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3 space-y-3">
        <div className="text-sm font-medium">Notificações</div>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <div>Notificações do sistema</div>
            <div className="text-xs text-muted-foreground">Alertas do navegador/SO</div>
          </div>
          <Switch checked={s.os} onCheckedChange={enableOs} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <div>Piscar título da aba</div>
            <div className="text-xs text-muted-foreground">
              Alterna o título quando há mensagens
            </div>
          </div>
          <Switch checked={s.blink} onCheckedChange={(v) => update({ blink: v })} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <div>Toast in-app</div>
            <div className="text-xs text-muted-foreground">
              Aviso dentro do app com botão "Abrir"
            </div>
          </div>
          <Switch checked={s.toast} onCheckedChange={(v) => update({ toast: v })} />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* -------------------------------------------------------------- */
/* DM list                                                         */
/* -------------------------------------------------------------- */

function DmList({ myEmail, onOpen }: { myEmail: string; onOpen: (email: string) => void }) {
  const { items: all } = useAllChatMessages();
  const { members } = useTeamPresence();
  const [pickerOpen, setPickerOpen] = useState(false);

  const conversations = useMemo(() => {
    const map = new Map<string, { other: string; last: ChatMessage; unread: number }>();
    for (const m of all) {
      if (m.channel) continue;
      if (m.dm_from !== myEmail && m.dm_to !== myEmail) continue;
      const other = m.dm_from === myEmail ? m.dm_to! : m.dm_from!;
      const key = other.toLowerCase();
      const lastRead = readTs(myEmail, { kind: "dm", other });
      const isUnread = m.dm_to === myEmail && new Date(m.created_at).getTime() > lastRead;
      const cur = map.get(key);
      if (!cur) {
        map.set(key, { other, last: m, unread: isUnread ? 1 : 0 });
      } else {
        if (new Date(m.created_at) > new Date(cur.last.created_at)) cur.last = m;
        if (isUnread) cur.unread += 1;
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => +new Date(b.last.created_at) - +new Date(a.last.created_at),
    );
  }, [all, myEmail]);

  function nameFor(email: string): string {
    const m = members.find((x) => x.email.toLowerCase() === email.toLowerCase());
    return m?.full_name || email;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pb-2">
        <Button variant="outline" size="sm" className="w-full" onClick={() => setPickerOpen(true)}>
          + Nova conversa
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-2">
        {conversations.length === 0 && (
          <p className="px-4 py-6 text-sm text-muted-foreground text-center">
            Nenhuma conversa. Inicie uma nova.
          </p>
        )}
        {conversations.map((c) => (
          <button
            key={c.other}
            type="button"
            onClick={() => onOpen(c.other)}
            className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left"
          >
            <Avatar email={c.other} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{nameFor(c.other)}</span>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {formatRelative(c.last.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground truncate">
                  {c.last.dm_from === myEmail ? "Você: " : ""}
                  {previewOf(c.last) || "…"}
                </span>
                {c.unread > 0 && (
                  <span className="shrink-0 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
                    {c.unread}
                  </span>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      <ContactPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        members={members.filter((m) => m.email !== myEmail)}
        onPick={(m) => {
          setPickerOpen(false);
          onOpen(m.email);
        }}
      />
    </div>
  );
}

function ContactPicker({
  open,
  onClose,
  members,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  members: TeamMember[];
  onPick: (m: TeamMember) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = members.filter(
    (m) =>
      !q.trim() ||
      (m.full_name ?? "").toLowerCase().includes(q.toLowerCase()) ||
      m.email.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Iniciar conversa</AlertDialogTitle>
          <AlertDialogDescription>Escolha um contato</AlertDialogDescription>
        </AlertDialogHeader>
        <Input placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="max-h-72 overflow-y-auto -mx-2">
          {filtered.map((m) => (
            <button
              key={m.user_id}
              type="button"
              onClick={() => onPick(m)}
              className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left"
            >
              <Avatar email={m.email} />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{m.full_name || m.email}</div>
                <div className="text-xs text-muted-foreground truncate">{m.email}</div>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum contato</p>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* -------------------------------------------------------------- */
/* Channel / DM thread view                                        */
/* -------------------------------------------------------------- */

function ChannelView({
  scope,
  myEmail,
  onBack,
}: {
  scope: ChatScope;
  myEmail: string;
  onBack?: () => void;
}) {
  const { items, loading } = useChatMessages(scope);
  const { members } = useTeamPresence();
  const myName =
    members.find((m) => m.email.toLowerCase() === myEmail.toLowerCase())?.full_name ?? myEmail;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [showJumpBottom, setShowJumpBottom] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ChatMessage | null>(null);

  const lastId = items.length > 0 ? items[items.length - 1].id : null;

  // Auto-scroll to the last message: triggered by lastId changes (open/new msg).
  // Robust against Sheet open animations + late-loading media.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const scroll = () => {
      const anchor = bottomRef.current;
      if (anchor) {
        try {
          anchor.scrollIntoView({ behavior: "auto", block: "end" });
        } catch {
          /* noop */
        }
      }
      el.scrollTop = el.scrollHeight;
      setShowJumpBottom(false);
    };

    scroll();
    const r1 = requestAnimationFrame(scroll);
    const r2 = requestAnimationFrame(() => requestAnimationFrame(scroll));
    // Multiple delayed passes — covers Sheet slide-in animation + late layout
    const timers = [0, 50, 120, 250, 400, 700, 1000, 1500].map((ms) => setTimeout(scroll, ms));

    // Bind load/error listeners to all current and future media
    const bound = new WeakSet<Element>();
    const bindMedia = (root: ParentNode) => {
      const nodes = root.querySelectorAll("img, video, iframe");
      nodes.forEach((n) => {
        if (bound.has(n)) return;
        bound.add(n);
        const onReady = () => scroll();
        n.addEventListener("load", onReady);
        n.addEventListener("loadeddata", onReady as EventListener);
        n.addEventListener("loadedmetadata", onReady as EventListener);
        n.addEventListener("error", onReady);
      });
    };
    bindMedia(el);

    // Watch for newly inserted nodes (e.g. GIFs streamed in) and re-scroll
    const mo = new MutationObserver((muts) => {
      let added = false;
      for (const mu of muts) {
        mu.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            bindMedia(node as Element);
            added = true;
          }
        });
      }
      if (added) scroll();
    });
    mo.observe(el, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      timers.forEach(clearTimeout);
      mo.disconnect();
    };
  }, [
    lastId,
    loading,
    scope.kind,
    scope.kind === "dm" ? scope.other : "",
    scope.kind === "group" ? scope.groupId : "",
    scope.kind === "setor" ? scope.setorId : "",
  ]);

  // Track whether the user has scrolled away from the bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowJumpBottom(distance > 80);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const jumpToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    el.scrollTop = el.scrollHeight;
    setShowJumpBottom(false);
  };

  // Mark as read on mount + whenever items change (panel is open)
  useEffect(() => {
    if (!myEmail) return;
    try {
      localStorage.setItem(readKey(scope, myEmail), String(Date.now()));
    } catch {
      /* noop */
    }
  }, [
    items.length,
    myEmail,
    scope.kind,
    scope.kind === "dm" ? scope.other : "",
    scope.kind === "group" ? scope.groupId : "",
    scope.kind === "setor" ? scope.setorId : "",
  ]);

  function nameFor(email: string): string {
    if (email === myEmail) return "Você";
    const m = members.find((x) => x.email.toLowerCase() === email.toLowerCase());
    return m?.full_name || email;
  }

  const headerTitle =
    scope.kind === "geral"
      ? "# Geral"
      : scope.kind === "setor"
        ? "# Setor"
        : scope.kind === "dm"
          ? nameFor(scope.other)
          : "";

  return (
    <div className="flex flex-col h-full">
      {scope.kind === "dm" && (
        <div className="px-4 py-2 border-b border-border flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Voltar
          </Button>
          <Avatar email={scope.other} />
          <span className="text-sm font-medium truncate">{headerTitle}</span>
        </div>
      )}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
        {loading && <p className="text-xs text-muted-foreground text-center">Carregando…</p>}
        {!loading && items.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">
            Nenhuma mensagem ainda. Diga olá! 👋
          </p>
        )}
        {items.map((m) => (
          <MessageRow
            key={m.id}
            m={m}
            myEmail={myEmail}
            myName={myName}
            nameFor={nameFor}
            isEditing={editingId === m.id}
            onStartEdit={() => setEditingId(m.id)}
            onCancelEdit={() => setEditingId(null)}
            onReply={() => setReplyTo(m)}
            onDelete={() => setPendingDelete(m)}
          />
        ))}
        <div ref={bottomRef} aria-hidden="true" />
      </div>
      {showJumpBottom && (
        <div className="relative">
          <Button
            type="button"
            size="sm"
            onClick={jumpToBottom}
            className="absolute bottom-2 right-3 z-10 shadow-lg rounded-full h-9 px-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Ir para a última mensagem"
          >
            ↓ Última mensagem
          </Button>
        </div>
      )}
      <Composer
        scope={scope}
        myEmail={myEmail}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        nameFor={nameFor}
        members={members}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(v) => !v && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir mensagem?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!pendingDelete) return;
                try {
                  await deleteChatMessage(pendingDelete.id);
                } catch (e: any) {
                  toast.error(e?.message ?? "Erro ao excluir");
                }
                setPendingDelete(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* -------------------------------------------------------------- */
/* Message row                                                     */
/* -------------------------------------------------------------- */

function MessageRow({
  m,
  myEmail,
  myName,
  nameFor,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onReply,
  onDelete,
}: {
  m: ChatMessage;
  myEmail: string;
  myName: string;
  nameFor: (e: string) => string;
  isEditing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onReply: () => void;
  onDelete: () => void;
}) {
  const isOwn = m.criado_por === myEmail;
  const [editValue, setEditValue] = useState(m.content ?? "");
  const [reactOpen, setReactOpen] = useState(false);
  const mentionsMe = isMentioned(m.content, myName, myEmail);

  useEffect(() => {
    if (isEditing) setEditValue(m.content ?? "");
  }, [isEditing, m.content]);

  async function handleEditSave() {
    const v = editValue.trim();
    if (!v) return;
    try {
      await editChatMessage(m.id, v);
      onCancelEdit();
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao editar");
    }
  }

  return (
    <div
      id={`msg-${m.id}`}
      className={`group flex items-start gap-2 rounded-md ${
        mentionsMe ? "bg-primary/5 border-l-2 border-primary pl-1" : ""
      }`}
    >
      <Avatar email={m.criado_por} />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium truncate">{nameFor(m.criado_por)}</span>
          <span className="text-[10px] text-muted-foreground">
            {formatRelative(m.created_at)}
            {m.edited && " · (editado)"}
          </span>
        </div>

        {m.reply_to && m.reply_preview && (
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById(`msg-${m.reply_to}`);
              el?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            className="block text-left mt-1 mb-1 pl-2 border-l-2 border-primary text-xs text-muted-foreground truncate max-w-full hover:text-foreground"
          >
            ↩ {m.reply_preview}
          </button>
        )}

        {isEditing ? (
          <div className="mt-1 space-y-1">
            <Textarea
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              rows={2}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleEditSave();
                } else if (e.key === "Escape") {
                  onCancelEdit();
                }
              }}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleEditSave}>
                Salvar
              </Button>
              <Button size="sm" variant="ghost" onClick={onCancelEdit}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : m.gif_url ? (
          <img
            src={m.gif_url}
            alt="GIF"
            className="mt-1 max-w-[260px] rounded-md border border-border"
          />
        ) : (
          <div className="text-sm whitespace-pre-wrap break-words mt-0.5">
            {m.content ? renderWithMentions(m.content, myEmail, myName) : null}
          </div>
        )}

        {/* Reactions row */}
        {Object.keys(m.reactions ?? {}).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(m.reactions ?? {}).map(([emoji, users]) => {
              if (!users || users.length === 0) return null;
              const mine = users.includes(myEmail);
              return (
                <button
                  key={emoji}
                  type="button"
                  title={users.join(", ")}
                  onClick={() =>
                    toggleReaction(m, emoji, myEmail).catch((e) =>
                      toast.error(e?.message ?? "Erro"),
                    )
                  }
                  className={`text-xs px-1.5 py-0.5 rounded-full border ${
                    mine
                      ? "bg-primary/15 border-primary text-foreground"
                      : "bg-muted border-border text-muted-foreground"
                  }`}
                >
                  {emoji} {users.length}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Action bar */}
      <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
        <Popover open={reactOpen} onOpenChange={setReactOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="Reagir">
              😊
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <EmojiPicker
              onPick={(e) => {
                setReactOpen(false);
                toggleReaction(m, e, myEmail).catch((err) => toast.error(err?.message ?? "Erro"));
              }}
            />
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Responder" onClick={onReply}>
          ↩️
        </Button>
        {isOwn && !m.gif_url && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Editar"
            onClick={onStartEdit}
          >
            ✏️
          </Button>
        )}
        {isOwn && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Excluir"
            onClick={onDelete}
          >
            🗑️
          </Button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- */
/* Composer                                                        */
/* -------------------------------------------------------------- */

function Composer({
  scope,
  myEmail,
  replyTo,
  onCancelReply,
  nameFor,
  members,
}: {
  scope: ChatScope;
  myEmail: string;
  replyTo: ChatMessage | null;
  onCancelReply: () => void;
  nameFor: (e: string) => string;
  members: TeamMember[];
}) {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const [mention, setMention] = useState<{ query: string; start: number } | null>(null);
  const [mentionIdx, setMentionIdx] = useState(0);
  const insertContext = useInsertContext();
  const { requireParticipation } = useCanParticipate();

  const mentionCandidates = useMemo(() => {
    if (!mention) return [];
    const q = mention.query.toLowerCase();
    return members
      .filter((m) => m.email !== myEmail)
      .filter(
        (m) =>
          !q || (m.full_name ?? "").toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [members, mention, myEmail]);

  function detectMention(value: string, caret: number) {
    const upto = value.slice(0, caret);
    const m = upto.match(/(?:^|\s)@([^\s@]{0,30})$/);
    if (m) {
      setMention({ query: m[1], start: caret - m[1].length - 1 });
      setMentionIdx(0);
    } else {
      setMention(null);
    }
  }

  function applyMention(member: TeamMember) {
    if (!mention) return;
    const name = member.full_name || member.email;
    const before = text.slice(0, mention.start);
    const after = text.slice(mention.start + 1 + mention.query.length);
    const insert = `@[${name}] `;
    const next = before + insert + after;
    setText(next);
    setMention(null);
    requestAnimationFrame(() => {
      const el = taRef.current;
      if (el) {
        const pos = before.length + insert.length;
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  }

  async function send(payload?: { gif_url: string; gif_preview: string }) {
    const content = payload ? null : text.trim();
    if (!payload && !content) return;
    if (!requireParticipation()) return;
    setSending(true);
    try {
      await sendChatMessage(myEmail, {
        scope,
        content,
        gif_url: payload?.gif_url ?? null,
        gif_preview: payload?.gif_preview ?? null,
        reply_to: replyTo?.id ?? null,
        reply_preview: replyTo ? `${nameFor(replyTo.criado_por)}: ${previewOf(replyTo)}` : null,
        ...insertContext,
      });
      setText("");
      onCancelReply();
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao enviar");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border-t border-border p-2 space-y-2">
      {replyTo && (
        <div className="flex items-center gap-2 text-xs bg-muted/50 rounded-md px-2 py-1">
          <span className="flex-1 truncate">
            Respondendo a <strong>{nameFor(replyTo.criado_por)}</strong>: {previewOf(replyTo)}
          </span>
          <Button variant="ghost" size="sm" className="h-6 px-2" onClick={onCancelReply}>
            ✕
          </Button>
        </div>
      )}
      <div className="flex items-end gap-1">
        <div className="flex-1 relative">
          <Textarea
            ref={taRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length);
            }}
            onKeyUp={(e) => {
              const el = e.currentTarget;
              detectMention(el.value, el.selectionStart ?? el.value.length);
            }}
            onClick={(e) => {
              const el = e.currentTarget as HTMLTextAreaElement;
              detectMention(el.value, el.selectionStart ?? el.value.length);
            }}
            rows={1}
            placeholder="Mensagem…"
            className="min-h-[40px] max-h-32 resize-none w-full"
            onKeyDown={(e) => {
              if (mention && mentionCandidates.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setMentionIdx((i) => (i + 1) % mentionCandidates.length);
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setMentionIdx(
                    (i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length,
                  );
                  return;
                }
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  applyMention(mentionCandidates[mentionIdx]);
                  return;
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  setMention(null);
                  return;
                }
              }
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          {mention && mentionCandidates.length > 0 && (
            <div className="absolute bottom-full mb-1 left-0 right-0 bg-popover border border-border rounded-md shadow-md max-h-56 overflow-y-auto z-50">
              {mentionCandidates.map((m, i) => (
                <button
                  key={m.user_id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyMention(m);
                  }}
                  className={`w-full text-left px-2 py-1.5 text-sm flex items-center gap-2 ${
                    i === mentionIdx ? "bg-accent" : "hover:bg-accent"
                  }`}
                >
                  <Avatar email={m.email} />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{m.full_name || m.email}</div>
                    <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" title="Emoji">
              😊
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <EmojiPicker
              onPick={(e) => {
                setText((t) => t + e);
                setEmojiOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Popover open={gifOpen} onOpenChange={setGifOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" title="GIF">
              🎞️
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <GifPicker
              onPick={(g) => {
                setGifOpen(false);
                send({ gif_url: g.url, gif_preview: g.preview });
              }}
            />
          </PopoverContent>
        </Popover>
        <Button onClick={() => send()} disabled={sending || !text.trim()}>
          Enviar
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- */
/* Helpers                                                         */
/* -------------------------------------------------------------- */

function Avatar({ email }: { email: string }) {
  const letter = (email[0] ?? "?").toUpperCase();
  return (
    <div
      className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
      style={{ backgroundColor: avatarColor(email) }}
    >
      {letter}
    </div>
  );
}

function readTs(myEmail: string, scope: ChatScope): number {
  try {
    const v = localStorage.getItem(readKey(scope, myEmail));
    return v ? parseInt(v, 10) : 0;
  } catch {
    return 0;
  }
}

/* -------------------------------------------------------------- */
/* Groups                                                          */
/* -------------------------------------------------------------- */

function GroupList({
  myEmail,
  groups,
  loading,
  reloadGroups,
  onOpen,
}: {
  myEmail: string;
  groups: ChatGroup[];
  loading: boolean;
  reloadGroups: () => Promise<void>;
  onOpen: (groupId: string) => void;
}) {
  const { items: all } = useAllChatMessages();
  const [createOpen, setCreateOpen] = useState(false);

  const stats = useMemo(() => {
    const map = new Map<string, { last: ChatMessage | null; unread: number }>();
    for (const g of groups) map.set(g.id, { last: null, unread: 0 });
    for (const m of all) {
      if (!m.group_id) continue;
      const cur = map.get(m.group_id);
      if (!cur) continue;
      if (!cur.last || new Date(m.created_at) > new Date(cur.last.created_at)) {
        cur.last = m;
      }
      const lastRead = readTs(myEmail, { kind: "group", groupId: m.group_id });
      if (m.criado_por !== myEmail && new Date(m.created_at).getTime() > lastRead) {
        cur.unread += 1;
      }
    }
    return map;
  }, [groups, all, myEmail]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 sm:px-4 pb-2">
        <Button variant="outline" size="sm" className="w-full" onClick={() => setCreateOpen(true)}>
          + Novo grupo
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-2">
        {loading && (
          <p className="px-4 py-6 text-sm text-muted-foreground text-center">Carregando…</p>
        )}
        {!loading && groups.length === 0 && (
          <p className="px-4 py-6 text-sm text-muted-foreground text-center">
            Nenhum grupo. Crie um para começar.
          </p>
        )}
        {groups.map((g) => {
          const s = stats.get(g.id);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onOpen(g.id)}
              className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-sm font-bold shrink-0"
                aria-hidden
              >
                👥
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{g.name}</span>
                  {s?.last && (
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {formatRelative(s.last.created_at)}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground truncate">
                    {s?.last
                      ? `${s.last.criado_por === myEmail ? "Você: " : ""}${previewOf(s.last) || "…"}`
                      : `${g.members.length} membro(s)`}
                  </span>
                  {s && s.unread > 0 && (
                    <span className="shrink-0 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
                      {s.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <CreateGroupDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        myEmail={myEmail}
        onCreated={async (id) => {
          await reloadGroups();
          onOpen(id);
        }}
      />
    </div>
  );
}

function GroupChannel({
  groupId,
  myEmail,
  groups,
  groupsLoading,
  reloadGroups,
  onBack,
}: {
  groupId: string;
  myEmail: string;
  groups: ChatGroup[];
  groupsLoading: boolean;
  reloadGroups: () => Promise<void>;
  onBack: () => void;
}) {
  const group = groups.find((g) => g.id === groupId);
  const [manageOpen, setManageOpen] = useState(false);

  useEffect(() => {
    if (!group && !groupsLoading) {
      void reloadGroups();
    }
  }, [group, groupsLoading, reloadGroups]);

  if (groupsLoading && !group) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-2 border-b border-border flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Voltar
          </Button>
          <span className="text-sm text-muted-foreground">Carregando grupo…</span>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-2 border-b border-border flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Voltar
          </Button>
          <span className="text-sm text-muted-foreground">Grupo indisponível</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 sm:px-4 py-2 border-b border-border flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} aria-label="Voltar">
          ← Voltar
        </Button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">👥 {group.name}</div>
          <div className="text-[10px] text-muted-foreground truncate">
            {group.members.length} membro(s)
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setManageOpen(true)}
          aria-label="Gerenciar grupo"
        >
          Gerenciar
        </Button>
      </div>
      <ChannelView scope={{ kind: "group", groupId }} myEmail={myEmail} />
      <ManageGroupDialog
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        group={group}
        myEmail={myEmail}
        onLeftOrDeleted={() => {
          setManageOpen(false);
          onBack();
        }}
      />
    </div>
  );
}
