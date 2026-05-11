import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function useNotificationConfig(email: string) {
  const [dias, setDias] = useState<number>(5);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!email) return;
    let mounted = true;
    (async () => {
      const { data } = await supabase
        .from("notificacao_config")
        .select("dias_antecedencia")
        .eq("user_email", email)
        .maybeSingle();
      if (!mounted) return;
      if (data) setDias(data.dias_antecedencia);
      setLoaded(true);
    })();
    return () => {
      mounted = false;
    };
  }, [email]);

  const save = useCallback(
    async (value: number) => {
      if (!email) return false;
      const v = Math.max(1, Math.min(30, Math.floor(value)));
      const { error } = await supabase
        .from("notificacao_config")
        .upsert({ user_email: email, dias_antecedencia: v });
      if (error) {
        toast.error(`Erro ao salvar: ${error.message}`);
        return false;
      }
      setDias(v);
      toast.success("Configuração salva");
      return true;
    },
    [email],
  );

  return { dias, setDias, save, loaded };
}