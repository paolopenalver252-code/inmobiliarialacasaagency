/**
 * Buscador en lenguaje natural (arquitectura MyM). Muestra qué sistema ha interpretado la frase:
 * «IA» (Claude, en servidor) o «Reglas locales» (sin IA, en el navegador).
 */
import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import type { Operation } from '../../data/types';
import { aiAvailable, smartSearch, type SmartResult } from '../../lib/smartSearch';

const EXAMPLES: Record<Operation, string[]> = {
  venta: ['Piso en Valladolid de tres habitaciones, con terraza y por menos de 250.000 €', 'Chalet con jardín y garaje', 'Algo en Parquesol con ascensor hasta 200 mil'],
  alquiler: ['Piso de alquiler con ascensor hasta 950 € al mes', 'Alquiler de 2 habitaciones en Valladolid'],
};

export function EngineBadge({ source }: { source: SmartResult['source'] | null }) {
  const ia = source === 'ia' || (source === null && aiAvailable() === true);
  return ia ? (
    <span className="inline-flex items-center gap-1 rounded-[2px] bg-brand-50 px-1.5 py-0.5 text-[0.66rem] font-semibold tracking-wide text-brand" title="Interpretado con IA (Claude) en el servidor">
      <Sparkles className="size-3" aria-hidden /> IA
    </span>
  ) : (
    <span className="inline-flex items-center rounded-[2px] bg-sand-2 px-1.5 py-0.5 text-[0.66rem] font-semibold tracking-wide text-ink-2" title="Interpretado con reglas locales en tu navegador: sin IA conectada en esta demo">
      Reglas locales
    </span>
  );
}

export function SmartSearch({ op, onResult, dark, compact, autoFocus }: { op?: Operation; onResult: (r: SmartResult, query: string) => void; dark?: boolean; compact?: boolean; autoFocus?: boolean }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<SmartResult | null>(null);

  const run = async (text: string) => {
    if (text.trim().length < 3 || busy) return;
    setBusy(true);
    try {
      const r = await smartSearch(text, op);
      setLast(r);
      onResult(r, text);
    } finally {
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => (e.preventDefault(), run(q));

  return (
    <div>
      <form onSubmit={submit} className="flex gap-2" role="search" aria-label="Buscar describiendo lo que necesitas">
        <label className="sr-only" htmlFor={`smart-${compact ? 'c' : 'h'}`}>
          Describe lo que buscas
        </label>
        <input
          id={`smart-${compact ? 'c' : 'h'}`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={300}
          autoFocus={autoFocus}
          placeholder={EXAMPLES[op ?? 'venta'][0]}
          className={`field min-w-0 flex-1 ${compact ? 'h-10' : 'h-12'}`}
        />
        <button className={`btn btn-accent ${compact ? 'h-10' : 'h-12'} shrink-0 px-4`} disabled={busy || q.trim().length < 3}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
          <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{busy ? 'Interpretando' : 'Buscar'}</span>
        </button>
      </form>
      <div className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.76rem] ${dark ? 'text-white/80' : 'text-muted'}`} aria-live="polite">
        {last ? (
          <>
            <EngineBadge source={last.source} />
            {last.understood.length ? <span>Entendido: {last.understood.join(' · ')}</span> : <span>No hemos reconocido criterios; prueba con tipo, zona, precio o habitaciones.</span>}
            {last.unsupported.length > 0 && <span className="text-warn">Sin filtro posible: {last.unsupported.join(' · ')}</span>}
          </>
        ) : (
          <>
            <EngineBadge source={null} />
            <span className="hidden sm:inline">Prueba:</span>
            {EXAMPLES[op ?? 'venta'].slice(compact ? 1 : 1, 3).map((ex) => (
              <button key={ex} type="button" onClick={() => (setQ(ex), run(ex))} className={`underline decoration-dotted underline-offset-4 ${dark ? 'hover:text-white' : 'hover:text-ink'}`}>
                {ex}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
