import { useState } from "react";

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
}: {
  url: string;
  emoji: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(url);

  if (!failed && faviconUrl) {
    return (
      <img
        src={faviconUrl}
        alt={alt ?? ""}
        className="w-10 h-10 rounded-md object-contain"
        onError={() => setFailed(true)}
      />
    );
  }
  return <span className="text-3xl">{emoji}</span>;
}