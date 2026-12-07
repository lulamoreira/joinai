import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import { STATUS_OPTIONS, getStatusInfo, type UserStatus } from "./status";
import { useTeamPresence } from "./useTeamPresence";

/**
 * Header dot+label for the current user's status. Click to change.
 */
export function UserStatusBadge() {
  const { user } = useAuth();
  const { members } = useTeamPresence();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<UserStatus | null>(null);
  const me = members.find((m) => m.user_id === user?.id);
  const current = pending ?? (me?.user_status as UserStatus | undefined) ?? "disponivel";
  const info = getStatusInfo(current);

  // Clear pending optimistic value when realtime/load reflects it
  useEffect(() => {
    if (pending && me?.user_status === pending) setPending(null);
  }, [pending, me?.user_status]);

  async function setStatus(value: UserStatus) {
    if (!user) return;
    setOpen(false);
    setPending(value);
    const { error } = await supabase
      .from("profiles")
      .update({
        user_status: value,
        status_updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);
    if (error) {
      setPending(null);
      toast.error(error.message);
    }
  }

  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs border border-border bg-card hover:bg-accent transition-colors"
          title={`Meu status: ${info.label} (alterar)`}
          aria-label={`Meu status: ${info.label}. Alterar`}
        >
          <span className={`w-2 h-2 rounded-full ${info.dotClass}`} />
          <span className="font-medium hidden sm:inline">{info.label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 p-1">
        <div className="text-[11px] uppercase tracking-wide text-muted-foreground px-2 py-1">
          Meu status
        </div>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setStatus(opt.value)}
            className={`w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded hover:bg-accent ${
              current === opt.value ? "bg-accent/60 font-semibold" : ""
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${opt.dotClass}`} />
            {opt.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Small dot used inside lists (e.g. participant picker). */
export function StatusDot({ status }: { status: string | null | undefined }) {
  const info = getStatusInfo(status);
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${info.dotClass}`}
      title={info.label}
    />
  );
}