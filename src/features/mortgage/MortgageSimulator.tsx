// Potenaris: HIP-INM-001 (simulador hipotecario) + reparto capital/intereses de HIP-INM-002 · lógica en src/lib/mortgage.ts (con tests, sin cambios)
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { calculateMortgage, parseMoney, parseRate } from '../../lib/mortgage';
import { eur, n0 } from '../../lib/format';
import { track } from '../../lib/analytics';

function MoneyField({ label, value, onChange, hint, step = 1000 }: { label: string; value: number; onChange: (n: number) => void; hint?: string; step?: number }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          className="field num pr-8 text-right font-semibold"
          value={text ?? n0(value)}
          onFocus={(e) => (setText(String(value)), requestAnimationFrame(() => e.target.select()))}
          onChange={(e) => {
            setText(e.target.value);
            const n = parseMoney(e.target.value);
            if (n !== null && n >= 0) onChange(n);
          }}
          onBlur={() => setText(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') (e.preventDefault(), onChange(value + step), setText(String(value + step)));
            if (e.key === 'ArrowDown') (e.preventDefault(), onChange(Math.max(0, value - step)), setText(String(Math.max(0, value - step))));
          }}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[0.85rem] text-muted">€</span>
      </div>
      {hint && <p className="mt-1 text-[0.72rem] text-muted">{hint}</p>}
    </div>
  );
}

export function MortgageSimulator({ initialPrice = 200_000, compact, context }: { initialPrice?: number; compact?: boolean; context?: string }) {
  const [price, setPrice] = useState(initialPrice);
  const [costPct, setCostPct] = useState(10);
  const [savings, setSavings] = useState(Math.round((initialPrice * 0.3) / 1000) * 1000);
  const [years, setYears] = useState(30);
  const [rateText, setRateText] = useState('2,60');
  const rate = parseRate(rateText);
  const costs = Math.round((price * costPct) / 100);
  const r = useMemo(() => calculateMortgage({ price, costs, savings, years, annualRate: rate }), [price, costs, savings, years, rate]);
  const ltv = price > 0 ? r.loan / price : 0;
  const yearsId = useId();
  const rateId = useId();

  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const t = setTimeout(() => track('mortgage_change', { years, ltv: Math.round(ltv * 100) }), 1200);
    return () => clearTimeout(t);
  }, [price, savings, years, rate, ltv]);

  return (
    <div className={`rounded-box grid gap-px overflow-hidden border border-line bg-line ${compact ? '' : 'lg:grid-cols-[1.15fr_1fr]'}`}>
      <div className="grid gap-4 bg-white p-5 sm:grid-cols-2 sm:p-6">
        <MoneyField label="Precio del inmueble" value={price} onChange={setPrice} step={5000} />
        <MoneyField label="Entrada (ahorro aportado)" value={savings} onChange={setSavings} hint={`Gastos e impuestos estimados: ${eur(costs)}`} />
        <div className="sm:col-span-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor={yearsId} className="label">
              Plazo
            </label>
            <span className="num text-[0.86rem] font-semibold text-ink">{years} años</span>
          </div>
          <input id={yearsId} type="range" min={5} max={40} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-[var(--color-brand)]" />
        </div>
        <div>
          <label htmlFor={rateId} className="label">
            Tipo de interés (TIN)
          </label>
          <div className="relative">
            <input id={rateId} inputMode="decimal" className="field num pr-8 text-right font-semibold" value={rateText} onChange={(e) => setRateText(e.target.value)} aria-invalid={rate === null || rate < 0} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[0.85rem] text-muted">%</span>
          </div>
          <p className="mt-1 text-[0.72rem] text-muted">Tipo fijo de ejemplo: cámbialo por tu oferta.</p>
        </div>
        <div>
          <label className="label" htmlFor={`${rateId}-c`}>
            Impuestos y gastos
          </label>
          <select id={`${rateId}-c`} className="field" value={costPct} onChange={(e) => setCostPct(Number(e.target.value))}>
            {[0, 8, 10, 12].map((v) => (
              <option key={v} value={v}>
                {v === 0 ? 'No incluir' : `≈ ${v} % del precio`}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[0.72rem] text-muted">Orientativo: depende de la vivienda y del comprador.</p>
        </div>
      </div>

      <div className="flex flex-col bg-brand-700 p-5 text-white sm:p-7" aria-live="polite">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-lavender">Cuota mensual estimada</p>
        <p className="num mt-2 font-display text-[2.75rem] leading-none font-extrabold tracking-[-0.03em]">{r.ok && r.loan > 0 ? eur(Math.round(r.monthly)) : '—'}</p>
        {r.ok && r.loan > 0 && (() => {
          // Solo presentación: reparte el total devuelto con los valores ya calculados
          const cap = Math.round((r.loan / (r.loan + r.totalInterest)) * 100);
          return (
            <div className="mt-5">
              <div className="flex h-2 overflow-hidden bg-white/10" role="img" aria-label={`Del total devuelto, ${cap} % es capital y ${100 - cap} % intereses`}>
                <span className="bg-lavender transition-[width] duration-500" style={{ width: `${cap}%` }} />
                <span className="bg-accent transition-[width] duration-500" style={{ width: `${100 - cap}%` }} />
              </div>
              <div className="num mt-2 flex justify-between text-[0.72rem] text-white/70">
                <span className="inline-flex items-center gap-1.5"><span className="size-2 bg-lavender" aria-hidden /> Capital {cap} %</span>
                <span className="inline-flex items-center gap-1.5">Intereses {100 - cap} % <span className="size-2 bg-accent" aria-hidden /></span>
              </div>
            </div>
          );
        })()}
        <dl className="num mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/15 pt-4 text-[0.82rem]">
          <div>
            <dt className="text-white/60">Importe financiado</dt>
            <dd className="font-semibold">{eur(r.loan)}</dd>
          </div>
          <div>
            <dt className="text-white/60">Financiación sobre precio</dt>
            <dd className={`font-semibold ${ltv > 0.8 ? 'text-[#ffb36b]' : ''}`}>{Math.round(ltv * 100)} %</dd>
          </div>
          <div>
            <dt className="text-white/60">Intereses totales</dt>
            <dd className="font-semibold">{r.ok ? eur(Math.round(r.totalInterest)) : '—'}</dd>
          </div>
          <div>
            <dt className="text-white/60">Coste total</dt>
            <dd className="font-semibold">{r.ok ? eur(Math.round(r.totalRepaid + savings)) : '—'}</dd>
          </div>
        </dl>
        {r.fullyCovered && <p className="mt-4 text-[0.8rem] text-white/80">Tu entrada cubre el precio y los gastos: no necesitarías hipoteca.</p>}
        {ltv > 0.8 && <p className="mt-4 text-[0.78rem] text-[#ffcf9e]">Las entidades suelen financiar hasta el 80 % del valor de tasación en vivienda habitual. El departamento financiero puede estudiar tu caso.</p>}
        {!r.ok && r.issues.includes('rate-missing') && <p className="mt-4 text-[0.78rem] text-[#ffcf9e]">Indica un tipo de interés válido.</p>}
        <div className="mt-auto pt-6">
          <Link to={`/contacto?asunto=financiacion${context ? `&ref=${encodeURIComponent(context)}` : ''}`} className="btn btn-accent w-full" onClick={() => track('lead_contact', { from: 'mortgage' })}>
            Estudiar mi hipoteca
          </Link>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-white/55">
            Simulación orientativa con cuota constante (sistema francés). No es una oferta vinculante ni incluye seguros, comisiones ni vinculaciones; la TAE y las condiciones reales las fija cada entidad tras estudiar tu operación.
          </p>
        </div>
      </div>
    </div>
  );
}
