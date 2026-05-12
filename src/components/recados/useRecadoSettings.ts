import { useEffect, useState } from "react";

export type RecadoSettings = {
  contarOriginais: boolean;
  contarRespostas: boolean;
  toastNovoRecado: boolean;
};

const KEY = "joinai.recado.settings.v1";
const DEFAULTS: RecadoSettings = {
  contarOriginais: true,
  contarRespostas: true,
  toastNovoRecado: true,
};

function read(): RecadoSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<RecadoSettings>) };
  } catch {
    return DEFAULTS;
  }
}

function write(v: RecadoSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
    window.dispatchEvent(new CustomEvent("joinai:recado-settings"));
  } catch {
    /* noop */
  }
}

export function useRecadoSettings() {
  const [settings, setSettings] = useState<RecadoSettings>(() => read());

  useEffect(() => {
    function refresh() {
      setSettings(read());
    }
    window.addEventListener("joinai:recado-settings", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("joinai:recado-settings", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  function update(patch: Partial<RecadoSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    write(next);
  }

  return { settings, update };
}

/** Returns true if a recado matches the user's "count me" preferences. */
export function recadoCounts(
  r: { resposta_de: string | null },
  s: RecadoSettings,
): boolean {
  const isResposta = !!r.resposta_de;
  if (isResposta) return s.contarRespostas;
  return s.contarOriginais;
}
