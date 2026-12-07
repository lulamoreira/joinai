import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { formatTimeBR, type Compromisso } from "./utils";
import { usePresencas } from "./usePresencas";
import { isInvolved, keyStart, lembreteKey, shouldFireLembrete } from "./meeting";

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

function readFired(key: string): string[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeFired(key: string, list: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage full or blocked: reminders may repeat, nothing else breaks */
  }
}

/**
 * In-app reminders (phase 1: only while some tab is open). Mount ONCE.
 * Checks every 30 s and on focus/visibility. De-duplicated per user in
 * localStorage (re-read right before firing, so other tabs are respected),
 * and the OS notification uses `tag` so multiple tabs collapse into one.
 */
export function useLembretes(items: Compromisso[], email: string) {
  // Candidates: involved, with reminder, starting within the next 8 days or today.
  const candidates = useMemo(() => {
    if (!email) return [];
    const now = Date.now();
    return items.filter((c) => {
      if (c.lembrete_minutos === null || c.lembrete_minutos === undefined) return false;
      if (!isInvolved(c, email)) return false;
      const t = new Date(c.data_hora).getTime();
      return t > now - 24 * 60 * 60 * 1000 && t < now + 8 * 24 * 60 * 60 * 1000;
    });
  }, [items, email]);
  const ids = useMemo(() => candidates.map((c) => c.id), [candidates]);
  const { items: presencas, loaded } = usePresencas(ids);

  const stateRef = useRef({ candidates, presencas, email, loaded });
  stateRef.current = { candidates, presencas, email, loaded };
  const checkRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (typeof window === "undefined" || !email) return;
    const storageKey = `hub:lembretes_disparados:${email}`;

    const fire = (c: Compromisso) => {
      const quando = c.dia_inteiro ? "Dia inteiro" : formatTimeBR(c.data_hora);
      const body = [quando, c.local].filter(Boolean).join(" · ");
      const link = c.link_reuniao;
      toast(`⏰ ${c.titulo}`, {
        id: `lembrete-${c.id}`,
        description: body,
        duration: Infinity,
        closeButton: true,
        ...(link
          ? { action: { label: "Entrar", onClick: () => window.open(link, "_blank", "noopener,noreferrer") } }
          : {}),
      });
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          const n = new Notification(`⏰ ${c.titulo}`, { body, tag: c.id });
          n.onclick = () => {
            window.focus();
            window.dispatchEvent(new CustomEvent("hub:agenda-open-day", { detail: { data_hora: c.data_hora } }));
            n.close();
          };
        } catch {
          /* some browsers (mobile) only allow notifications via service worker */
        }
      }
    };

    const check = () => {
      const { candidates: list, presencas: pres, email: me, loaded: ready } = stateRef.current;
      // Wait for RSVPs so people who answered "Não vou" are never reminded.
      if (!ready) return;
      const now = Date.now();
      const due = list.filter((c) => {
        if (!shouldFireLembrete(c, now)) return false;
        const p = pres.find((x) => x.compromisso_id === c.id && x.user_email === me);
        return p?.resposta !== "nao_vou";
      });
      if (due.length === 0) return;
      for (const c of due) {
        // Re-read right before firing: another tab may have just fired.
        const fired = readFired(storageKey).filter((k) => keyStart(k) > now - TWO_DAYS);
        const k = lembreteKey(c);
        if (fired.includes(k)) continue;
        writeFired(storageKey, [...fired, k]);
        fire(c);
      }
    };
    checkRef.current = check;

    check();
    const interval = window.setInterval(check, 30_000);
    const onVis = () => {
      if (document.visibilityState === "visible") check();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      checkRef.current = () => {};
      window.clearInterval(interval);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [email]);

  // Re-check when data arrives (e.g. reminders whose time already passed on load).
  useEffect(() => {
    checkRef.current();
  }, [candidates, presencas, loaded]);
}
