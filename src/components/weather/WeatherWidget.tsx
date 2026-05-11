import { useEffect, useState } from "react";

type WeatherData = { temp: number; emoji: string };

function codeToEmoji(code: number): string {
  if (code === 0) return "☀️";
  if ([1, 2].includes(code)) return "🌤️";
  if (code === 3) return "☁️";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 61, 63, 65].includes(code)) return "🌧️";
  if ([71, 73, 75].includes(code)) return "🌨️";
  if ([80, 81, 82].includes(code)) return "🌦️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌡️";
}

export function WeatherWidget() {
  const [data, setData] = useState<WeatherData | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=-23.5505&longitude=-46.6333&current=temperature_2m,weathercode&timezone=America/Sao_Paulo",
        );
        if (!res.ok) return;
        const json = await res.json();
        const temp = json?.current?.temperature_2m;
        const code = json?.current?.weathercode;
        if (typeof temp !== "number" || typeof code !== "number") return;
        if (!cancelled)
          setData({ temp: Math.round(temp), emoji: codeToEmoji(code) });
      } catch {
        /* silent */
      }
    }

    load();
    const id = setInterval(load, 60 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (!data) return null;
  return (
    <span className="text-sm text-muted-foreground inline-flex items-center gap-1">
      <span aria-hidden>{data.emoji}</span>
      <span>{data.temp}°C · São Paulo</span>
    </span>
  );
}
