import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const ALLOWED_EMAIL = (import.meta.env.VITE_ALLOWED_EMAIL as string | undefined)?.toLowerCase() ?? "";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  unauthorized: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      handleSession(s);
    });
    supabase.auth.getSession().then(({ data }) => handleSession(data.session));
    return () => sub.subscription.unsubscribe();

    function handleSession(s: Session | null) {
      if (s?.user) {
        const email = s.user.email?.toLowerCase() ?? "";
        if (!ALLOWED_EMAIL || email !== ALLOWED_EMAIL) {
          setUnauthorized(true);
          setSession(null);
          supabase.auth.signOut();
        } else {
          setUnauthorized(false);
          setSession(s);
        }
      } else {
        setSession(null);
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
        unauthorized,
        signOut: async () => {
          await supabase.auth.signOut();
          setUnauthorized(false);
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