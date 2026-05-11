import { useState } from "react";

function getDomain(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function AppIcon({
  url,
  emoji,
  size = 64,
  className = "",
}: {
  url: string;
  emoji: string;
  size?: number;
  className?: string;
}) {
  const domain = getDomain(url);
  const [failed, setFailed] = useState(false);

  if (!domain || failed) {
    return <span className={className}>{emoji}</span>;
  }

  const src = `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
  // Render at CSS pixel size matching the parent text size; default 1em via style
  const px = size;
  return (
    <img
      src={src}
      alt=""
      width={px}
      height={px}
      onError={() => setFailed(true)}
      className={`inline-block object-contain rounded-sm ${className}`}
      style={{ width: "1em", height: "1em" }}
      loading="lazy"
    />
  );
}