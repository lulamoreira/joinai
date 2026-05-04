import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  status: "pending" | "approved" | "denied" | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [status, setStatus] = useState<"pending" | "approved" | "denied" | null>(null);

  async function loadProfile(userId: string) {
    const [roleRes, profRes] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
      supabase.from("profiles").select("status").eq("user_id", userId).maybeSingle(),
    ]);
    setIsAdmin(!!roleRes.data);
    setStatus((profRes.data?.status as "pending" | "approved" | "denied") ?? "pending");
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => handleSession(s));
    supabase.auth.getSession().then(({ data }) => handleSession(data.session));
    return () => sub.subscription.unsubscribe();

    async function handleSession(s: Session | null) {
      setSession(s);
      if (s?.user) {
        await loadProfile(s.user.id);
      } else {
        setIsAdmin(false);
        setStatus(null);
      }
      setLoading(false);
    }
  }, []);

  return (
    <Ctx.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        isAdmin,
        status,
        refreshProfile: async () => {
          if (session?.user) await loadProfile(session.user.id);
        },
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}