import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

type Spec = { table: string; schema?: string };

/**
 * Subscribes to postgres_changes (event:*) for one or more tables and calls
 * `reload` on every change. Falls back to 30s polling if the realtime channel
 * fails or throws (table not in publication, network error, etc.).
 *
 * Pattern matches existing hooks in src/components/agenda/* — fault-tolerant:
 * try realtime, catch silently, poll as backup.
 */
export function useRealtimeTable(
  tables: string | Spec | Array<string | Spec>,
  reload: () => void | Promise<void>,
  options?: { enabled?: boolean; channelName?: string; pollMs?: number },
) {
  const enabled = options?.enabled ?? true;
  const pollMs = options?.pollMs ?? 30000;
  const list = Array.isArray(tables) ? tables : [tables];
  const specs: Spec[] = list.map((t) =>
    typeof t === "string" ? { table: t, schema: "public" } : { schema: "public", ...t },
  );
  const key = specs.map((s) => `${s.schema}.${s.table}`).join(",");
  const channelName =
    options?.channelName ?? `rt-${key}-${Math.random().toString(36).slice(2, 8)}`;

  useEffect(() => {
    if (!enabled) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (pollId) return;
      pollId = setInterval(() => {
        try {
          void reload();
        } catch {
          /* noop */
        }
      }, pollMs);
    };

    try {
      let ch = supabase.channel(channelName);
      for (const s of specs) {
        ch = ch.on(
          "postgres_changes",
          { event: "*", schema: s.schema ?? "public", table: s.table },
          () => {
            try {
              void reload();
            } catch {
              /* noop */
            }
          },
        );
      }
      channel = ch.subscribe((status) => {
        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          startPolling();
        }
      });
    } catch {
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, pollMs]);
}