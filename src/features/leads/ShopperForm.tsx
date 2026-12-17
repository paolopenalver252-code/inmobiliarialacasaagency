/**
 * Formulario Personal Shopper en tres pasos cortos (qué buscas · cómo la quieres · tus datos).
 * Los criterios viajan como contexto de la solicitud; datos personales, validación y envío los pone LeadForm.
 * EN LA DEMO NO SE ENVÍA NINGÚN DATO.
 */
import { useId, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { PROPERTIES } from '../../data/catalog';
import { LeadForm } from './LeadForm';

const TYPES = ['Piso', 'Ático o dúplex', 'Casa o chalet', 'Local', 'Terreno'];
const BUY = [100_000, 150_000, 200_000, 250_000, 300_000, 400_000, 600_000];
const RENT = [400, 600, 800, 1_000, 1_300, 1_600, 2_000];
const FEATURES = ['Terraza', 'Balcón', 'Jardín', 'Garaje', 'Ascensor', 'Piscina', 'Trastero', 'Aire acondicionado', 'Admite mascotas'];
const SIZES = [50, 70, 90, 120, 150, 200];
const WHEN = ['Cuanto antes', 'En 1–3 meses', 'En 3–6 meses', 'Más adelante'];
const STEPS = ['Qué buscas', 'Cómo la quieres', 'Tus datos'];

const eur = (n: number) => `${n.toLocaleString('es-ES')} €`;

function Seg({ value, options, onChange, label }: { value: string; options: string[]; onChange: (v: string) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(value === o ? '' : o)} className={`h-10 rounded-ui border px-3.5 text-[0.84rem] font-medium transition-colors ${value === o ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink-2 hover:border-ink/40'}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Field({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
      ) : (
        <p className="label">{label}</p>
      )}
      {children}
      {hint && <p className="mt-1 text-[0.72rem] text-muted">{hint}</p>}
    </div>
  );
}

export function ShopperForm() {
  const id = useId();
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [c, setC] = useState({ op: 'Comprar', tipo: '', zonas: '', min: '', max: '', hab: '', banos: '', sup: '', plazo: '' });
  const [feats, setFeats] = useState<string[]>([]);
  const set = (k: keyof typeof c) => (v: string) => setC((s) => ({ ...s, [k]: v }));
  const zones = useMemo(() => [...new Set(PROPERTIES.flatMap((p) => [p.location.zone, p.location.municipality]).filter(Boolean) as string[])].sort(), []);
  const prices = c.op === 'Alquilar' ? RENT : BUY;
  const unit = c.op === 'Alquilar' ? ' /mes' : '';

  const next = () => {
    if (step === 0 && c.min && c.max && Number(c.min) > Number(c.max)) return setErr('El presupuesto mínimo no puede superar al máximo.');
    setErr('');
    setStep((s) => Math.min(2, s + 1));
  };

  const meta: Record<string, string> = {
    operacion: c.op,
    tipo: c.tipo || 'Indiferente',
    zonas: c.zonas.trim() || 'Indiferente',
    presupuesto: `${c.min ? eur(Number(c.min)) : 'sin mínimo'} – ${c.max ? eur(Number(c.max)) : 'sin máximo'}${unit}`,
    habitaciones: c.hab || 'Indiferente',
    banos: c.banos || 'Indiferente',
    superficie: c.sup ? `Desde ${c.sup} m²` : 'Indiferente',
    caracteristicas: feats.join(', ') || 'Ninguna en concreto',
    plazo: c.plazo || 'Sin indicar',
  };
  const summary = [c.op, c.tipo, c.zonas.trim(), c.max && `hasta ${eur(Number(c.max))}${unit}`, c.hab && `${c.hab} hab.`, c.sup && `desde ${c.sup} m²`, ...feats].filter(Boolean) as string[];

  return (
    <div>
      {/* Pasos */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Pasos del formulario">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            <span className={`block h-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-brand' : 'bg-line'}`} />
            <span className={`mt-2 flex items-center gap-1.5 text-[0.76rem] font-semibold ${i === step ? 'text-ink' : 'text-muted'}`}>
              {i < step ? <Check className="size-3.5 text-brand" aria-hidden /> : <span className="num">{i + 1}.</span>} {s}
            </span>
          </li>
        ))}
      </ol>

      <div key={step} className="drop-in mt-7">
        {step === 0 && (
          <div className="grid gap-5">
            <Field label="¿Quieres comprar o alquilar?">
              <Seg label="Operación" value={c.op} options={['Comprar', 'Alquilar']} onChange={(v) => setC((s) => ({ ...s, op: v || s.op, min: '', max: '' }))} />
            </Field>
            <Field label="Tipo de inmueble">
              <Seg label="Tipo de inmueble" value={c.tipo} options={TYPES} onChange={set('tipo')} />
            </Field>
            <Field label="Ubicación y barrios preferidos" htmlFor={`${id}-zonas`} hint="Puedes escribir varios, separados por comas.">
              <input id={`${id}-zonas`} list={`${id}-zl`} className="field" placeholder="Centro, Parquesol, Arroyo…" value={c.zonas} maxLength={160} onChange={(e) => set('zonas')(e.target.value)} />
              <datalist id={`${id}-zl`}>
                {zones.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['min', 'max'] as const).map((k) => (
                <Field key={k} label={k === 'min' ? 'Presupuesto mínimo' : 'Presupuesto máximo'} htmlFor={`${id}-${k}`}>
                  <select id={`${id}-${k}`} className="field" value={c[k]} onChange={(e) => set(k)(e.target.value)}>
                    <option value="">{k === 'min' ? 'Sin mínimo' : 'Sin máximo'}</option>
                    {prices.map((n) => (
                      <option key={n} value={n}>
                        {eur(n)}
                        {unit}
                      </option>
                    ))}
                  </select>
                </Field>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Habitaciones">
                <Seg label="Habitaciones" value={c.hab} options={['1+', '2+', '3+', '4+']} onChange={set('hab')} />
              </Field>
              <Field label="Baños">
                <Seg label="Baños" value={c.banos} options={['1+', '2+', '3+']} onChange={set('banos')} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Superficie mínima" htmlFor={`${id}-sup`}>
                <select id={`${id}-sup`} className="field" value={c.sup} onChange={(e) => set('sup')(e.target.value)}>
                  <option value="">Indiferente</option>
                  {SIZES.map((n) => (
                    <option key={n} value={n}>
                      Desde {n} m²
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="¿Para cuándo?" htmlFor={`${id}-plazo`}>
                <select id={`${id}-plazo`} className="field" value={c.plazo} onChange={(e) => set('plazo')(e.target.value)}>
                  <option value="">Selecciona</option>
                  {WHEN.map((w) => (
                    <option key={w}>{w}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Características deseadas">
              <div role="group" aria-label="Características deseadas" className="flex flex-wrap gap-1.5">
                {FEATURES.map((f) => {
                  const on = feats.includes(f);
                  return (
                    <button key={f} type="button" aria-pressed={on} onClick={() => setFeats((s) => (on ? s.filter((x) => x !== f) : [...s, f]))} className={`chip ${on ? 'border-brand bg-brand-50 text-brand' : ''}`}>
                      {on && <Check className="size-3.5" aria-hidden />} {f}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="mb-5 rounded-box bg-sand p-4">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-muted">Tu búsqueda</p>
              <p className="mt-1.5 text-[0.86rem] leading-relaxed text-ink">{summary.join(' · ')}</p>
            </div>
            <LeadForm kind="personal-shopper" meta={meta} nameLabel="Nombre y apellidos" messageLabel="Observaciones adicionales" submitLabel="Enviar mi búsqueda" />
          </div>
        )}
      </div>

      {err && (
        <p className="err mt-3" role="alert">
          {err}
        </p>
      )}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
        {step > 0 ? (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1.5 text-[0.86rem] font-semibold text-ink-2 hover:text-brand">
            <ArrowLeft className="size-4" aria-hidden /> Atrás
          </button>
        ) : (
          <span className="text-[0.76rem] text-muted">3 pasos rápidos</span>
        )}
        {step < 2 && (
          <button type="button" onClick={next} className="btn btn-primary">
            Siguiente <ArrowRight className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
