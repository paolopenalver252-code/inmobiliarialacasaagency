/**
 * Límites de uso en memoria: por visitante y total diario (arquitectura Potenaris, de MyM).
 * En Vercel cada instancia lleva su propia cuenta: frena abusos, pero NO es un tope de gasto.
 * El tope real es el límite mensual configurado en la consola de Anthropic. La IP solo vive en memoria.
 */
export interface LimitConfig {
  perWindow: number;
  windowMs: number;
  perDay: number;
  totalPerDay: number;
}

const DAY = 86_400_000;

export function createLimiter(cfg: LimitConfig, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  let day = -1;
  let total = 0;
  /** null = permitido; si no, segundos que hay que esperar */
  return (who: string): number | null => {
    const t = now();
    const today = Math.floor(t / DAY);
    if (today !== day) {
      day = today;
      total = 0;
      hits.clear();
    }
    const untilTomorrow = Math.ceil(((today + 1) * DAY - t) / 1000);
    if (total >= cfg.totalPerDay) return untilTomorrow;
    const mine = hits.get(who) ?? [];
    if (mine.length >= cfg.perDay) return untilTomorrow;
    const recent = mine.filter((x) => x > t - cfg.windowMs);
    if (recent.length >= cfg.perWindow) return Math.max(1, Math.ceil((recent[0] + cfg.windowMs - t) / 1000));
    hits.set(who, [...mine, t]);
    total++;
    return null;
  };
}
