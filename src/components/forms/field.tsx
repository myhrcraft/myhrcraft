import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface Common {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  optionalLabel?: string;
}

function Shell({ id, label, hint, error, optionalLabel, children }: Omit<Common, "name"> & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id} className="label">
        {label}
        {optionalLabel && <span className="font-normal text-muted"> ({optionalLabel})</span>}
      </label>
      {children}
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="error" role="alert">{error}</p>}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

export function TextField({ name, label, hint, error, optionalLabel, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <Shell id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel}>
      <input id={id} name={name} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...rest} />
    </Shell>
  );
}

export function TextArea({ name, label, hint, error, optionalLabel, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <Shell id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel}>
      <textarea id={id} name={name} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...rest} />
    </Shell>
  );
}

export function SelectField({ name, label, hint, error, optionalLabel, options, placeholder, ...rest }: Common &
  SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const id = rest.id ?? `f-${name}`;
  return (
    <Shell id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel}>
      <select id={id} name={name} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </Shell>
  );
}

/** Off-screen trap field. People never see it; bots fill it in. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -start-[9999px] size-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
