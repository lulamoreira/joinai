import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useComunicados, type Comunicado } from "./useComunicados";
import { useComunicadosRead, isUnread } from "./useComunicadosRead";
import { ComunicadoDialog } from "./ComunicadoDialog";
import { MuralAllDialog } from "./MuralAllDialog";

export function MuralBar() {
  const { user } = useAuth();
  const email = user?.email ?? "";
  const { items, reload } = useComunicados();
  const { lastReadAt, markRead } = useComunicadosRead(email);
  const [allOpen, setAllOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const unreadCount = useMemo(
    () => items.filter((c) => isUnread(c.created_at, lastReadAt)).length,
    [items, lastReadAt],
  );

  const latestPinned: Comunicado | undefined = useMemo(
    () => items.find((c) => c.fixado),
    [items],
  );

  if (items.length === 0) return null;

  function openAll() {
    setAllOpen(true);
    if (items[0]) markRead(items[0].created_at);
  }

  return (
    <>
      <div className="flex items-center gap-3 bg-card border border-border rounded-md px-3 py-2 shadow-sm">
        <span className="text-base shrink-0" aria-hidden>
          📌
        </span>
        <div className="flex items-center gap-3 min-w-0 flex-1 text-sm">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={openAll}
              className="font-medium text-primary hover:underline shrink-0"
            >
              {unreadCount} novo{unreadCount > 1 ? "s" : ""} comunicado
              {unreadCount > 1 ? "s" : ""}
            </button>
          )}
          {latestPinned && (
            <button
              type="button"
              onClick={openAll}
              className="truncate text-left text-muted-foreground hover:text-foreground"
              title={latestPinned.titulo}
            >
              <span className="mr-1">📍</span>
              {latestPinned.titulo}
            </button>
          )}
          {unreadCount === 0 && !latestPinned && (
            <button
              type="button"
              onClick={openAll}
              className="text-muted-foreground hover:text-foreground truncate"
            >
              Ver comunicados ({items.length})
            </button>
          )}
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0"
          title="Novo comunicado"
          onClick={() => setComposerOpen(true)}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      <ComunicadoDialog
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        editing={null}
        currentEmail={email}
        onSaved={reload}
      />
      <MuralAllDialog
        open={allOpen}
        onClose={() => setAllOpen(false)}
        items={items}
        onChanged={reload}
      />
    </>
  );
}
