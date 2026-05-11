import { useCallback, useEffect, useState } from "react";

const KEY_PREFIX = "comunicados_read_";

function readKey(email: string): string {
  return `${KEY_PREFIX}${email}`;
}

export function useComunicadosRead(email: string) {
  const [lastReadAt, setLastReadAt] = useState<string>("");

  useEffect(() => {
    if (!email || typeof window === "undefined") return;
    setLastReadAt(window.localStorage.getItem(readKey(email)) ?? "");
  }, [email]);

  const markRead = useCallback(
    (createdAt?: string) => {
      if (!email || typeof window === "undefined") return;
      const value = createdAt ?? new Date().toISOString();
      window.localStorage.setItem(readKey(email), value);
      setLastReadAt(value);
    },
    [email],
  );

  return { lastReadAt, markRead };
}

export function isUnread(createdAt: string, lastReadAt: string): boolean {
  if (!lastReadAt) return true;
  return createdAt > lastReadAt;
}
