import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

type Gif = { id: string; url: string; preview: string };

export function GifPicker({
  onPick,
}: {
  onPick: (g: { url: string; preview: string }) => void;
}) {
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const key = (import.meta as any).env?.VITE_GIPHY_API_KEY as string | undefined;
    if (!key) {
      setError("Configure VITE_GIPHY_API_KEY para usar GIFs.");
      return;
    }
    const handle = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const url = query.trim()
          ? `https://api.giphy.com/v1/gifs/search?api_key=${key}&q=${encodeURIComponent(query.trim())}&limit=20&rating=g`
          : `https://api.giphy.com/v1/gifs/trending?api_key=${key}&limit=20&rating=g`;
        const res = await fetch(url);
        const json = await res.json();
        const data = (json?.data ?? []) as any[];
        setGifs(
          data.map((d) => ({
            id: d.id,
            url: d.images?.original?.url ?? "",
            preview:
              d.images?.fixed_height_small?.url ?? d.images?.fixed_width_small?.url ?? "",
          })),
        );
      } catch {
        setError("Não foi possível carregar GIFs.");
      } finally {
        setLoading(false);
      }
    }, query.trim() ? 400 : 0);
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <div className="w-[320px] flex flex-col">
      <div className="p-2 border-b border-border">
        <Input
          autoFocus
          placeholder="🔍 Buscar GIFs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-8"
        />
      </div>
      <div className="max-h-72 overflow-y-auto p-2 grid grid-cols-2 gap-2">
        {loading && <div className="col-span-2 text-xs text-muted-foreground text-center py-4">Carregando…</div>}
        {error && <div className="col-span-2 text-xs text-destructive text-center py-4">{error}</div>}
        {!loading && !error && gifs.length === 0 && (
          <div className="col-span-2 text-xs text-muted-foreground text-center py-4">Nenhum GIF encontrado</div>
        )}
        {gifs.map((g) => (
          <button
            key={g.id}
            type="button"
            className="rounded-md overflow-hidden border border-border hover:ring-2 hover:ring-primary transition"
            onClick={() => onPick({ url: g.url, preview: g.preview })}
          >
            <img
              src={g.preview}
              alt="GIF"
              loading="lazy"
              className="w-full h-auto block"
            />
          </button>
        ))}
      </div>
      <div className="text-[10px] text-muted-foreground text-center py-1 border-t border-border">
        Powered by GIPHY
      </div>
    </div>
  );
}