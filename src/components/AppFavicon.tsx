import { useState, useEffect } from "react";

function getFaviconUrl(url: string): string | null {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  } catch {
    return null;
  }
}

export function AppFavicon({
  url,
  emoji,
  alt,
  iconBase64,
}: {
  url: string;
  emoji: string;
  alt?: string;
  iconBase64?: string | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(url);

  useEffect(() => setMounted(true), []);

  if (iconBase64) {
    return (
      <img
        src={iconBase64}
        alt={alt ?? ""}
        className="w-10 h-10 rounded-md object-cover"
      />
    );
  }

  // Only fall back to the site favicon when the user hasn't picked a custom
  // emoji (i.e. it's still a default like "📦" for apps or "🔗" for personal
  // links). Any explicitly chosen emoji wins.
  const emojiIsDefault = !emoji || emoji === "📦" || emoji === "🔗";

  if (!mounted || failed || !faviconUrl || !emojiIsDefault) {
    return <span className="text-3xl">{emoji}</span>;
  }

  return (
    <img
      src={faviconUrl}
      alt={alt ?? ""}
      className="w-10 h-10 rounded-md object-contain"
      onError={() => setFailed(true)}
    />
  );
}