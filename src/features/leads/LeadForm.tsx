/**
 * Formularios de contacto, visita, valoración y compra directa. Validación en cliente, campo trampa,
 * tiempo mínimo y límite de envíos (src/lib/forms.ts). EN ESTA DEMO NO SE ENVÍA NINGÚN DATO.
 */
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { SITE } from '../../config/site';
import { submitLead, validateLead, type Errors, type LeadKind } from '../../lib/forms';

export interface ExtraField {
  name: string;
  label: string;
  type?: 'text' | 'select' | 'number' | 'date';
  options?: string[];
  required?: boolean;
  placeholder?: string;
  half?: boolean;
  /** Valor inicial (p. ej. el asunto o el inmueble que llega en la URL) */
  defaultValue?: string;
  /** Mínimo para fechas (AAAA-MM-DD) */
  min?: string;
  /** Mostrar después de nombre, teléfono y correo (por defecto, antes) */
  after?: boolean;
}

const SUBMIT: Record<LeadKind, string> = { visita: 'Solicitar visita', contacto: 'Enviar consulta', valoracion: 'Pedir valoración gratuita', 'compra-directa': 'Solicitar estudio de compra', 'personal-shopper': 'Enviar mi búsqueda' };

/** Fecha local de hoy (AAAA-MM-DD) para el mínimo de los selectores de fecha */
export function todayIso() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function LeadForm({ kind, refCode, extra = [], defaultMessage = '', messageLabel = 'Mensaje', messageOptional = true, showMessage = true, dark, footer, nameLabel = 'Nombre', submitLabel, meta }: { kind: LeadKind; refCode?: string; extra?: ExtraField[]; defaultMessage?: string; messageLabel?: string; messageOptional?: boolean; showMessage?: boolean; dark?: boolean; footer?: ReactNode; nameLabel?: string; submitLabel?: string; /** Datos de contexto que viajan con la solicitud (inmueble, operación, criterios…) */ meta?: Record<string, string> }) {
  const id = useId();
  const started = useRef(Date.now());
  const [v, setV] = useState({ name: '', phone: '', email: '', message: defaultMessage, website: '', privacy: false });
  const [x, setX] = useState<Record<string, string>>(() => Object.fromEntries(extra.filter((f) => f.defaultValue).map((f) => [f.name, f.defaultValue!])));
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [fail, setFail] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = { kind, ...v, ref: refCode, extra: { ...meta, ...x }, startedAt: started.current };
    const errs = validateLead(payload);
    for (const f of extra) if (f.required && !x[f.name]?.trim()) errs[f.name] = 'Campo obligatorio.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`${id}-${first === 'contact' ? 'phone' : first}`)?.focus();
      return;
    }
    setState('sending');
    setFail(null);
    const r = await submitLead(payload);
    if (r.ok) setState('done');
    else (setState('idle'), setFail(r.reason));
  };

  const lab = dark ? 'label text-white/80' : 'label';
  if (state === 'done')
    return (
      <div className={`fade-in border p-6 ${dark ? 'border-white/15' : 'border-line bg-sand'}`} role="status">
        <CheckCircle2 className="size-7 text-ok" aria-hidden />
        <p className={`mt-3 text-[1.05rem] font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{kind === 'visita' ? 'Solicitud de visita preparada' : 'Solicitud preparada'}</p>
        {kind === 'visita' && <p className={`mt-1.5 text-[0.86rem] font-medium ${dark ? 'text-white/85' : 'text-ink'}`}>No es una reserva: la oficina te llamará para confirmar el día y la hora.</p>}
        <p className={`mt-1.5 text-[0.86rem] leading-relaxed ${dark ? 'text-white/75' : 'text-ink-2'}`}>
          Esto es una demo: <strong>no se ha enviado ningún dato</strong>. En la web final la solicitud llegará al CRM de la oficina y te responderán por teléfono o correo. Si lo necesitas ahora, llama al{' '}
          <a href={SITE.phoneHref} className="font-semibold underline">
            {SITE.phone}
          </a>
          .
        </p>
      </div>
    );

  const input = (name: 'name' | 'phone' | 'email', label: string, type: string, autoComplete: string, half = true) => (
    <div className={half ? '' : 'sm:col-span-2'}>
      <label htmlFor={`${id}-${name}`} className={lab}>
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        type={type}
        autoComplete={autoComplete}
        className="field"
        value={v[name]}
        maxLength={name === 'name' ? 80 : 120}
        aria-invalid={Boolean(errors[name] || (name !== 'name' && errors.contact))}
        aria-describedby={errors[name] ? `${id}-${name}-e` : undefined}
        onChange={(e) => setV({ ...v, [name]: e.target.value })}
      />
      {errors[name] && (
        <p id={`${id}-${name}-e`} className="err">
          {errors[name]}
        </p>
      )}
    </div>
  );

  const extraField = (f: ExtraField) => (
        <div key={f.name} className={f.half ? '' : 'sm:col-span-2'}>
          <label htmlFor={`${id}-${f.name}`} className={lab}>
            {f.label}
            {f.required && <span aria-hidden> *</span>}
          </label>
          {f.type === 'select' ? (
            <select id={`${id}-${f.name}`} className="field" value={x[f.name] ?? ''} onChange={(e) => setX({ ...x, [f.name]: e.target.value })} aria-invalid={Boolean(errors[f.name])}>
              <option value="">Selecciona</option>
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input id={`${id}-${f.name}`} type={f.type === 'date' ? 'date' : 'text'} min={f.min} className="field" inputMode={f.type === 'number' ? 'numeric' : undefined} placeholder={f.placeholder} value={x[f.name] ?? ''} maxLength={120} onChange={(e) => setX({ ...x, [f.name]: e.target.value })} aria-invalid={Boolean(errors[f.name])} />
          )}
          {errors[f.name] && <p className="err">{errors[f.name]}</p>}
        </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-3.5 sm:grid-cols-2">
      {extra.filter((f) => !f.after).map(extraField)}
      {input('name', nameLabel, 'text', 'name', false)}
      {input('phone', 'Teléfono', 'tel', 'tel')}
      {input('email', 'Correo electrónico', 'email', 'email')}
      {errors.contact && <p className="err sm:col-span-2">{errors.contact}</p>}
      {extra.filter((f) => f.after).map(extraField)}
      {showMessage && (
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-message`} className={lab}>
            {messageLabel} {messageOptional && <span className={dark ? 'text-white/50' : 'text-muted'}>(opcional)</span>}
          </label>
          <textarea id={`${id}-message`} rows={3} className="field resize-y" value={v.message} maxLength={1500} onChange={(e) => setV({ ...v, message: e.target.value })} />
        </div>
      )}
      {/* Campo trampa para bots: invisible para personas y lectores de pantalla */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web
          <input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} />
        </label>
      </div>
      <div className="sm:col-span-2">
        <label className={`flex items-start gap-2.5 text-[0.78rem] leading-relaxed ${dark ? 'text-white/75' : 'text-ink-2'}`}>
          <input id={`${id}-privacy`} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand)]" checked={v.privacy} onChange={(e) => setV({ ...v, privacy: e.target.checked })} aria-invalid={Boolean(errors.privacy)} />
          <span>
            Acepto que {SITE.legalName} trate mis datos para responder a esta solicitud, según la{' '}
            <a href={SITE.links.privacy} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              política de privacidad
            </a>
            .
          </span>
        </label>
        {errors.privacy && <p className="err">{errors.privacy}</p>}
      </div>
      {fail && (
        <p className="err sm:col-span-2" role="alert">
          {fail}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:col-span-2">
        <button className="btn btn-accent w-full" disabled={state === 'sending'}>
          {state === 'sending' && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {submitLabel ?? SUBMIT[kind]}
        </button>
        <p className={`text-center text-[0.7rem] ${dark ? 'text-white/50' : 'text-muted'}`}>Demo: el formulario valida los datos pero no los envía.</p>
        {footer}
      </div>
    </form>
  );
}
