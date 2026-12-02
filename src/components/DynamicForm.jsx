import { useId, useState } from 'react';

const INPUT_TYPE = { airport: 'text', select: 'text' };
const AUTOCOMPLETE = { email: 'email', tel: 'tel', givenName: 'given-name', surname: 'family-name' };

function groupFields(fields) {
  const groups = new Map();
  for (const f of fields) {
    const key = f.group ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  return [...groups];
}

export function DynamicForm({ form, disabled, onSubmit }) {
  const uid = useId();
  const [values, setValues] = useState(() =>
    Object.fromEntries(form.fields.map((f) => [f.name, f.defaultValue ?? ''])),
  );
  const [submitted, setSubmitted] = useState(false);
  const locked = disabled || submitted;

  const set = (name, v) => setValues((prev) => ({ ...prev, [name]: v }));

  function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    const lines = form.fields
      .filter((f) => values[f.name] !== '')
      .map((f) => {
        const raw = values[f.name];
        const shown = f.type === 'select' ? (f.options?.find((o) => o.value === raw)?.label ?? raw) : raw;
        return `- ${f.label}: ${f.type === 'select' ? `${shown} (${raw})` : shown}`;
      });
    onSubmit(`Datos del formulario "${form.title}":\n${lines.join('\n')}`, {
      title: form.title,
      fields: form.fields
        .filter((f) => values[f.name] !== '')
        .map((f) => ({ label: f.label, value: f.type === 'password' ? '••••' : values[f.name] })),
    });
  }

  return (
    <form className="form-card" onSubmit={handleSubmit} aria-labelledby={`${uid}-title`}>
      <header>
        <p className="eyebrow">Datos requeridos</p>
        <h3 id={`${uid}-title`}>{form.title}</h3>
        {form.description && <p className="muted">{form.description}</p>}
      </header>
      <fieldset disabled={locked}>
        {groupFields(form.fields).map(([group, fields]) => (
          <div className="form-group" key={group || 'default'}>
            {group && <p className="eyebrow">{group}</p>}
            <div className="form-grid">
              {fields.map((f) => {
                const id = `${uid}-${f.name}`;
                return (
                  <label key={f.name} htmlFor={id} className={f.type === 'airport' ? 'field field--airport' : 'field'}>
                    <span>
                      {f.label}
                      {f.required && <span aria-hidden="true"> *</span>}
                    </span>
                    {f.type === 'select' ? (
                      <select id={id} name={f.name} required={f.required} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}>
                        <option value="">Selecciona…</option>
                        {f.options?.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea
                        id={id}
                        name={f.name}
                        rows={6}
                        required={f.required}
                        placeholder={f.placeholder}
                        value={values[f.name]}
                        onChange={(e) => set(f.name, e.target.value)}
                      />
                    ) : (
                      <input
                        id={id}
                        name={f.name}
                        type={INPUT_TYPE[f.type] ?? f.type}
                        required={f.required}
                        placeholder={f.placeholder ?? (f.type === 'airport' ? 'MIA…' : undefined)}
                        value={values[f.name]}
                        maxLength={f.type === 'airport' ? 3 : undefined}
                        autoComplete={AUTOCOMPLETE[f.type] ?? AUTOCOMPLETE[f.name] ?? 'off'}
                        spellCheck={f.type === 'text' ? undefined : false}
                        onChange={(e) => set(f.name, f.type === 'airport' ? e.target.value.toUpperCase() : e.target.value)}
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </fieldset>
      <footer>
        <button type="submit" className="btn btn--primary" disabled={locked}>
          {submitted ? 'Enviado' : (form.submitLabel ?? 'Continuar')}
        </button>
      </footer>
    </form>
  );
}
