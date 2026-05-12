import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useAllChatMessages } from "./useChat";
import { ChatPanel } from "./ChatPanel";
import { readKey } from "./types";

export function ChatButton() {
  const { user } = useAuth();
  const myEmail = user?.email ?? "";
  const { items } = useAllChatMessages();
  const [open, setOpen] = useState(false);
  // Tick so unread re-evaluates when localStorage updates after opening
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!open) setTick((t) => t + 1);
  }, [open]);

  const unread = useMemo(() => {
    if (!myEmail) return 0;
    let geralLast = 0;
    try {
      geralLast = parseInt(
        localStorage.getItem(readKey({ kind: "geral" }, myEmail)) ?? "0",
        10,
      );
    } catch {
      /* noop */
    }
    let count = 0;
    const dmLastCache = new Map<string, number>();
    for (const m of items) {
      const ts = new Date(m.created_at).getTime();
      if (m.channel === "geral") {
        if (m.criado_por !== myEmail && ts > geralLast) count += 1;
      } else if (m.dm_to === myEmail) {
        const k = (m.dm_from ?? "").toLowerCase();
        let last = dmLastCache.get(k);
        if (last === undefined) {
          try {
            last = parseInt(
              localStorage.getItem(
                readKey({ kind: "dm", other: m.dm_from ?? "" }, myEmail),
              ) ?? "0",
              10,
            );
          } catch {
            last = 0;
          }
          dmLastCache.set(k, last);
        }
        if (ts > last) count += 1;
      }
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, myEmail, tick]);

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