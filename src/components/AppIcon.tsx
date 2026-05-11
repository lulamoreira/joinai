import { useEffect, useState } from "react";

function getOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// Session-level cache of resolved favicon URLs (or null = no favicon)
const cache = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

async function resolveFavicon(origin: string): Promise<string | null> {
  if (cache.has(origin)) return cache.get(origin)!;
  if (inflight.has(origin)) return inflight.get(origin)!;

  const p = (async () => {
    // 1) Try parsing the HTML for <link rel="icon">
    try {
      const res = await fetch(origin + "/", { mode: "cors" });
      if (res.ok) {
        const html = await res.text();
        const match = html.match(
          /<link[^>]+rel=["'](?:[^"']*\s)?(?:icon|shortcut icon|apple-touch-icon)(?:\s[^"']*)?["'][^>]*>/i,
        );
        if (match) {
          const hrefMatch = match[0].match(/href=["']([^"']+)["']/i);
          if (hrefMatch) {
            const href = new URL(hrefMatch[1], origin).toString();
            const ok = await checkImage(href);
            if (ok) {
              cache.set(origin, href);
              return href;
            }
          }
        }
      }
    } catch {
      /* CORS or network — fall through */
    }

    // 2) Fallback: try /favicon.ico via HEAD/GET
    const candidates = ["/favicon.ico", "/favicon.png", "/favicon.svg"];
    for (const path of candidates) {
      const url = origin + path;
      const ok = await checkImage(url);
      if (ok) {
        cache.set(origin, url);
        return url;
      }
    }

    cache.set(origin, null);
    return null;
  })();

  inflight.set(origin, p);
  try {
    return await p;
  } finally {
    inflight.delete(origin);
  }
}

function checkImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0 && img.naturalHeight > 0);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export function AppIcon({
  url,
  emoji,
  className = "",
}: {
  url: string;
  emoji: string;
  size?: number;
  className?: string;
}) {
  const origin = getOrigin(url);
  const [favicon, setFavicon] = useState<string | null>(
    origin ? cache.get(origin) ?? null : null,
  );
  const [resolved, setResolved] = useState<boolean>(
    origin ? cache.has(origin) : true,
  );

  useEffect(() => {
    if (!origin || cache.has(origin)) {
      setFavicon(origin ? cache.get(origin) ?? null : null);
      setResolved(true);
      return;
    }
    let cancelled = false;
    resolveFavicon(origin).then((href) => {
      if (cancelled) return;
      setFavicon(href);
      setResolved(true);
    });
    return () => {
      cancelled = true;
    };
  }, [origin]);

  if (!resolved || !favicon) {
    return <span className={className}>{emoji}</span>;
  }

  return (
    <img
      src={favicon}
      alt=""
      onError={() => {
        if (origin) cache.set(origin, null);
        setFavicon(null);
      }}
      className={`inline-block object-contain rounded-sm ${className}`}
      style={{ width: "1em", height: "1em" }}
      loading="lazy"
    />
  );
}