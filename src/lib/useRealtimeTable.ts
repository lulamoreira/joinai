import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

type Spec = { table: string; schema?: string };

/**
 * Subscribes to postgres_changes (event:*) for one or more tables and calls
 * `reload` on every change. Each hook instance owns a channel with a unique
 * name (generated once per instance), so several components watching the same
 * table never collide, and cleanup removes only that instance's channel.
 * Falls back to polling if the channel fails. `debounceMs` coalesces bursts
 * (e.g. bulk inserts of a recurring series) into a single reload.
 */
export function useRealtimeTable(
  tables: string | Spec | Array<string | Spec>,
  reload: () => void | Promise<void>,
  options?: { enabled?: boolean; channelName?: string; pollMs?: number; debounceMs?: number },
) {
  const enabled = options?.enabled ?? true;
  const pollMs = options?.pollMs ?? 30000;
  const debounceMs = options?.debounceMs ?? 0;
  const list = Array.isArray(tables) ? tables : [tables];
  const specs: Spec[] = list.map((t) =>
    typeof t === "string" ? { table: t, schema: "public" } : { schema: "public", ...t },
  );
  const key = specs.map((s) => `${s.schema}.${s.table}`).join(",");

  // Always call the latest reload (avoids stale closures).
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  const suffixRef = useRef<string | null>(null);
  if (suffixRef.current === null) {
    suffixRef.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);
  }
  const channelName = `${options?.channelName ?? `rt-${key}`}-${suffixRef.current}`;

  useEffect(() => {
    if (!enabled) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    let debounceId: ReturnType<typeof setTimeout> | null = null;

    const run = () => {
      try {
        void reloadRef.current();
      } catch {
        /* noop */
      }
    };
    const onEvent = () => {
      if (debounceMs <= 0) return run();
      if (debounceId) clearTimeout(debounceId);
      debounceId = setTimeout(run, debounceMs);
    };
    const startPolling = () => {
      if (pollId) return;
      pollId = setInterval(run, pollMs);
    };

    try {
      let ch = supabase.channel(channelName);
      for (const s of specs) {
        ch = ch.on(
          "postgres_changes",
          { event: "*", schema: s.schema ?? "public", table: s.table },
          onEvent,
        );
      }
      channel = ch.subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          startPolling();
        }
      });
    } catch (err) {
      console.warn(`Realtime indisponível para ${key}:`, err);
      startPolling();
    }

    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          /* noop */
        }
      }
      if (pollId) clearInterval(pollId);
      if (debounceId) clearTimeout(debounceId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, pollMs, debounceMs, channelName]);
}
