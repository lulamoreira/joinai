export type ChatMessage = {
  id: string;
  channel: string | null;
  dm_from: string | null;
  dm_to: string | null;
  group_id: string | null;
  setor_id: string | null;
  empresa_id: string | null;
  content: string | null;
  gif_url: string | null;
  gif_preview: string | null;
  reply_to: string | null;
  reply_preview: string | null;
  edited: boolean;
  edited_at: string | null;
  reactions: Record<string, string[]>;
  criado_por: string;
  created_at: string;
};

export type ChatScope =
  | { kind: "geral" }
  | { kind: "setor"; setorId: string; empresaId: string | null }
  | { kind: "dm"; other: string }
  | { kind: "group"; groupId: string };

export function scopeKey(scope: ChatScope): string {
  if (scope.kind === "geral") return "geral";
  if (scope.kind === "setor") return `setor:${scope.setorId}`;
  if (scope.kind === "dm") return `dm:${scope.other.toLowerCase()}`;
  return `group:${scope.groupId}`;
}

export function readKey(scope: ChatScope, myEmail: string): string {
  if (scope.kind === "geral") return `chat_read_geral_${myEmail}`;
  if (scope.kind === "setor")
    return `chat_read_setor_${myEmail}_${scope.setorId}`;
  if (scope.kind === "dm")
    return `chat_read_dm_${myEmail}_${scope.other.toLowerCase()}`;
  return `chat_read_group_${myEmail}_${scope.groupId}`;
}

export function formatRelative(ts: string): string {
  const d = new Date(ts);
  const diffSec = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (diffSec < 45) return "agora";
  if (diffSec < 3600) return `há ${Math.floor(diffSec / 60)} min`;
  const sameDay =
    d.toDateString() === new Date().toDateString();
  if (sameDay) {
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function avatarColor(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = (hash * 31 + email.charCodeAt(i)) | 0;
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue} 65% 50%)`;
}

export function previewOf(m: ChatMessage): string {
  if (m.gif_url) return "GIF";
  return (m.content ?? "").slice(0, 80);
}

/* -------------------------------------------------------------- */
/* Notification settings (per-device, localStorage)                */
/* -------------------------------------------------------------- */

export type ChatNotifSettings = {
  os: boolean;
  blink: boolean;
  toast: boolean;
};

const NOTIF_KEY = "chat_notif_settings_v1";

export function loadNotifSettings(): ChatNotifSettings {
  if (typeof localStorage === "undefined") {
    return { os: true, blink: true, toast: true };
  }
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (!raw) return { os: true, blink: true, toast: true };
    const v = JSON.parse(raw);
    return {
      os: v.os !== false,
      blink: v.blink !== false,
      toast: v.toast !== false,
    };
  } catch {
    return { os: true, blink: true, toast: true };
  }
}

export function saveNotifSettings(s: ChatNotifSettings) {
  try {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(s));
    window.dispatchEvent(new CustomEvent("hub:chat-notif-settings"));
  } catch {
    /* noop */
  }
}

/** Scope encoded in `hub:chat-open` CustomEvent detail. */
export type ChatOpenDetail = {
  scope?: ChatScope;
};