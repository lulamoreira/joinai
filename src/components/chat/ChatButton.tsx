import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useAllChatMessages } from "./useChat";
import { ChatPanel } from "./ChatPanel";
import {
  readKey,
  previewOf,
  loadNotifSettings,
  type ChatNotifSettings,
  type ChatScope,
} from "./types";
import { toast } from "sonner";

export function ChatButton() {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const { items, loading } = useAllChatMessages();
  const [open, setOpen] = useState(false);
  // Tick so unread re-evaluates when localStorage updates after opening
  const [tick, setTick] = useState(0);
  const [notif, setNotif] = useState<ChatNotifSettings>(() => loadNotifSettings());

  useEffect(() => {
    function onChange() {
      setNotif(loadNotifSettings());
    }
    window.addEventListener("hub:chat-notif-settings", onChange);
    return () => window.removeEventListener("hub:chat-notif-settings", onChange);
  }, []);

  useEffect(() => {
    if (!open) setTick((t) => t + 1);
  }, [open]);

  // When the panel opens (or tab becomes visible while it's open), close any
  // lingering OS notifications — the user has clearly seen the messages.
  useEffect(() => {
    if (open) dismissAllSurfaced();
    function onVis() {
      if (document.visibilityState !== "visible") return;
      // Returning to the tab → OS notifications are noise. Dismiss them all.
      // If the chat is also open, dismiss in-app toasts too (messages are read).
      openNotificationsRef.current.forEach((n) => {
        try { n.close(); } catch { /* noop */ }
      });
      openNotificationsRef.current.clear();
      if (open) {
        toastIdsRef.current.forEach((id) => {
          try { toast.dismiss(id); } catch { /* noop */ }
        });
        toastIdsRef.current.clear();
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [open]);

  useEffect(() => {
    if (!open || !myEmail || loading) return;
    try {
      let geralMax = 0;
      const dmMax = new Map<string, number>();
      const groupMax = new Map<string, number>();
      const setorMax = new Map<string, number>();

      for (const m of items) {
        const ts = new Date(m.created_at).getTime();
        if (!Number.isFinite(ts) || ts <= 0) continue;

        if (m.channel === "geral") {
          geralMax = Math.max(geralMax, ts);
          continue;
        }
        if (m.channel === "setor" && m.setor_id) {
          setorMax.set(m.setor_id, Math.max(setorMax.get(m.setor_id) ?? 0, ts));
          continue;
        }

        if (m.group_id) {
          groupMax.set(m.group_id, Math.max(groupMax.get(m.group_id) ?? 0, ts));
          continue;
        }

        const other =
          (m.dm_from ?? "").toLowerCase() === myEmail.toLowerCase()
            ? (m.dm_to ?? "")
            : (m.dm_from ?? "");
        if (!other) continue;
        dmMax.set(other.toLowerCase(), Math.max(dmMax.get(other.toLowerCase()) ?? 0, ts));
      }

      if (geralMax > 0) {
        localStorage.setItem(readKey({ kind: "geral" }, myEmail), String(geralMax));
      }
      setorMax.forEach((ts, setorId) => {
        localStorage.setItem(
          readKey({ kind: "setor", setorId, empresaId: null }, myEmail),
          String(ts),
        );
      });
      dmMax.forEach((ts, other) => {
        localStorage.setItem(readKey({ kind: "dm", other }, myEmail), String(ts));
      });
      groupMax.forEach((ts, groupId) => {
        localStorage.setItem(readKey({ kind: "group", groupId }, myEmail), String(ts));
      });

      if (seenIdsRef.current) {
        items.forEach((m) => seenIdsRef.current?.add(m.id));
      }
      // The panel is open and we just persisted read-up-to timestamps for every
      // visible scope — anything previously surfaced is now read. Tear down all
      // remaining toast / OS notifications in the same flow so the "Nova
      // mensagem" surface clears immediately.
      dismissAllSurfaced();
      setTick((t) => t + 1);
    } catch {
      /* noop */
    }
  }, [open, myEmail, loading, items]);

  const unread = useMemo(() => {
    if (!myEmail) return 0;
    let geralLast = 0;
    try {
      geralLast = parseInt(localStorage.getItem(readKey({ kind: "geral" }, myEmail)) ?? "0", 10);
    } catch {
      /* noop */
    }
    let count = 0;
    const dmLastCache = new Map<string, number>();
    const groupLastCache = new Map<string, number>();
    const setorLastCache = new Map<string, number>();
    for (const m of items) {
      const ts = new Date(m.created_at).getTime();
      if (m.channel === "geral") {
        if (m.criado_por !== myEmail && ts > geralLast) count += 1;
      } else if (m.channel === "setor" && m.setor_id) {
        if (m.criado_por === myEmail) continue;
        const k = m.setor_id;
        let last = setorLastCache.get(k);
        if (last === undefined) {
          try {
            last = parseInt(
              localStorage.getItem(
                readKey({ kind: "setor", setorId: k, empresaId: null }, myEmail),
              ) ?? "0",
              10,
            );
          } catch {
            last = 0;
          }
          setorLastCache.set(k, last);
        }
        if (ts > last) count += 1;
      } else if (m.dm_to === myEmail) {
        const k = (m.dm_from ?? "").toLowerCase();
        let last = dmLastCache.get(k);
        if (last === undefined) {
          try {
            last = parseInt(
              localStorage.getItem(readKey({ kind: "dm", other: m.dm_from ?? "" }, myEmail)) ?? "0",
              10,
            );
          } catch {
            last = 0;
          }
          dmLastCache.set(k, last);
        }
        if (ts > last) count += 1;
      } else if (m.group_id && m.criado_por !== myEmail) {
        const k = m.group_id;
        let last = groupLastCache.get(k);
        if (last === undefined) {
          try {
            last = parseInt(
              localStorage.getItem(readKey({ kind: "group", groupId: k }, myEmail)) ?? "0",
              10,
            );
          } catch {
            last = 0;
          }
          groupLastCache.set(k, last);
        }
        if (ts > last) count += 1;
      }
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, myEmail, tick]);

  // ---- OS notifications + tab title badge (blinking) ----
  const seenIdsRef = useRef<Set<string> | null>(null);
  // High-water mark of the last message we ever surfaced as a notification.
  // Persisted per user so reloads / duplicate realtime events never replay
  // toasts or OS notifications for messages that already triggered once.
  const notifiedKey = (email: string) => `hub:chat:lastNotifiedAt:${email.toLowerCase()}`;
  const notifiedIdsKey = (email: string) => `hub:chat:notifiedIds:${email.toLowerCase()}`;
  const lastNotifiedAtRef = useRef<number>(0);
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  // Track open OS notifications + sonner toast IDs per message so we can
  // dismiss them once the underlying message is marked as read.
  const openNotificationsRef = useRef<Map<string, Notification>>(new Map());
  const toastIdsRef = useRef<Map<string, string | number>>(new Map());
  function dismissAllSurfaced() {
    openNotificationsRef.current.forEach((n) => {
      try { n.close(); } catch { /* noop */ }
    });
    openNotificationsRef.current.clear();
    toastIdsRef.current.forEach((id) => {
      try { toast.dismiss(id); } catch { /* noop */ }
    });
    toastIdsRef.current.clear();
  }
  const baseTitleRef = useRef<string>(
    typeof document !== "undefined" ? document.title.replace(/^\(\d+\)\s*/, "") : "",
  );
  const blinkRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hydrate persisted notification high-water mark + recent ID set
  useEffect(() => {
    if (!myEmail) return;
    try {
      lastNotifiedAtRef.current = parseInt(
        localStorage.getItem(notifiedKey(myEmail)) ?? "0",
        10,
      ) || 0;
      const raw = localStorage.getItem(notifiedIdsKey(myEmail));
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) notifiedIdsRef.current = new Set(arr);
      }
    } catch {
      /* noop */
    }
  }, [myEmail]);

  // Ask permission once
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      try {
        Notification.requestPermission();
      } catch {
        /* noop */
      }
    }
  }, []);

  // Detect newly arrived messages addressed to me and fire OS notification
  useEffect(() => {
    if (!myEmail || loading) return;
    if (seenIdsRef.current === null) {
      // First settled load: seed only messages that are still effectively unread,
      // so older already-read items never replay as "new" after a reload.
      const seeded = new Set<string>();
      for (const m of items) {
        const ts = new Date(m.created_at).getTime();
        if (m.channel === "geral") {
          let lastRead = 0;
          try {
            lastRead = parseInt(
              localStorage.getItem(readKey({ kind: "geral" }, myEmail)) ?? "0",
              10,
            );
          } catch {
            lastRead = 0;
          }
          if (m.criado_por === myEmail || ts <= lastRead) seeded.add(m.id);
          continue;
        }

        if (m.channel === "setor" && m.setor_id) {
          let lastRead = 0;
          try {
            lastRead = parseInt(
              localStorage.getItem(
                readKey({ kind: "setor", setorId: m.setor_id, empresaId: null }, myEmail),
              ) ?? "0",
              10,
            );
          } catch {
            lastRead = 0;
          }
          if (m.criado_por === myEmail || ts <= lastRead) seeded.add(m.id);
          continue;
        }

        if (m.group_id) {
          let lastRead = 0;
          try {
            lastRead = parseInt(
              localStorage.getItem(readKey({ kind: "group", groupId: m.group_id }, myEmail)) ?? "0",
              10,
            );
          } catch {
            lastRead = 0;
          }
          if (m.criado_por === myEmail || ts <= lastRead) seeded.add(m.id);
          continue;
        }

        const incomingDm = (m.dm_to ?? "").toLowerCase() === myEmail.toLowerCase();
        let lastRead = 0;
        try {
          lastRead = parseInt(
            localStorage.getItem(readKey({ kind: "dm", other: m.dm_from ?? "" }, myEmail)) ?? "0",
            10,
          );
        } catch {
          lastRead = 0;
        }
        if (!incomingDm || ts <= lastRead) seeded.add(m.id);
      }
      seenIdsRef.current = seeded;
      return;
    }
    const seen = seenIdsRef.current;
    for (const m of items) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      if (m.criado_por === myEmail) continue;
      const forMe =
        m.channel === "geral" ||
        m.channel === "setor" ||
        (m.dm_to ?? "").toLowerCase() === myEmail.toLowerCase() ||
        !!m.group_id;
      if (!forMe) continue;
      // Persistent guard: never replay old/duplicate notifications across
      // reloads or repeated realtime events.
      const ts = new Date(m.created_at).getTime();
      if (!Number.isFinite(ts)) continue;
      if (ts <= lastNotifiedAtRef.current) continue;
      if (notifiedIdsRef.current.has(m.id)) continue;
      notifiedIdsRef.current.add(m.id);
      lastNotifiedAtRef.current = Math.max(lastNotifiedAtRef.current, ts);
      try {
        localStorage.setItem(notifiedKey(myEmail), String(lastNotifiedAtRef.current));
        // Cap to last 500 IDs to keep storage bounded
        const idsArr = Array.from(notifiedIdsRef.current);
        const trimmed = idsArr.length > 500 ? idsArr.slice(idsArr.length - 500) : idsArr;
        if (trimmed.length !== idsArr.length) {
          notifiedIdsRef.current = new Set(trimmed);
        }
        localStorage.setItem(notifiedIdsKey(myEmail), JSON.stringify(trimmed));
      } catch {
        /* noop */
      }
      const scope: ChatScope =
        m.channel === "geral"
          ? { kind: "geral" }
          : m.channel === "setor" && m.setor_id
            ? { kind: "setor", setorId: m.setor_id, empresaId: m.empresa_id ?? null }
          : m.group_id
            ? { kind: "group", groupId: m.group_id }
            : { kind: "dm", other: m.dm_from ?? "" };
      const title =
        m.channel === "geral"
          ? `#geral · ${m.criado_por}`
          : m.channel === "setor"
            ? `#setor · ${m.criado_por}`
          : m.group_id
            ? `Grupo · ${m.criado_por}`
            : `${m.criado_por}`;
      const body = previewOf(m) || "Nova mensagem";

      // OS notification
      if (
        notif.os &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        document.visibilityState !== "visible"
      ) {
        try {
          const n = new Notification(title, {
            body,
            tag: `chat-${m.id}`,
            silent: false,
          });
          openNotificationsRef.current.set(m.id, n);
          n.onclose = () => openNotificationsRef.current.delete(m.id);
          n.onclick = () => {
            window.focus();
            window.dispatchEvent(new CustomEvent("hub:chat-open", { detail: { scope } }));
            n.close();
            openNotificationsRef.current.delete(m.id);
          };
        } catch {
          /* noop */
        }
      }

      // In-app toast (skip if panel already open and tab visible)
      if (notif.toast && !(open && document.visibilityState === "visible")) {
        const tid = toast(title, {
          description: body,
          onDismiss: () => toastIdsRef.current.delete(m.id),
          onAutoClose: () => toastIdsRef.current.delete(m.id),
          action: {
            label: "Abrir",
            onClick: () => {
              window.dispatchEvent(new CustomEvent("hub:chat-open", { detail: { scope } }));
            },
          },
        });
        toastIdsRef.current.set(m.id, tid);
      }
    }
  }, [items, myEmail, notif.os, notif.toast, open, loading]);

  // Blink tab title with unread count
  useEffect(() => {
    if (typeof document === "undefined") return;
    // refresh base title if it changed elsewhere
    const cleaned = document.title.replace(/^\(\d+\)\s*/, "");
    if (cleaned && !cleaned.startsWith("(")) baseTitleRef.current = cleaned;
    const base = baseTitleRef.current || "Hub";

    if (blinkRef.current) {
      clearInterval(blinkRef.current);
      blinkRef.current = null;
    }
    if (unread > 0 && notif.blink) {
      const tagged = `(${unread > 99 ? "99+" : unread}) ${base}`;
      const alt = `💬 Nova mensagem · ${base}`;
      let toggle = false;
      document.title = tagged;
      blinkRef.current = setInterval(() => {
        document.title = (toggle = !toggle) ? alt : tagged;
      }, 1200);
    } else if (unread > 0) {
      document.title = `(${unread > 99 ? "99+" : unread}) ${base}`;
    } else {
      document.title = base;
    }
    return () => {
      if (blinkRef.current) {
        clearInterval(blinkRef.current);
        blinkRef.current = null;
      }
    };
  }, [unread, notif.blink]);

  // Stop blinking when tab regains focus and panel will be opened
  useEffect(() => {
    function onVis() {
      if (document.visibilityState === "visible" && unread === 0 && blinkRef.current) {
        clearInterval(blinkRef.current);
        blinkRef.current = null;
        document.title = baseTitleRef.current || "Hub";
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [unread]);

  // Listen to legacy event so Alt+R still works
  useEffect(() => {
    function openHandler() {
      setOpen(true);
    }
    window.addEventListener("hub:chat-open", openHandler);
    window.addEventListener("hub:recado-open-inbox", openHandler);
    return () => {
      window.removeEventListener("hub:chat-open", openHandler);
      window.removeEventListener("hub:recado-open-inbox", openHandler);
    };
  }, []);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Chat (Alt+R)"
        title={unread > 0 ? `${unread} mensagem(ns) não lida(s)` : "Chat (Alt+R)"}
        onClick={() => setOpen(true)}
        className="relative"
      >
        💬
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Button>
      <ChatPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}
