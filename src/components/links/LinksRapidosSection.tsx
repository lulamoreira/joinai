import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useLinksRapidos, type LinkRapido } from "./useLinksRapidos";
import { LinkRapidoDialog } from "./LinkRapidoDialog";

type Props = { isAdmin: boolean };

export function LinksRapidosSection({ isAdmin }: Props) {
  const { items, reload } = useLinksRapidos();
  const [manageOpen, setManageOpen] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, LinkRapido[]>();
    for (const l of items) {
      const arr = map.get(l.categoria) ?? [];
      arr.push(l);
      map.set(l.categoria, arr);
    }
    return Array.from(map.entries());
  }, [items]);

  if (items.length === 0 && !isAdmin) return null;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          ⚡ Links Rápidos
        </h2>
        {isAdmin && (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Gerenciar links"
            onClick={() => setManageOpen(true)}
          >
            <Plus className="w-4 h-4" />
          </Button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhum link cadastrado ainda.
        </p>
      ) : (
        <div className="overflow-x-auto max-h-[7.5rem]">
          <div className="flex flex-wrap gap-x-4 gap-y-2 min-w-fit">
            {grouped.map(([cat, list]) => (
              <div key={cat} className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground shrink-0">
                  {cat}
                </span>
                <div className="flex gap-1.5">
                  {list.map((l) => (
                    <a
                      key={l.id}
                      href={l.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-accent hover:text-accent-foreground px-3 py-1 text-xs shadow-sm transition-colors"
                      title={l.url}
                    >
                      <span>{l.icone_emoji}</span>
                      <span>{l.nome}</span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {isAdmin && (
        <LinkRapidoDialog
          open={manageOpen}
          onClose={() => setManageOpen(false)}
          items={items}
          onChanged={reload}
        />
      )}
    </section>
  );
}
