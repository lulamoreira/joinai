import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";
import { useTheme, type Theme } from "@/lib/theme";
import { useRealtimeTable } from "@/lib/useRealtimeTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AppIcon } from "@/components/AppIcon";
import { AppFavicon } from "@/components/AppFavicon";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { AgendaSection } from "@/components/agenda/AgendaSection";
import { NotificationBell } from "@/components/agenda/NotificationBell";
import { useAgenda } from "@/components/agenda/useAgenda";
import { useCalendarMode } from "@/components/agenda/useCalendarMode";
import { MuralBar } from "@/components/mural/MuralBar";
import { LinksRapidosSection } from "@/components/links/LinksRapidosSection";
import { PersonalLinkDialog } from "@/components/links/PersonalLinksSection";
import { usePersonalLinks, type PersonalLink } from "@/components/links/usePersonalLinks";
import { useCompanyName } from "@/lib/useCompanyName";
import { WeatherWidget } from "@/components/weather/WeatherWidget";
import { UserStatusBadge, StatusDot } from "@/components/team/UserStatusBadge";
import { isBirthdayToday } from "@/components/team/status";
import { useMyVisibility } from "@/lib/useMyVisibility";
import { ChatButton } from "@/components/chat/ChatButton";
import { useSuperAdmin } from "@/lib/superAdmin";
import { SuperAdminPanel } from "@/components/admin/SuperAdminPanel";
import { ImpersonationBanner } from "@/components/admin/ImpersonationBanner";
import { InviteScopePicker } from "@/components/admin/InviteScopePicker";
import { UserCompanySelector, type UserCompanyOption } from "@/components/admin/UserCompanySelector";
import { Globe } from "lucide-react";
import { useLembretes } from "@/components/agenda/useLembretes";
function HeaderNotificationBell() {
  const { items, currentEmail } = useAgenda();
  useLembretes(items, currentEmail);
  if (!currentEmail) return null;
  return <NotificationBell items={items} currentEmail={currentEmail} />;
}

function CompanyHubTitle() {
  const { name } = useCompanyName();
  return <>{name ? `JoinAI · ${name}` : "JoinAI"}</>;
}


// Brazilian phone mask: (XX) XXXX-XXXX or (XX) XXXXX-XXXX
/** Lowercase and strip accents for search matching. */
function normalizeSearch(v: string): string {
  return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function formatPhoneBR(value: string): string {
  const d = value.replace(/\D/g, "").slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function buildInviteLink(code: string): string {
  const PUBLISHED = "https://hubproducao.lovable.app";
  return `${PUBLISHED}/?invite=${encodeURIComponent(code)}`;
}

async function copyToClipboard(text: string, successMsg = "Copiado") {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      toast.success(successMsg);
      return;
    }
  } catch {
    // fall through to fallback
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (ok) toast.success(successMsg);
    else toast.error("Não foi possível copiar. Copie manualmente: " + text);
  } catch {
    toast.error("Não foi possível copiar. Copie manualmente: " + text);
  }
}
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";
import { BulkEditAppsDialog } from "@/components/admin/BulkEditAppsDialog";
import { processIcon, validateIconFile } from "@/lib/iconUpload";

const EMOJI_CHOICES: string[] = [
  "📦","🚀","⭐","🔧","⚙️","🛠️","📊","📈","📉","📋",
  "📝","📅","📆","🗓️","📌","📎","📁","📂","🗂️","🗒️",
  "💼","💻","🖥️","⌨️","🖱️","📱","☎️","📞","📧","✉️",
  "💬","💭","🔔","🔕","🔒","🔑","🛡️","✅","☑️","🎯",
  "🏆","🎨","🖼️","📸","🎥","🎬","🎵","🎧","🌐","🌍",
  "🔍","🔎","💡","🔥","⚡","💎","🪙","💰","💳","🧾",
  "🛒","🛍️","🏠","🏢","🏭","🏪","🚗","✈️","📚","📖",
  "🎓","🧠","❤️","🌟","✨","🎉","🎁","☀️","🌙","🌈",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "JoinAI — Agenda e aplicativos da equipe" },
      { name: "description", content: "Organize compromissos, tarefas e feriados no calendário da equipe, converse no chat e acesse seus aplicativos no JoinAI." },
      { property: "og:title", content: "JoinAI — Agenda e aplicativos da equipe" },
      { property: "og:description", content: "Agenda compartilhada, tarefas, chat e aplicativos da sua equipe em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HubPage,
});

type App = {
  id: string;
  name: string;
  description: string;
  url: string;
  icon_emoji: string;
  icon_base64?: string | null;
  category: string;
  is_active: boolean;
  sort_order: number;
};

function HubPage() {
  const { user, loading, status, isAdmin, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Carregando…
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  // Only block when we positively know the user is pending/denied AND is not an admin.
  // status === null means the profile lookup hasn't completed (or failed) — don't lock the user out in that case.
  if (!isAdmin && (status === "pending" || status === "denied")) {
    return <PendingScreen email={user.email ?? ""} status={status} onLogout={signOut} />;
  }

  return <Hub email={user.email ?? ""} isAdmin={isAdmin} onLogout={signOut} />;
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [inviteCode, setInviteCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [requestOpen, setRequestOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("invite") || params.get("convite");
    if (code) {
      setInviteCode(code.trim());
      setMode("signup");
    }
  }, []);

  async function loginGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(result.error.message ?? "Falha no login com Google");
      setBusy(false);
    }
  }

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error(error.message);
      setBusy(false);
      return;
    }
    // signup com código de convite
    const code = inviteCode.trim();
    if (!code) {
      toast.error("Informe o código de convite");
      setBusy(false);
      return;
    }
    const name = fullName.trim();
    const tel = phone.trim();
    const comp = company.trim();
    if (name.length < 3 || !name.includes(" ")) {
      toast.error("Informe nome e sobrenome");
      setBusy(false);
      return;
    }
    const digits = tel.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      toast.error("Telefone inválido (use DDD + número)");
      setBusy(false);
      return;
    }
    const { data: check, error: vErr } = await supabase.rpc("validate_invite_code", {
      _code: code,
      _email: email,
    });
    if (vErr || !(check as { valid: boolean })?.valid) {
      toast.error((check as { reason?: string })?.reason ?? vErr?.message ?? "Convite inválido");
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { invite_code: code, full_name: name, phone: tel, company: comp },
      },
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Conta criada! Entrando…");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="text-5xl">🚀</div>
          <h1 className="text-2xl font-bold">
            <CompanyHubTitle />
          </h1>
          <p className="text-sm text-muted-foreground">Acesso restrito</p>
        </div>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={loginGoogle}
          disabled={busy}
        >
          <GoogleIcon />
          {mode === "login" ? "Entrar com Google" : "Cadastrar com Google"}
        </Button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submitEmail} className="space-y-4">
          {mode === "signup" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="invite">Código de convite</Label>
                <Input
                  id="invite"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Cole o código recebido"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome completo</Label>
                <Input
                  id="fullName"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome e sobrenome"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Empresa <span className="text-muted-foreground font-normal">(opcional)</span></Label>
                <Input
                  id="company"
                  maxLength={60}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Nome da sua empresa"
                />
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {mode === "login" ? "Entrar" : "Criar conta"}
          </Button>
        </form>

        <div className="text-center text-xs text-muted-foreground space-y-2">
          <p>
            {mode === "login" ? "Tem um código de convite?" : "Já tem conta?"}{" "}
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Cadastrar com convite" : "Entrar"}
            </button>
          </p>
          <p>
            Não tem convite?{" "}
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={() => setRequestOpen(true)}
            >
              Solicitar acesso ao administrador
            </button>
          </p>
        </div>
      </Card>
      <RequestInviteDialog open={requestOpen} onClose={() => setRequestOpen(false)} />
    </div>
  );
}

function RequestInviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("invite_requests").insert({
      name: name.trim(),
      email: email.trim(),
      reason: reason.trim(),
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Solicitação enviada! O administrador irá avaliar.");
      setName("");
      setEmail("");
      setReason("");
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Solicitar acesso</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="r-name">Seu nome</Label>
            <Input id="r-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="r-email">Email</Label>
            <Input
              id="r-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="r-reason">Motivo (opcional)</Label>
            <Textarea
              id="r-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Conte brevemente por que precisa de acesso"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              Enviar solicitação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PendingScreen({
  email,
  status,
  onLogout,
}: {
  email: string;
  status: "pending" | "approved" | "denied" | null;
  onLogout: () => void;
}) {
  const denied = status === "denied";
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 space-y-5 text-center">
        <div className="text-5xl">{denied ? "🚫" : "⏳"}</div>
        <h1 className="text-2xl font-bold">
          {denied ? "Acesso não autorizado" : "Aguardando aprovação"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {denied
            ? "Seu acesso foi negado pelo administrador."
            : "Sua conta foi criada. Aguarde o administrador liberar seu acesso."}
        </p>
        <p className="text-xs text-muted-foreground">{email}</p>
        <Button variant="secondary" className="w-full" onClick={onLogout}>
          Sair
        </Button>
      </Card>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35.5 24 35.5c-6.4 0-11.5-5.1-11.5-11.5S17.6 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.6 6.3 29 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5c10.8 0 19.5-8.7 19.5-19.5 0-1.2-.1-2.3-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.7 19 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.6 6.3 29 4.5 24 4.5 16.3 4.5 9.7 8.9 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 43.5c4.9 0 9.4-1.7 12.9-4.6l-6-5c-2 1.4-4.4 2.1-6.9 2.1-5.3 0-9.7-3.1-11.3-7.5l-6.5 5C9.6 39.1 16.2 43.5 24 43.5z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.4 5.5l6 5C40.8 35.3 43.5 30 43.5 24c0-1.2-.1-2.3-.4-3.5z"/>
    </svg>
  );
}

function Hub({
  email,
  isAdmin,
  onLogout,
}: {
  email: string;
  isAdmin: boolean;
  onLogout: () => void;
}) {
  const [apps, setApps] = useState<App[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("Todos");
  const [editing, setEditing] = useState<App | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [usersOpen, setUsersOpen] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [previewUser, setPreviewUser] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);
  const [superPanelOpen, setSuperPanelOpen] = useState(false);
  const {
    isSuperAdmin,
    isCompanyAdmin,
    context: superCtx,
    effectiveEmpresaId,
  } = useSuperAdmin();
  const impersonating = !!superCtx?.ativo;
  const adminActive = isAdmin && !previewUser;
  const canAdminUsers = adminActive || isCompanyAdmin;
  const visibility = useMyVisibility();
  const showAgenda = visibility.permitir_agenda && visibility.mostrar_agenda;
  const showMural = visibility.permitir_mural && visibility.mostrar_mural;
  const showLinks = visibility.permitir_links && visibility.mostrar_links;

  const { items: personalLinks, reload: reloadPersonal } = usePersonalLinks();
  const [personalDialogOpen, setPersonalDialogOpen] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState<PersonalLink | null>(null);
  const [deletePersonalId, setDeletePersonalId] = useState<string | null>(null);

  async function load() {
    // Super admin SEMPRE vê todos os apps, independente do contexto.
    // Usuário comum / company_admin: apenas apps liberados para a empresa
    // efetiva. Sem empresa associada: fallback mostra todos.
    if (isSuperAdmin) {
      const { data, error } = await supabase
        .from("apps")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) toast.error(error.message);
      else setApps((data ?? []) as App[]);
      return;
    }
    if (!effectiveEmpresaId) {
      const { data, error } = await supabase
        .from("apps")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) toast.error(error.message);
      else setApps((data ?? []) as App[]);
      return;
    }
    const { data, error } = await supabase
      .from("empresa_apps" as never)
      .select("app_id, apps(*)")
      .eq("empresa_id", effectiveEmpresaId);
    if (error) {
      toast.error(error.message);
      return;
    }
    const list = ((data ?? []) as any[])
      .map((r) => r.apps as App)
      .filter((a) => a && a.is_active)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    setApps(list);
  }

  useEffect(() => {
    load();
    // Recarrega ao alternar contexto/empresa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin, effectiveEmpresaId]);

  // Global keyboard shortcuts: Alt+R recados / Alt+C calculadora
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      const key = e.key.toLowerCase();
      if (key === "r") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("hub:recado-open-inbox"));
      } else if (key === "c") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("hub:open-calculator"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Realtime: react to admin changes on apps + per-user access without reload
  useEffect(() => {
    const channel = supabase
      .channel("hub-apps-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "apps" },
        () => load(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_app_access" },
        () => load(),
      )
      .subscribe();
    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        /* noop */
      }
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    apps.forEach((a) => set.add(a.category));
    const cats = ["Todos", ...Array.from(set)];
    if (personalLinks.length > 0 && !cats.includes("Pessoal")) cats.push("Pessoal");
    return cats;
  }, [apps, personalLinks]);

  const filtered = useMemo(
    () =>
      activeCategory === "Todos"
        ? apps
        : activeCategory === "Pessoal"
          ? []
          : apps.filter((a) => a.category === activeCategory),
    [apps, activeCategory],
  );

  const [organizing, setOrganizing] = useState(false);
  const [appSearch, setAppSearch] = useState("");
  const [todayEl, setTodayEl] = useState<HTMLDivElement | null>(null);
  const searchNorm = normalizeSearch(appSearch.trim());
  const searchedApps = useMemo(
    () =>
      searchNorm
        ? filtered.filter((a) => normalizeSearch(`${a.name} ${a.description ?? ""}`).includes(searchNorm))
        : filtered,
    [filtered, searchNorm],
  );

  const filteredPersonal = useMemo(
    () =>
      activeCategory === "Todos" || activeCategory === "Pessoal"
        ? personalLinks
        : [],
    [personalLinks, activeCategory],
  );

  const searchedPersonal = useMemo(
    () =>
      searchNorm
        ? filteredPersonal.filter((l) => normalizeSearch(`${l.nome} ${l.descricao ?? ""}`).includes(searchNorm))
        : filteredPersonal,
    [filteredPersonal, searchNorm],
  );

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("apps").delete().eq("id", deleteId);
    if (error) toast.error(error.message);
    else {
      toast.success("App removido");
      setDeleteId(null);
      load();
    }
  }

  async function handleReorder(reordered: App[]) {
    // `reordered` is the (possibly filtered) list in its new visual order.
    // Splice it back into the full apps list, keeping out-of-view items in
    // their slots, then reassign sort_order sequentially.
    const reorderedIds = new Set(reordered.map((a) => a.id));
    const queue = [...reordered];
    const merged = apps.map((a) =>
      reorderedIds.has(a.id) ? (queue.shift() ?? a) : a,
    );
    const nextFull = merged.map((a, idx) => ({ ...a, sort_order: idx }));

    // Optimistic UI update — must replace the whole array so React re-renders
    // the cards in the new order immediately.
    setApps(nextFull);

    // Persist only items whose sort_order actually changed
    const prevById = new Map(apps.map((a) => [a.id, a.sort_order]));
    const changed = nextFull.filter((a) => prevById.get(a.id) !== a.sort_order);
    if (changed.length === 0) return;

    const results = await Promise.all(
      changed.map((a) =>
        supabase.from("apps").update({ sort_order: a.sort_order }).eq("id", a.id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      toast.error(`Falha ao salvar ordem: ${failed.error.message}`);
      load();
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/65">
        <div
          className="mx-auto max-w-7xl flex items-center justify-between gap-2 px-3 sm:px-4 h-14"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          <h1 className="text-base sm:text-xl font-bold flex items-center gap-2 min-w-0">
            <span aria-hidden>🚀</span>
            <span className="truncate"><CompanyHubTitle /></span>
          </h1>
          <div className="flex items-center gap-1">
            <UserStatusBadge />
            <HeaderNotificationBell />
            <ChatButton />
            {isSuperAdmin && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Painel Super Admin"
                title="Painel Super Admin"
                onClick={() => setSuperPanelOpen(true)}
              >
                <Globe className="w-5 h-5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Calculadora (Alt+C)"
              title="Calculadora (Alt+C)"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("hub:open-calculator"))
              }
            >
              🧮
            </Button>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
                  👤 Meus dados
                </DropdownMenuItem>
                {(isAdmin || isCompanyAdmin) && (
                  <>
                    <DropdownMenuSeparator />
                    {isAdmin && (
                      <DropdownMenuItem onSelect={() => setPreviewUser((v) => !v)}>
                        {previewUser ? "👁️ Sair do preview" : "👁️ Preview usuário"}
                      </DropdownMenuItem>
                    )}
                    {canAdminUsers && (
                      <DropdownMenuItem onSelect={() => setUsersOpen(true)}>
                        👥 Usuários
                      </DropdownMenuItem>
                    )}
                    {adminActive && (
                      <DropdownMenuItem onSelect={() => setBulkEditOpen(true)}>
                        ✏️ Editar apps em massa
                      </DropdownMenuItem>
                    )}
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onLogout}>Sair</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <ImpersonationBanner />

      <section className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 pb-1">
        <Greeting email={email} reloadKey={profileVersion} />
      </section>

      {previewUser && (
        <div className="bg-primary/10 border-b border-primary/30 text-center text-xs py-2 text-foreground">
          👁️ Modo preview: você está vendo a tela como um usuário comum.{" "}
          <button
            onClick={() => setPreviewUser(false)}
            className="underline font-medium"
          >
            Sair do preview
          </button>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-3 sm:px-4 pt-2 pb-24 flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5">
        {/* Mobile: children of both wrappers flow in one column and are ordered with order-*. */}
        <div className="contents lg:flex lg:flex-col lg:gap-5 lg:min-w-0">
          {showAgenda && (
            <div className="order-2 lg:order-none min-w-0">
              <AgendaSection todayContainer={todayEl} />
            </div>
          )}
          <section aria-labelledby="apps-title" className="order-5 lg:order-none min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="apps-title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Aplicativos ({filtered.length + filteredPersonal.length})
              </h2>
              {(adminActive || personalLinks.length > 0) && (
                <Button
                  size="sm"
                  variant={organizing ? "default" : "outline"}
                  className="h-7"
                  onClick={() => setOrganizing((v) => !v)}
                >
                  {organizing ? "Concluir" : "Organizar"}
                </Button>
              )}
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCategory(c)}
                    className={`shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-xs transition-colors border ${
                      activeCategory === c
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary text-secondary-foreground border-border hover:bg-accent"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <Input
                type="search"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Buscar app"
                aria-label="Buscar app"
                className="h-7 w-28 sm:w-40 text-xs"
              />
            </div>

            {filtered.length === 0 && filteredPersonal.length === 0 && !email ? (
              <div className="text-center py-20 text-muted-foreground">
                {adminActive
                  ? "Nenhum app por aqui ainda. Clique em + para adicionar."
                  : "Nenhum app liberado para você ainda."}
              </div>
            ) : (
              <SortableGrid
                items={searchedApps}
                onReorder={handleReorder}
                onEdit={setEditing}
                onDelete={setDeleteId}
                canManage={adminActive && organizing && !appSearch.trim()}
                showControls={adminActive && organizing}
                onReload={load}
                extras={
                  <>
                    {searchedPersonal.map((l) => (
                      <PersonalCard
                        key={l.id}
                        link={l}
                        organizing={organizing}
                        onEdit={(p) => { setEditingPersonal(p); setPersonalDialogOpen(true); }}
                        onDelete={(id) => setDeletePersonalId(id)}
                      />
                    ))}
                    {email && (
                      <AddPersonalCardTile
                        onClick={() => { setEditingPersonal(null); setPersonalDialogOpen(true); }}
                      />
                    )}
                  </>
                }
              />
            )}
          </section>
        </div>
        <aside className="contents lg:flex lg:flex-col lg:gap-4 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:min-w-0">
          {showAgenda && <div ref={setTodayEl} className="order-1 lg:order-none min-w-0" />}
          {showMural && <div className="order-3 lg:order-none min-w-0"><MuralBar /></div>}
          {showLinks && <div className="order-4 lg:order-none min-w-0"><LinksRapidosSection isAdmin={isAdmin} /></div>}
        </aside>
      </main>

      {adminActive && (
        <button
          onClick={() => setCreating(true)}
          className="fixed h-14 w-14 rounded-full bg-primary text-primary-foreground text-3xl shadow-lg hover:scale-105 transition-transform z-40"
          style={{
            bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
            right: "calc(1.25rem + env(safe-area-inset-right))",
          }}
          aria-label="Adicionar app"
        >
          +
        </button>
      )}

      <AppFormDialog
        open={creating || !!editing}
        app={editing}
        existingCategories={categories.filter((c) => c !== "Todos")}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreating(false);
          setEditing(null);
          load();
        }}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir app?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(isAdmin || isCompanyAdmin) && (
        <UsersSheet open={usersOpen} onClose={() => setUsersOpen(false)} apps={apps} />
      )}
      {isAdmin && (
        <BulkEditAppsDialog
          open={bulkEditOpen}
          onClose={() => setBulkEditOpen(false)}
          onSaved={load}
        />
      )}
      {isSuperAdmin && (
        <SuperAdminPanel open={superPanelOpen} onClose={() => setSuperPanelOpen(false)} />
      )}
      <MyProfileDialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onSaved={() => setProfileVersion((v) => v + 1)}
      />
      <PersonalLinkDialog
        open={personalDialogOpen}
        editing={editingPersonal}
        onClose={() => { setPersonalDialogOpen(false); setEditingPersonal(null); }}
        onSaved={() => { setPersonalDialogOpen(false); setEditingPersonal(null); reloadPersonal(); }}
      />

      <AlertDialog open={!!deletePersonalId} onOpenChange={(o) => !o && setDeletePersonalId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir card pessoal?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deletePersonalId) return;
                const { error } = await supabase.from("personal_links").delete().eq("id", deletePersonalId);
                if (error) toast.error(error.message);
                else { toast.success("Card excluído"); reloadPersonal(); }
                setDeletePersonalId(null);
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

function AppFormDialog({
  open,
  app,
  existingCategories,
  onClose,
  onSaved,
}: {
  open: boolean;
  app: App | null;
  existingCategories: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    url: "",
    icon_emoji: "📦",
    icon_base64: null as string | null,
    category: "Geral",
    sort_order: 0,
  });
  const [busy, setBusy] = useState(false);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconDragOver, setIconDragOver] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(
        app
          ? {
              name: app.name,
              description: app.description,
              url: app.url,
              icon_emoji: app.icon_emoji,
              icon_base64: app.icon_base64 ?? null,
              category: app.category,
              sort_order: app.sort_order,
            }
          : { name: "", description: "", url: "", icon_emoji: "📦", icon_base64: null, category: "Geral", sort_order: 0 },
      );
    }
  }, [open, app]);

  async function handleIconFile(file: File) {
    if (!validateIconFile(file)) return;
    setIconBusy(true);
    try {
      const dataUrl = await processIcon(file);
      setForm((f) => ({ ...f, icon_base64: dataUrl }));
    } catch (e) {
      toast.error((e as Error).message ?? "Falha ao processar imagem");
    } finally {
      setIconBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = { ...form };
    const { error } = app
      ? await supabase.from("apps").update(payload).eq("id", app.id)
      : await supabase.from("apps").insert(payload);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(app ? "App atualizado" : "App criado");
      onSaved();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{app ? "Editar app" : "Novo app"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-md border border-border flex items-center justify-center bg-muted/30 overflow-hidden">
              {form.icon_base64 ? (
                <img src={form.icon_base64} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl">{form.icon_emoji || "📦"}</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div
                className={`text-xs rounded-md border-2 border-dashed p-3 text-center cursor-pointer transition-colors ${
                  iconDragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                }`}
                onDragOver={(e) => { e.preventDefault(); setIconDragOver(true); }}
                onDragLeave={() => setIconDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIconDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleIconFile(f);
                }}
                onClick={() => document.getElementById("app-icon-file")?.click()}
              >
                {iconBusy ? "Processando…" : "Arraste uma imagem ou clique"}
              </div>
              <input
                id="app-icon-file"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleIconFile(f);
                  e.target.value = "";
                }}
              />
              {form.icon_base64 && (
                <button
                  type="button"
                  className="text-xs text-destructive hover:underline"
                  onClick={() => setForm((f) => ({ ...f, icon_base64: null }))}
                >
                  Remover imagem
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-[80px_1fr] gap-3">
            <div className="space-y-2">
              <Label htmlFor="emoji">Emoji</Label>
              <Input
                id="emoji"
                value={form.icon_emoji}
                onChange={(e) => setForm({ ...form, icon_emoji: e.target.value })}
                className="text-center text-2xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">
              Ou escolha um emoji da lista (usado se nenhuma imagem for enviada)
            </Label>
            <div className="grid grid-cols-10 gap-1 p-2 rounded-md border border-border bg-muted/20 max-h-40 overflow-y-auto">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, icon_emoji: em }))}
                  className={`text-xl rounded hover:bg-accent aspect-square flex items-center justify-center transition-colors ${
                    form.icon_emoji === em ? "bg-primary/20 ring-2 ring-primary" : ""
                  }`}
                  aria-label={`Escolher ${em}`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Descrição</Label>
            <Textarea
              id="desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="url">URL</Label>
            <Input
              id="url"
              type="url"
              required
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="cat">Categoria</Label>
              <Input
                id="cat"
                list="cat-list"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="cat-list">
                {existingCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label htmlFor="order">Ordem</Label>
              <Input
                id="order"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SortableGrid({
  items,
  onReorder,
  onEdit,
  onDelete,
  canManage,
  showControls,
  onReload,
  extras,
}: {
  items: App[];
  onReorder: (items: App[]) => void;
  onEdit: (app: App) => void;
  onDelete: (id: string) => void;
  /** Drag-to-reorder enabled (admin in "Organizar" mode, no active search). */
  canManage: boolean;
  /** Edit/delete/icon controls visible (admin in "Organizar" mode). */
  showControls: boolean;
  onReload?: () => void;
  extras?: React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(e: DragEndEvent) {
    if (!canManage) return;
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(items, oldIndex, newIndex));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
        <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((app) => (
            <SortableCard
              key={app.id}
              app={app}
              onEdit={onEdit}
              onDelete={onDelete}
              canDrag={canManage}
              showControls={showControls}
              onIconUploaded={onReload}
            />
          ))}
          {extras}
        </div>
      </SortableContext>
    </DndContext>
  );
}

/** Shared compact tile body: 40px icon + bold name + 1-line description. */
function CompactTileBody({ icon, name, description, star }: { icon: React.ReactNode; name: string; description?: string | null; star?: boolean }) {
  return (
    <>
      <span className="shrink-0 w-10 h-10 flex items-center justify-center overflow-hidden [&_img]:w-10 [&_img]:h-10 [&>span]:text-2xl">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-1 min-w-0">
          <span className="font-semibold text-sm truncate">{name}</span>
          {star && <span className="text-xs shrink-0" title="Card pessoal" aria-label="Card pessoal">⭐</span>}
        </span>
        {description && <span className="block text-xs text-muted-foreground truncate">{description}</span>}
      </span>
    </>
  );
}

const TILE_CLASS =
  "relative flex items-center gap-3 h-16 px-3 rounded-lg border border-border bg-card text-card-foreground hover:border-primary/50 hover:bg-accent/40 transition-colors";

function SortableCard({
  app,
  onEdit,
  onDelete,
  canDrag,
  showControls,
  onIconUploaded,
}: {
  app: App;
  onEdit: (app: App) => void;
  onDelete: (id: string) => void;
  canDrag: boolean;
  showControls: boolean;
  onIconUploaded?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: app.id,
    disabled: !canDrag,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useState<HTMLInputElement | null>(null);

  async function handleFile(file: File) {
    if (!validateIconFile(file)) return;
    setUploading(true);
    try {
      const dataUrl = await processIcon(file);
      const { error } = await supabase
        .from("apps")
        .update({ icon_base64: dataUrl })
        .eq("id", app.id);
      if (error) toast.error(error.message);
      else {
        toast.success("Ícone atualizado");
        onIconUploaded?.();
      }
    } catch (e) {
      toast.error((e as Error).message ?? "Falha ao processar imagem");
    } finally {
      setUploading(false);
    }
  }

  const body = (
    <CompactTileBody
      icon={<AppFavicon url={app.url} emoji={app.icon_emoji} alt={app.name} iconBase64={app.icon_base64} />}
      name={app.name}
      description={app.description}
    />
  );

  if (!showControls) {
    return (
      <button
        type="button"
        ref={setNodeRef}
        style={style}
        className={TILE_CLASS}
        title={`${app.name} · ${app.category}`}
        onClick={() => window.open(app.url, "_blank", "noopener,noreferrer")}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${TILE_CLASS} border-dashed`}
      title={`${app.name} · ${app.category}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
      }}
    >
      {canDrag && (
        <button
          type="button"
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none shrink-0"
          aria-label="Reordenar"
          {...attributes}
          {...listeners}
        >
          ⋮⋮
        </button>
      )}
      {body}
      <div className="flex items-center shrink-0">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => fileInputRef[0]?.click()} aria-label="Enviar ícone" title="Arrastar ou clicar para enviar ícone">
          🖼️
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(app)} aria-label="Editar">
          ✏️
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(app.id)} aria-label="Excluir">
          🗑️
        </Button>
      </div>
      <input
        ref={(el) => { fileInputRef[1](el); }}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      {(dragOver || uploading) && (
        <div className="absolute inset-0 rounded-lg bg-primary/10 border-2 border-dashed border-primary flex items-center justify-center pointer-events-none z-10">
          <span className="text-xs font-medium text-primary">
            {uploading ? "Processando…" : "🖼️ Solte para definir ícone"}
          </span>
        </div>
      )}
    </div>
  );
}

function PersonalCard({
  link,
  organizing,
  onEdit,
  onDelete,
}: {
  link: PersonalLink;
  organizing: boolean;
  onEdit: (link: PersonalLink) => void;
  onDelete: (id: string) => void;
}) {
  const body = (
    <CompactTileBody
      icon={<AppFavicon url={link.url} emoji={link.icone_emoji} alt={link.nome} />}
      name={link.nome}
      description={link.descricao}
      star
    />
  );
  if (!organizing) {
    return (
      <button
        type="button"
        className={TILE_CLASS}
        title={`${link.nome} · Pessoal`}
        onClick={() => window.open(link.url, "_blank", "noopener,noreferrer")}
      >
        {body}
      </button>
    );
  }
  return (
    <div className={`${TILE_CLASS} border-dashed`} title={`${link.nome} · Pessoal`}>
      {body}
      <div className="flex items-center shrink-0">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(link)} aria-label="Editar">
          ✏️
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(link.id)} aria-label="Excluir">
          🗑️
        </Button>
      </div>
    </div>
  );
}

function AddPersonalCardTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 h-16 px-3 rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-accent/50 transition-colors text-muted-foreground hover:text-foreground"
      aria-label="Adicionar card pessoal"
    >
      <span className="w-10 h-10 shrink-0 flex items-center justify-center text-2xl leading-none">+</span>
      <span className="text-left min-w-0">
        <span className="block text-sm font-medium truncate">Novo card pessoal</span>
        <span className="block text-xs truncate">só você verá</span>
      </span>
    </button>
  );
}

/* ---------------- USERS MANAGEMENT ---------------- */

type Profile = {
  user_id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  status: "pending" | "approved" | "denied";
  access_mode: "all" | "specific";
  mostrar_agenda: boolean;
  mostrar_mural: boolean;
  mostrar_links: boolean;
  permitir_agenda: boolean;
  permitir_mural: boolean;
  permitir_links: boolean;
  created_at: string;
  user_status: string | null;
  status_updated_at: string | null;
  empresa_id: string | null;
  setor_id: string | null;
};

type AppRole = "admin" | "company_admin" | "moderator" | "user";

const ROLE_OPTIONS: { value: AppRole; label: string; emoji: string }[] = [
  { value: "admin", label: "Admin", emoji: "👑" },
  { value: "company_admin", label: "Admin Empresa", emoji: "🏢" },
  { value: "moderator", label: "Moderador", emoji: "🛡️" },
  { value: "user", label: "Usuário", emoji: "👤" },
];

function roleInfo(role: AppRole) {
  return ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[ROLE_OPTIONS.length - 1];
}

function formatRelativeBR(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `há ${d} dia${d > 1 ? "s" : ""}`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `há ${mo} mês${mo > 1 ? "es" : ""}`;
  const y = Math.floor(mo / 12);
  return `há ${y} ano${y > 1 ? "s" : ""}`;
}

function RoleBadge({
  currentRole,
  isSelf,
  onChange,
  allowedRoles,
}: {
  currentRole: AppRole;
  isSelf: boolean;
  onChange: (newRole: AppRole) => void | Promise<void>;
  allowedRoles?: AppRole[];
}) {
  const info = roleInfo(currentRole);
  if (isSelf) {
    return (
      <Badge variant="outline" className="gap-1" title="Você não pode alterar seu próprio papel">
        <span>{info.emoji}</span>
        {info.label}
      </Badge>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs hover:bg-accent transition-colors"
        >
          <span>{info.emoji}</span>
          {info.label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 p-1">
        <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-muted-foreground">
          Alterar papel
        </p>
        {ROLE_OPTIONS.filter(
          (r) => !allowedRoles || allowedRoles.includes(r.value),
        ).map((r) => {
          const selected = r.value === currentRole;
          return (
            <button
              key={r.value}
              type="button"
              disabled={selected}
              onClick={() => onChange(r.value)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-sm text-left ${
                selected
                  ? "bg-accent text-muted-foreground cursor-default"
                  : "hover:bg-accent"
              }`}
            >
              <span>{r.emoji}</span>
              <span>{r.label}</span>
              {selected && <span className="ml-auto text-[10px]">atual</span>}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

function UsersSheet({
  open,
  onClose,
  apps,
}: {
  open: boolean;
  onClose: () => void;
  apps: App[];
}) {
  const { user: currentUser } = useAuth();
  const {
    isCompanyAdmin,
    isSuperAdmin,
    profileEmpresaId,
  } = useSuperAdmin();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [accessByUser, setAccessByUser] = useState<Record<string, Set<string>>>({});
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Record<string, { full_name: string; phone: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole>>({});
  const [activeTab, setActiveTab] = useState<string>("users");
  const [invitePrefill, setInvitePrefill] = useState<{ email: string; name: string } | null>(null);
  const [denyTarget, setDenyTarget] = useState<Profile | null>(null);
  const [userCompanies, setUserCompanies] = useState<UserCompanyOption[]>([]);

  async function load() {
    setLoading(true);
    const [
      { data: profs, error: pe },
      { data: access, error: ae },
      { data: roles, error: re },
      { data: empresas, error: ee },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .order("full_name", { ascending: true, nullsFirst: false }),
      supabase.from("user_app_access").select("user_id, app_id"),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("empresas").select("id, nome").order("nome"),
    ]);
    const loadError = pe ?? ae ?? re ?? ee;
    if (loadError) toast.error(loadError.message);
    else {
      setUserCompanies(empresas ?? []);
      setProfiles((profs ?? []) as Profile[]);
      const map: Record<string, Set<string>> = {};
      (access ?? []).forEach((row) => {
        if (!map[row.user_id]) map[row.user_id] = new Set();
        map[row.user_id].add(row.app_id);
      });
      setAccessByUser(map);
      const rmap: Record<string, AppRole> = {};
      (roles ?? []).forEach((row) => {
        rmap[row.user_id as string] = (row.role as unknown) as AppRole;
      });
      setRolesByUser(rmap);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (open) load();
  }, [open]);

  useRealtimeTable(["profiles", "user_app_access", "user_roles"], load, { enabled: open });

  async function changeRole(userId: string, newRole: AppRole) {
    const { data, error } = await supabase.rpc("set_user_role", {
      target_user_id: userId,
      new_role: newRole as never,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    const res = data as { ok?: boolean; reason?: string } | null;
    if (res && res.ok === false) {
      toast.error(res.reason ?? "Não foi possível alterar o papel");
      return;
    }
    toast.success("Papel atualizado");
    setRolesByUser((m) => ({ ...m, [userId]: newRole }));
    load();
  }

  async function setStatus(userId: string, status: Profile["status"]) {
    const { error } = await supabase.from("profiles").update({ status }).eq("user_id", userId);
    if (error) toast.error(error.message);
    else {
      toast.success("Status atualizado");
      load();
    }
  }

  async function setAccessMode(userId: string, mode: Profile["access_mode"]) {
    const { error } = await supabase.from("profiles").update({ access_mode: mode }).eq("user_id", userId);
    if (error) toast.error(error.message);
    else load();
  }

  async function setVisibility(
    userId: string,
    field: "permitir_agenda" | "permitir_mural" | "permitir_links",
    value: boolean,
  ) {
    const { error } = await supabase
      .from("profiles")
      .update({ [field]: value } as never)
      .eq("user_id", userId);
    if (error) toast.error(error.message);
    else load();
  }

  function startEdit(p: Profile) {
    setEditing((e) => ({
      ...e,
      [p.user_id]: { full_name: p.full_name ?? "", phone: p.phone ?? "" },
    }));
  }

  function cancelEdit(userId: string) {
    setEditing((e) => {
      const n = { ...e };
      delete n[userId];
      return n;
    });
  }

  async function saveProfile(userId: string) {
    const draft = editing[userId];
    if (!draft) return;
    const full_name = draft.full_name.trim();
    const phone = draft.phone.trim();
    if (full_name && !full_name.includes(" ")) {
      toast.error("Informe nome e sobrenome");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (phone && (digits.length < 10 || digits.length > 15)) {
      toast.error("Telefone inválido (10 a 15 dígitos)");
      return;
    }
    setSavingId(userId);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: full_name || null, phone: phone || null })
      .eq("user_id", userId);
    setSavingId(null);
    if (error) toast.error(error.message);
    else {
      toast.success("Dados atualizados");
      cancelEdit(userId);
      load();
    }
  }

  async function toggleAppAccess(userId: string, appId: string, enabled: boolean) {
    const { error } = enabled
      ? await supabase.from("user_app_access").insert({ user_id: userId, app_id: appId })
      : await supabase.from("user_app_access").delete().eq("user_id", userId).eq("app_id", appId);
    if (error) toast.error(error.message);
    else load();
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Administração</SheetTitle>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="invites">Convites</TabsTrigger>
            <TabsTrigger value="requests">Solicitações</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
        <div className="mt-4 rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">🔄 Sincronizar apps do Lovable</p>
          <p>
            A lista de apps é populada automaticamente pelo Lovable. Sempre que você criar
            ou publicar um novo app, peça no chat:{" "}
            <span className="italic">"sincroniza meus apps"</span> que eu adiciono os novos
            aqui sem você precisar inserir manualmente.
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-2"
            onClick={async () => {
              const text = "sincroniza meus apps";
              let ok = false;
              try {
                if (navigator.clipboard && window.isSecureContext) {
                  await navigator.clipboard.writeText(text);
                  ok = true;
                }
              } catch {
                ok = false;
              }
              if (!ok) {
                try {
                  const ta = document.createElement("textarea");
                  ta.value = text;
                  ta.setAttribute("readonly", "");
                  ta.style.position = "fixed";
                  ta.style.top = "0";
                  ta.style.left = "0";
                  ta.style.opacity = "0";
                  document.body.appendChild(ta);
                  ta.focus();
                  ta.select();
                  ta.setSelectionRange(0, text.length);
                  ok = document.execCommand("copy");
                  document.body.removeChild(ta);
                } catch {
                  ok = false;
                }
              }
              if (ok) {
                toast.success("Comando copiado!", {
                  description: 'Cole "sincroniza meus apps" no chat do Lovable e envie.',
                });
              } else {
                toast.error("Não foi possível copiar. Copie manualmente: sincroniza meus apps");
              }
            }}
          >
            📋 Copiar comando "sincroniza meus apps"
          </Button>
        </div>

        {loading ? (
          <p className="py-6 text-sm text-muted-foreground">Carregando…</p>
        ) : profiles.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">Nenhum usuário ainda.</p>
        ) : (
          <div className="space-y-4 py-4">
            {profiles
              .filter((p) =>
                isCompanyAdmin && !isSuperAdmin
                  ? p.empresa_id === profileEmpresaId
                  : true,
              )
              .map((p) => (
              <Card key={p.user_id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {editing[p.user_id] ? (
                      <div className="space-y-2">
                        <Input
                          placeholder="Nome completo"
                          value={editing[p.user_id].full_name}
                          onChange={(e) =>
                            setEditing((s) => ({
                              ...s,
                              [p.user_id]: { ...s[p.user_id], full_name: e.target.value },
                            }))
                          }
                        />
                        <Input
                          placeholder="Telefone"
                          value={editing[p.user_id].phone}
                          onChange={(e) =>
                            setEditing((s) => ({
                              ...s,
                              [p.user_id]: {
                                ...s[p.user_id],
                                phone: formatPhoneBR(e.target.value),
                              },
                            }))
                          }
                        />
                        <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => saveProfile(p.user_id)}
                            disabled={savingId === p.user_id}
                          >
                            {savingId === p.user_id ? "Salvando…" : "Salvar"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancelEdit(p.user_id)}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium truncate">
                          {p.full_name || <span className="text-muted-foreground italic">Sem nome</span>}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                        {p.phone && (
                          <p className="text-xs text-muted-foreground">📞 {p.phone}</p>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="mt-1 text-xs text-primary hover:underline"
                        >
                          ✏️ Editar dados
                        </button>
                      </>
                    )}
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge
                      variant={
                        p.status === "approved"
                          ? "default"
                          : p.status === "pending"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {p.status === "approved"
                        ? "Aprovado"
                        : p.status === "pending"
                          ? "Pendente"
                          : "Negado"}
                    </Badge>
                      <RoleBadge
                        currentRole={rolesByUser[p.user_id] ?? "user"}
                        isSelf={currentUser?.id === p.user_id}
                        onChange={(r) => changeRole(p.user_id, r)}
                        allowedRoles={
                          isCompanyAdmin && !isSuperAdmin
                            ? ["company_admin", "moderator", "user"]
                            : undefined
                        }
                      />
                      {p.status_updated_at && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                          title={`Status: ${p.user_status ?? "—"}`}
                        >
                          <StatusDot status={p.user_status} />
                          {formatRelativeBR(p.status_updated_at)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {p.status !== "approved" && (
                      <Button size="sm" onClick={() => setStatus(p.user_id, "approved")}>
                        Aprovar
                      </Button>
                    )}
                    {p.status !== "denied" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDenyTarget(p)}
                      >
                        Negar
                      </Button>
                    )}
                  </div>
                </div>

                {isSuperAdmin && (
                  <UserCompanySelector userId={p.user_id} email={p.email} empresaId={p.empresa_id}
                    empresas={userCompanies} onSaved={() => void load()} />
                )}
                {p.status === "approved" && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Liberar todos os apps</span>
                      <Switch
                        checked={p.access_mode === "all"}
                        onCheckedChange={(v) => setAccessMode(p.user_id, v ? "all" : "specific")}
                      />
                    </div>
                    {p.access_mode === "specific" && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-xs text-muted-foreground">Apps liberados:</p>
                        {apps.map((a) => {
                          const enabled = accessByUser[p.user_id]?.has(a.id) ?? false;
                          return (
                            <label
                              key={a.id}
                              className="flex items-center justify-between text-sm py-1"
                            >
                              <span className="flex items-center gap-2">
                                <span className="text-lg leading-none">
                                  <AppIcon url={a.url} emoji={a.icon_emoji} />
                                </span>
                                {a.name}
                              </span>
                              <Switch
                                checked={enabled}
                                onCheckedChange={(v) => toggleAppAccess(p.user_id, a.id, v)}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                    <div className="space-y-1.5 pt-3 border-t border-border">
                      <p className="text-xs text-muted-foreground">Seções permitidas:</p>
                      <label className="flex items-center justify-between text-sm py-1">
                        <span>📅 Agenda Corporativa</span>
                        <Switch
                          checked={p.permitir_agenda}
                          onCheckedChange={(v) =>
                            setVisibility(p.user_id, "permitir_agenda", v)
                          }
                        />
                      </label>
                      <label className="flex items-center justify-between text-sm py-1">
                        <span>📌 Mural de Comunicados</span>
                        <Switch
                          checked={p.permitir_mural}
                          onCheckedChange={(v) =>
                            setVisibility(p.user_id, "permitir_mural", v)
                          }
                        />
                      </label>
                      <label className="flex items-center justify-between text-sm py-1">
                        <span>⚡ Links Rápidos</span>
                        <Switch
                          checked={p.permitir_links}
                          onCheckedChange={(v) =>
                            setVisibility(p.user_id, "permitir_links", v)
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
          </TabsContent>

          <TabsContent value="invites">
            <InvitesPanel
              apps={apps}
              prefill={invitePrefill}
              onPrefillConsumed={() => setInvitePrefill(null)}
            />
          </TabsContent>

          <TabsContent value="requests">
            <RequestsPanel
              onApproveAndInvite={(req) => {
                setInvitePrefill({ email: req.email, name: req.name });
                setActiveTab("invites");
              }}
            />
          </TabsContent>
        </Tabs>
      </SheetContent>
      <AlertDialog open={!!denyTarget} onOpenChange={(o) => !o && setDenyTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Negar acesso a {denyTarget?.email}?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação pode ser revertida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (denyTarget) setStatus(denyTarget.user_id, "denied");
                setDenyTarget(null);
              }}
            >
              Negar acesso
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}

/* ---------------- INVITES PANEL ---------------- */

type Invite = {
  id: string;
  code: string;
  email: string | null;
  access_mode: "all" | "specific";
  app_ids: string[];
  expires_at: string;
  max_uses: number;
  uses_count: number;
  revoked_at: string | null;
  created_at: string;
  mostrar_agenda: boolean;
  mostrar_mural: boolean;
  mostrar_links: boolean;
  calendar_mode: string;
  empresa_id: string | null;
  setor_id: string | null;
};

type Redemption = {
  id: string;
  invite_id: string;
  user_id: string;
  email: string;
  redeemed_at: string;
};

function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function InvitesPanel({
  apps,
  prefill,
  onPrefillConsumed,
}: {
  apps: App[];
  prefill?: { email: string; name: string } | null;
  onPrefillConsumed?: () => void;
}) {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Invite | null>(null);
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"all" | "specific">("all");
  const [selectedApps, setSelectedApps] = useState<Set<string>>(new Set());
  const [days, setDays] = useState(7);
  const [maxUses, setMaxUses] = useState(1);
  const [busy, setBusy] = useState(false);
  const [showAgenda, setShowAgenda] = useState(true);
  const [showMural, setShowMural] = useState(true);
  const [showLinks, setShowLinks] = useState(true);
  const [calMode, setCalMode] = useState<"calendario" | "folhinha">("calendario");
  const [revokeTarget, setRevokeTarget] = useState<Invite | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invite | null>(null);
  const [renewTarget, setRenewTarget] = useState<Invite | null>(null);
  const [renewDays, setRenewDays] = useState(7);
  const [renewBusy, setRenewBusy] = useState(false);
  const [scopeEmpresa, setScopeEmpresa] = useState<string | null>(null);
  const [scopeSetor, setScopeSetor] = useState<string | null>(null);

  useEffect(() => {
    if (prefill && prefill.email) {
      setEmail(prefill.email);
      toast.message("Convite pré-preenchido", {
        description: `Solicitação de ${prefill.name} (${prefill.email}).`,
      });
      onPrefillConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.email]);

  async function load() {
    setLoading(true);
    const [invRes, redRes] = await Promise.all([
      supabase.from("invites").select("*").order("created_at", { ascending: false }),
      supabase.from("invite_redemptions").select("*").order("redeemed_at", { ascending: false }),
    ]);
    if (invRes.error) toast.error(invRes.error.message);
    else setInvites((invRes.data ?? []) as Invite[]);
    if (!redRes.error) setRedemptions((redRes.data ?? []) as Redemption[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useRealtimeTable(["invites", "invite_redemptions"], load);

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const expires = new Date(Date.now() + days * 86400000).toISOString();
    const payload: any = {
      code: generateCode(),
      email: email.trim() || null,
      access_mode: mode,
      app_ids: mode === "specific" ? Array.from(selectedApps) : [],
      expires_at: expires,
      max_uses: maxUses,
      created_by: u.user!.id,
      mostrar_agenda: showAgenda,
      mostrar_mural: showMural,
      mostrar_links: showLinks,
      calendar_mode: calMode,
    };
    if (scopeEmpresa) payload.empresa_id = scopeEmpresa;
    if (scopeSetor) payload.setor_id = scopeSetor;
    const { error } = await supabase.from("invites").insert(payload);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Convite criado");
      setEmail("");
      setSelectedApps(new Set());
      load();
    }
  }

  async function revoke(id: string) {
    const { error } = await supabase
      .from("invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("invites").delete().eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  async function renewInvite(inv: Invite, days: number) {
    setRenewBusy(true);
    const expires = new Date(Date.now() + days * 86400000).toISOString();
    const { error } = await supabase
      .from("invites")
      .update({ expires_at: expires, uses_count: 0 })
      .eq("id", inv.id);
    setRenewBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(`Convite renovado por ${days} dias`);
      setRenewTarget(null);
      load();
    }
  }

  function statusOf(inv: Invite) {
    if (inv.revoked_at) return { label: "Revogado", variant: "destructive" as const };
    if (new Date(inv.expires_at) < new Date()) return { label: "Expirado", variant: "secondary" as const };
    if (inv.uses_count >= inv.max_uses) return { label: "Usado", variant: "secondary" as const };
    return { label: "Ativo", variant: "default" as const };
  }

  return (
    <div className="space-y-4 py-4">
      <Card className="p-4 space-y-3">
        <p className="font-medium text-sm">Gerar novo convite</p>
        <form onSubmit={createInvite} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="i-email" className="text-xs">Email (opcional — restringe a este email)</Label>
            <Input
              id="i-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="convidado@exemplo.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="i-days" className="text-xs">Validade (dias)</Label>
              <Input
                id="i-days"
                type="number"
                min={1}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-uses" className="text-xs">Usos máximos</Label>
              <Input
                id="i-uses"
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Cards de aplicativos visíveis ao entrar
            </p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Liberar todos os apps</span>
              <Switch
                checked={mode === "all"}
                onCheckedChange={(v) => setMode(v ? "all" : "specific")}
              />
            </div>
            {mode === "specific" && (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {selectedApps.size} de {apps.length} selecionados
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-primary hover:underline"
                      onClick={() => setSelectedApps(new Set(apps.map((a) => a.id)))}
                    >
                      Selecionar todos
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground hover:underline"
                      onClick={() => setSelectedApps(new Set())}
                    >
                      Limpar
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto border border-border rounded p-2">
                  {apps.length === 0 && (
                    <p className="text-xs text-muted-foreground">Nenhum app cadastrado</p>
                  )}
                  {apps.map((a) => {
                const checked = selectedApps.has(a.id);
                return (
                  <label key={a.id} className="flex items-center justify-between text-sm py-1">
                    <span className="flex items-center gap-2">
                      <span className="text-lg leading-none">
                        <AppIcon url={a.url} emoji={a.icon_emoji} />
                      </span>
                      {a.name}
                    </span>
                    <Switch
                      checked={checked}
                      onCheckedChange={(v) => {
                        const next = new Set(selectedApps);
                        if (v) next.add(a.id);
                        else next.delete(a.id);
                        setSelectedApps(next);
                      }}
                    />
                  </label>
                );
                  })}
                </div>
              </>
            )}
          </div>
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              O que o usuário verá ao entrar
            </p>
            <label className="flex items-center justify-between text-sm">
              <span>📅 Agenda Corporativa</span>
              <Switch checked={showAgenda} onCheckedChange={setShowAgenda} />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>📌 Mural de Comunicados</span>
              <Switch checked={showMural} onCheckedChange={setShowMural} />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>⚡ Links Rápidos</span>
              <Switch checked={showLinks} onCheckedChange={setShowLinks} />
            </label>
            {showAgenda && (
              <div className="space-y-1 pt-1">
                <Label className="text-xs">Visão do calendário</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalMode("calendario")}
                    className={`text-left rounded-md border p-2 text-sm transition-colors ${calMode === "calendario" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                  >
                    <div className="font-medium">🗓️ Calendário</div>
                    <div className="text-xs text-muted-foreground">Mês compacto + lista do dia.</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMode("folhinha")}
                    className={`text-left rounded-md border p-2 text-sm transition-colors ${calMode === "folhinha" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                  >
                    <div className="font-medium">📄 Folhinha</div>
                    <div className="text-xs text-muted-foreground">Grade do mês com eventos.</div>
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">O usuário pode trocar depois em “Meus dados”.</p>
              </div>
            )}
          </div>
          <InviteScopePicker
            empresaId={scopeEmpresa}
            setorId={scopeSetor}
            onChange={(e, s) => {
              setScopeEmpresa(e);
              setScopeSetor(s);
            }}
          />
          <Button type="submit" className="w-full" disabled={busy}>
            Gerar convite
          </Button>
        </form>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : invites.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum convite ainda.</p>
      ) : (
        <div className="space-y-2">
          {invites.map((inv) => {
            const st = statusOf(inv);
            return (
              <Card key={inv.id} className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-sm font-semibold">{inv.code}</code>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {inv.email ?? "Qualquer email"} •{" "}
                      {inv.access_mode === "all" ? "Todos os apps" : `${inv.app_ids.length} app(s)`} •{" "}
                      {inv.uses_count}/{inv.max_uses} usos
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Expira em {new Date(inv.expires_at).toLocaleString()}
                    </p>
                    {(() => {
                      const reds = redemptions.filter((r) => r.invite_id === inv.id);
                      if (reds.length === 0) {
                        return (
                          <p className="text-xs text-muted-foreground italic">
                            Nenhum resgate ainda
                          </p>
                        );
                      }
                      const isOpen = expanded.has(inv.id);
                      return (
                        <div className="space-y-1">
                          <button
                            type="button"
                            className="text-xs text-primary hover:underline"
                            onClick={() => {
                              const next = new Set(expanded);
                              if (isOpen) next.delete(inv.id);
                              else next.add(inv.id);
                              setExpanded(next);
                            }}
                          >
                            {isOpen ? "Ocultar" : "Ver"} {reds.length} resgate{reds.length > 1 ? "s" : ""}
                          </button>
                          {isOpen && (
                            <ul className="text-xs text-muted-foreground space-y-0.5 pl-2 border-l border-border">
                              {reds.map((r) => (
                                <li key={r.id} className="truncate">
                                  <span className="font-medium text-foreground">{r.email}</span>
                                  {" — "}
                                  {new Date(r.redeemed_at).toLocaleString()}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(inv.code, "Código copiado")}
                    >
                      Copiar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(buildInviteLink(inv.code), "Link copiado")}
                    >
                      Copiar link
                    </Button>
                    {inv.email && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const subject = encodeURIComponent("Seu convite para o JoinAI");
                          const body = encodeURIComponent(
                            `Olá!\n\nVocê foi convidado para acessar o JoinAI.\n\nCódigo: ${inv.code}\nLink: ${buildInviteLink(inv.code)}\n\nExpira em ${new Date(inv.expires_at).toLocaleString()}.`
                          );
                          window.open(`mailto:${inv.email}?subject=${subject}&body=${body}`);
                        }}
                      >
                        Enviar email
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const text = encodeURIComponent(
                          `Você foi convidado para o JoinAI.\nCódigo: ${inv.code}\nLink: ${buildInviteLink(inv.code)}`
                        );
                        window.open(`https://wa.me/?text=${text}`, "_blank");
                      }}
                    >
                      WhatsApp
                    </Button>
                    {!inv.revoked_at && (
                      <Button size="sm" variant="secondary" onClick={() => setRevokeTarget(inv)}>
                        Revogar
                      </Button>
                    )}
                    {!inv.revoked_at && new Date(inv.expires_at) < new Date() && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setRenewDays(7);
                          setRenewTarget(inv);
                        }}
                      >
                        🔄 Renovar
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setEditing(inv)}>
                      Editar
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(inv)}>
                      Excluir
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      {editing && (
        <EditInviteDialog
          invite={editing}
          apps={apps}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      <AlertDialog open={!!revokeTarget} onOpenChange={(o) => !o && setRevokeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar convite {revokeTarget?.code}?</AlertDialogTitle>
            <AlertDialogDescription>Ficará inválido imediatamente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (revokeTarget) revoke(revokeTarget.id);
                setRevokeTarget(null);
              }}
            >
              Revogar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir convite?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) remove(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={!!renewTarget} onOpenChange={(o) => !o && setRenewTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Renovar convite {renewTarget?.code}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="renew-days">Renovar por quantos dias?</Label>
            <Input
              id="renew-days"
              type="number"
              min={1}
              max={90}
              value={renewDays}
              onChange={(e) =>
                setRenewDays(Math.min(90, Math.max(1, Number(e.target.value) || 1)))
              }
            />
            <p className="text-xs text-muted-foreground">
              Reativa o convite e zera o contador de usos.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenewTarget(null)} disabled={renewBusy}>
              Cancelar
            </Button>
            <Button
              onClick={() => renewTarget && renewInvite(renewTarget, renewDays)}
              disabled={renewBusy}
            >
              {renewBusy ? "Renovando…" : "Renovar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditInviteDialog({
  invite,
  apps,
  onClose,
  onSaved,
}: {
  invite: Invite;
  apps: App[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(invite.email ?? "");
  const [mode, setMode] = useState<"all" | "specific">(invite.access_mode);
  const [selectedApps, setSelectedApps] = useState<Set<string>>(
    new Set(invite.app_ids ?? []),
  );
  const [expiresAt, setExpiresAt] = useState<string>(() => {
    const d = new Date(invite.expires_at);
    const tz = d.getTime() - d.getTimezoneOffset() * 60000;
    return new Date(tz).toISOString().slice(0, 16);
  });
  const [maxUses, setMaxUses] = useState(invite.max_uses);
  const [showAgenda, setShowAgenda] = useState(invite.mostrar_agenda);
  const [showMural, setShowMural] = useState(invite.mostrar_mural);
  const [showLinks, setShowLinks] = useState(invite.mostrar_links);
  const [calMode, setCalMode] = useState<"calendario" | "folhinha">(
    (invite.calendar_mode as "calendario" | "folhinha") ?? "calendario",
  );
  const [busy, setBusy] = useState(false);
  const [scopeEmpresa, setScopeEmpresa] = useState<string | null>(invite.empresa_id ?? null);
  const [scopeSetor, setScopeSetor] = useState<string | null>(invite.setor_id ?? null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const updatePayload: any = {
        email: email.trim() || null,
        access_mode: mode,
        app_ids: mode === "specific" ? Array.from(selectedApps) : [],
        expires_at: new Date(expiresAt).toISOString(),
        max_uses: maxUses,
        mostrar_agenda: showAgenda,
        mostrar_mural: showMural,
        mostrar_links: showLinks,
        calendar_mode: calMode,
        empresa_id: scopeEmpresa,
        setor_id: scopeSetor,
      };
    const { error } = await supabase
      .from("invites")
      .update(updatePayload)
      .eq("id", invite.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Convite atualizado");
      onSaved();
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar convite • {invite.code}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Email (opcional)</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="convidado@exemplo.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Expira em</Label>
              <Input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Usos máximos</Label>
              <Input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Cards de aplicativos visíveis
            </p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Liberar todos os apps</span>
              <Switch
                checked={mode === "all"}
                onCheckedChange={(v) => setMode(v ? "all" : "specific")}
              />
            </div>
            {mode === "specific" && (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {selectedApps.size} de {apps.length} selecionados
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-primary hover:underline"
                      onClick={() =>
                        setSelectedApps(new Set(apps.map((a) => a.id)))
                      }
                    >
                      Selecionar todos
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground hover:underline"
                      onClick={() => setSelectedApps(new Set())}
                    >
                      Limpar
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto border border-border rounded p-2">
                  {apps.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Nenhum app cadastrado
                    </p>
                  )}
                  {apps.map((a) => {
                    const checked = selectedApps.has(a.id);
                    return (
                      <label
                        key={a.id}
                        className="flex items-center justify-between text-sm py-1"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-lg leading-none">
                            <AppIcon url={a.url} emoji={a.icon_emoji} />
                          </span>
                          {a.name}
                        </span>
                        <Switch
                          checked={checked}
                          onCheckedChange={(v) => {
                            const next = new Set(selectedApps);
                            if (v) next.add(a.id);
                            else next.delete(a.id);
                            setSelectedApps(next);
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              O que o usuário verá ao entrar
            </p>
            <label className="flex items-center justify-between text-sm">
              <span>📅 Agenda Corporativa</span>
              <Switch checked={showAgenda} onCheckedChange={setShowAgenda} />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>📌 Mural de Comunicados</span>
              <Switch checked={showMural} onCheckedChange={setShowMural} />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>⚡ Links Rápidos</span>
              <Switch checked={showLinks} onCheckedChange={setShowLinks} />
            </label>
            {showAgenda && (
              <div className="space-y-1 pt-1">
                <Label className="text-xs">Visão do calendário</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalMode("calendario")}
                    className={`text-left rounded-md border p-2 text-sm transition-colors ${calMode === "calendario" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                  >
                    <div className="font-medium">🗓️ Calendário</div>
                    <div className="text-xs text-muted-foreground">
                      Mês compacto + lista do dia.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMode("folhinha")}
                    className={`text-left rounded-md border p-2 text-sm transition-colors ${calMode === "folhinha" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                  >
                    <div className="font-medium">📄 Folhinha</div>
                    <div className="text-xs text-muted-foreground">
                      Grade do mês com eventos.
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
          <InviteScopePicker
            empresaId={scopeEmpresa}
            setorId={scopeSetor}
            onChange={(e, s) => {
              setScopeEmpresa(e);
              setScopeSetor(s);
            }}
          />
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- REQUESTS PANEL ---------------- */

type InviteRequest = {
  id: string;
  email: string;
  name: string;
  reason: string;
  status: string;
  created_at: string;
};

function RequestsPanel({
  onApproveAndInvite,
}: {
  onApproveAndInvite?: (req: InviteRequest) => void;
}) {
  const [requests, setRequests] = useState<InviteRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InviteRequest | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("invite_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setRequests((data ?? []) as InviteRequest[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useRealtimeTable("invite_requests", load);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("invite_requests").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("invite_requests").delete().eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  return (
    <div className="space-y-3 py-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma solicitação.</p>
      ) : (
        requests.map((r) => (
          <Card key={r.id} className="p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="font-medium text-sm truncate">{r.name}</p>
                <p className="text-xs text-muted-foreground truncate">{r.email}</p>
                {r.reason && <p className="text-xs">{r.reason}</p>}
                <Badge variant={r.status === "pending" ? "secondary" : "default"}>
                  {r.status}
                </Badge>
              </div>
              <div className="flex flex-col gap-1 flex-shrink-0">
                {r.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      onClick={async () => {
                        await setStatus(r.id, "handled");
                        onApproveAndInvite?.(r);
                      }}
                    >
                      ✉️ Aprovar e convidar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setStatus(r.id, "handled")}
                    >
                      Marcar tratada
                    </Button>
                  </>
                )}
                <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(r)}>
                  Excluir
                </Button>
              </div>
            </div>
          </Card>
        ))
      )}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir solicitação de {deleteTarget?.email}?</AlertDialogTitle>
            <AlertDialogDescription>Será removida permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) remove(deleteTarget.id);
                setDeleteTarget(null);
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
function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const options: { value: Theme; label: string; icon: string }[] = [
    { value: "light", label: "Claro", icon: "☀️" },
    { value: "dark", label: "Escuro", icon: "🌙" },
    { value: "candy", label: "Multicor", icon: "🌈" },
    { value: "calm", label: "Calmo", icon: "🍃" },
  ];
  const current = options.find((o) => o.value === theme) ?? options[1];
  function cycle() {
    const idx = options.findIndex((o) => o.value === theme);
    setTheme(options[(idx + 1) % options.length].value);
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={cycle}
      title={`Tema: ${current.label} (clique para alternar)`}
      aria-label={`Tema atual: ${current.label}`}
    >
      <span className="text-base">{current.icon}</span>
      <span className="hidden sm:inline ml-1">{current.label}</span>
    </Button>
  );
}

function ThemeMenuItem() {
  const { theme, setTheme } = useTheme();
  const options: { value: Theme; label: string; icon: string }[] = [
    { value: "light", label: "Claro", icon: "☀️" },
    { value: "dark", label: "Escuro", icon: "🌙" },
    { value: "candy", label: "Multicor", icon: "🌈" },
    { value: "calm", label: "Calmo", icon: "🍃" },
  ];
  const idx = options.findIndex((o) => o.value === theme);
  const next = options[(idx + 1) % options.length];
  const current = options[idx] ?? options[1];
  return (
    <DropdownMenuItem onSelect={() => setTheme(next.value)}>
      {current.icon} Tema: {current.label}
    </DropdownMenuItem>
  );
}

function Greeting({ email, reloadKey = 0 }: { email: string; reloadKey?: number }) {
  const [now, setNow] = useState(() => new Date());
  const { user } = useAuth();
  const [firstName, setFirstName] = useState<string>("");
  const [birthday, setBirthday] = useState<string | null>(null);
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name, data_nascimento, exibir_aniversario")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        const fn = (data?.full_name ?? "").trim().split(/\s+/)[0] ?? "";
        setFirstName(fn);
        setBirthday(
          data?.exibir_aniversario === false ? null : data?.data_nascimento ?? null,
        );
      });
  }, [user, reloadKey]);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  void email;
  const h = now.getHours();
  const saudacao =
    h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const emoji = h < 12 ? "☀️" : h < 18 ? "🌤️" : "🌙";
  const wd = now.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  const mes = now.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  const data = `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${now.getDate()} ${mes}`;
  return (
    <div className="leading-tight min-w-0">
      <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-foreground truncate">
        <span aria-hidden className="mr-1.5">{emoji}</span>
        {saudacao}
        {firstName ? `, ${firstName}` : ""}
        {isBirthdayToday(birthday) && (
          <span title="Feliz aniversário!" className="ml-1.5">🎂</span>
        )}
      </h2>
      <div className="mt-0.5 flex items-center gap-x-1.5 text-xs text-muted-foreground min-w-0 overflow-hidden whitespace-nowrap">
        <span>{data}</span>
        <span aria-hidden>·</span>
        <WeatherWidget />
      </div>
    </div>
  );
}

function MyProfileDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [exibirAniversario, setExibirAniversario] = useState(true);
  const [mostrarAgenda, setMostrarAgenda] = useState(true);
  const [mostrarMural, setMostrarMural] = useState(true);
  const [mostrarLinks, setMostrarLinks] = useState(true);
  const [permitirAgenda, setPermitirAgenda] = useState(true);
  const [permitirMural, setPermitirMural] = useState(true);
  const [permitirLinks, setPermitirLinks] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { mode: calendarMode, setMode: setCalendarMode } = useCalendarMode();

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else {
          const row = data as Record<string, unknown> | null;
          setFullName((row?.full_name as string) ?? "");
          setPhone((row?.phone as string) ?? "");
          setEmail((row?.email as string) ?? user.email ?? "");
          setCompany((row?.company as string) ?? "");
          setDataNascimento((row?.data_nascimento as string) ?? "");
          setExibirAniversario((row?.exibir_aniversario as boolean) ?? true);
          setMostrarAgenda((row?.mostrar_agenda as boolean) ?? true);
          setMostrarMural((row?.mostrar_mural as boolean) ?? true);
          setMostrarLinks((row?.mostrar_links as boolean) ?? true);
          setPermitirAgenda((row?.permitir_agenda as boolean) ?? true);
          setPermitirMural((row?.permitir_mural as boolean) ?? true);
          setPermitirLinks((row?.permitir_links as boolean) ?? true);
          const cm = (row?.calendar_mode as string) ?? "calendario";
          if (cm === "folhinha" || cm === "calendario") setCalendarMode(cm);
        }
        setLoading(false);
      });
  }, [open, user]);

  async function save() {
    if (!user) return;
    const name = fullName.trim();
    const tel = phone.trim();
    if (!name.includes(" ")) {
      toast.error("Informe nome e sobrenome");
      return;
    }
    const digits = tel.replace(/\D/g, "");
    if (tel && (digits.length < 10 || digits.length > 15)) {
      toast.error("Telefone inválido (10 a 15 dígitos)");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: name,
        phone: tel || null,
        company: company.trim() || null,
        data_nascimento: dataNascimento || null,
        exibir_aniversario: exibirAniversario,
        mostrar_agenda: mostrarAgenda,
        mostrar_mural: mostrarMural,
        mostrar_links: mostrarLinks,
        calendar_mode: calendarMode,
      })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Dados atualizados");
      onSaved?.();
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Meus dados</DialogTitle>
        </DialogHeader>
        {loading ? (
          <p className="text-sm text-muted-foreground py-6">Carregando…</p>
        ) : (
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>E-mail</Label>
              <Input value={email} disabled />
              <p className="text-xs text-muted-foreground">
                O e-mail não pode ser alterado.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="my-name">Nome completo</Label>
              <Input
                id="my-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nome e sobrenome"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="my-phone">Telefone</Label>
              <Input
                id="my-phone"
                value={phone}
                onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                placeholder="(11) 99999-9999"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="my-company">Empresa</Label>
              <Input
                id="my-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Nome da sua empresa"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="my-birth">Data de nascimento</Label>
              <Input
                id="my-birth"
                type="date"
                value={dataNascimento}
                onChange={(e) => setDataNascimento(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exibirAniversario}
                  onChange={(e) => setExibirAniversario(e.target.checked)}
                />
                Exibir aniversário para a equipe
              </label>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-border">
              <Label>Seções visíveis para você</Label>
              <p className="text-xs text-muted-foreground">
                Escolha o que aparece na sua tela. Itens bloqueados pelo administrador ficam desativados.
              </p>
              <label className="flex items-center justify-between text-sm py-1">
                <span className={permitirAgenda ? "" : "text-muted-foreground"}>
                  📅 Agenda Corporativa
                  {!permitirAgenda && (
                    <span className="ml-1 text-[10px] uppercase">(bloqueado)</span>
                  )}
                </span>
                <Switch
                  checked={permitirAgenda && mostrarAgenda}
                  disabled={!permitirAgenda}
                  onCheckedChange={setMostrarAgenda}
                />
              </label>
              <label className="flex items-center justify-between text-sm py-1">
                <span className={permitirMural ? "" : "text-muted-foreground"}>
                  📌 Mural de Comunicados
                  {!permitirMural && (
                    <span className="ml-1 text-[10px] uppercase">(bloqueado)</span>
                  )}
                </span>
                <Switch
                  checked={permitirMural && mostrarMural}
                  disabled={!permitirMural}
                  onCheckedChange={setMostrarMural}
                />
              </label>
              <label className="flex items-center justify-between text-sm py-1">
                <span className={permitirLinks ? "" : "text-muted-foreground"}>
                  ⚡ Links Rápidos
                  {!permitirLinks && (
                    <span className="ml-1 text-[10px] uppercase">(bloqueado)</span>
                  )}
                </span>
                <Switch
                  checked={permitirLinks && mostrarLinks}
                  disabled={!permitirLinks}
                  onCheckedChange={setMostrarLinks}
                />
              </label>
              {permitirAgenda && mostrarAgenda && (
                <div className="pt-3 border-t border-border space-y-1.5">
                  <Label className="text-sm">Visão do calendário</Label>
                  <p className="text-xs text-muted-foreground">
                    Escolha como o botão 🗓️ Calendário abre.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCalendarMode("calendario")}
                      className={`text-left rounded-md border p-2 text-sm transition-colors ${
                        calendarMode === "calendario"
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="font-medium">🗓️ Calendário</div>
                      <div className="text-xs text-muted-foreground">
                        Mês compacto + lista do dia.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarMode("folhinha")}
                      className={`text-left rounded-md border p-2 text-sm transition-colors ${
                        calendarMode === "folhinha"
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="font-medium">📄 Folhinha</div>
                      <div className="text-xs text-muted-foreground">
                        Grade do mês com eventos por dia.
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || loading}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- CALCULATOR ---------------- */

function CalculatorButton() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener("hub:open-calculator", h);
    return () => window.removeEventListener("hub:open-calculator", h);
  }, []);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        title="Calculadora"
        className="hidden md:inline-flex"
      >
        🧮 <span className="hidden sm:inline ml-1">Calculadora</span>
      </Button>
      <CalculatorDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function CalculatorDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [display, setDisplay] = useState("0");
  const [previous, setPrevious] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingNew, setWaitingNew] = useState(false);

  function inputDigit(d: string) {
    if (waitingNew) {
      setDisplay(d);
      setWaitingNew(false);
    } else {
      setDisplay(display === "0" ? d : display + d);
    }
  }

  function inputDot() {
    if (waitingNew) {
      setDisplay("0.");
      setWaitingNew(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  }

  function clearAll() {
    setDisplay("0");
    setPrevious(null);
    setOperator(null);
    setWaitingNew(false);
  }

  function toggleSign() {
    if (display === "0") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : "-" + display);
  }

  function percent() {
    const v = parseFloat(display);
    if (!isNaN(v)) setDisplay(String(v / 100));
  }

  function compute(a: number, b: number, op: string): number {
    switch (op) {
      case "+": return a + b;
      case "−": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      default: return b;
    }
  }

  function chooseOp(op: string) {
    const current = parseFloat(display);
    if (previous !== null && operator && !waitingNew) {
      const result = compute(previous, current, operator);
      const formatted = Number.isFinite(result) ? String(+result.toFixed(10)) : "Erro";
      setDisplay(formatted);
      setPrevious(Number.isFinite(result) ? result : null);
    } else {
      setPrevious(current);
    }
    setOperator(op);
    setWaitingNew(true);
  }

  function equals() {
    if (previous === null || operator === null) return;
    const current = parseFloat(display);
    const result = compute(previous, current, operator);
    setDisplay(Number.isFinite(result) ? String(+result.toFixed(10)) : "Erro");
    setPrevious(null);
    setOperator(null);
    setWaitingNew(true);
  }

  function backspace() {
    if (waitingNew) return;
    setDisplay(display.length <= 1 || (display.length === 2 && display.startsWith("-")) ? "0" : display.slice(0, -1));
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key >= "0" && e.key <= "9") inputDigit(e.key);
      else if (e.key === ".") inputDot();
      else if (e.key === "+") chooseOp("+");
      else if (e.key === "-") chooseOp("−");
      else if (e.key === "*") chooseOp("×");
      else if (e.key === "/") { e.preventDefault(); chooseOp("÷"); }
      else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); equals(); }
      else if (e.key === "Backspace") backspace();
      else if (e.key === "Escape") clearAll();
      else if (e.key === "%") percent();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, display, previous, operator, waitingNew]);

  const buttons: Array<{ label: string; onClick: () => void; variant?: "default" | "secondary" | "outline" | "ghost"; className?: string }> = [
    { label: "C", onClick: clearAll, variant: "secondary" },
    { label: "±", onClick: toggleSign, variant: "secondary" },
    { label: "%", onClick: percent, variant: "secondary" },
    { label: "÷", onClick: () => chooseOp("÷"), variant: "default" },
    { label: "7", onClick: () => inputDigit("7"), variant: "outline" },
    { label: "8", onClick: () => inputDigit("8"), variant: "outline" },
    { label: "9", onClick: () => inputDigit("9"), variant: "outline" },
    { label: "×", onClick: () => chooseOp("×"), variant: "default" },
    { label: "4", onClick: () => inputDigit("4"), variant: "outline" },
    { label: "5", onClick: () => inputDigit("5"), variant: "outline" },
    { label: "6", onClick: () => inputDigit("6"), variant: "outline" },
    { label: "−", onClick: () => chooseOp("−"), variant: "default" },
    { label: "1", onClick: () => inputDigit("1"), variant: "outline" },
    { label: "2", onClick: () => inputDigit("2"), variant: "outline" },
    { label: "3", onClick: () => inputDigit("3"), variant: "outline" },
    { label: "+", onClick: () => chooseOp("+"), variant: "default" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle>🧮 Calculadora</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-md border bg-muted px-4 py-3 text-right font-mono text-3xl truncate">
            {display}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {buttons.map((b) => (
              <Button key={b.label} variant={b.variant} onClick={b.onClick} className="h-12 text-lg">
                {b.label}
              </Button>
            ))}
            <Button variant="outline" onClick={() => inputDigit("0")} className="h-12 text-lg col-span-2">
              0
            </Button>
            <Button variant="outline" onClick={inputDot} className="h-12 text-lg">
              .
            </Button>
            <Button onClick={equals} className="h-12 text-lg">
              =
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Dica: use o teclado (0-9, + − × ÷, Enter, Esc, ⌫)
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
