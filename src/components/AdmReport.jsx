import { fmtMoney } from '../format.js';

const VERDICT = { dispute: 'Disputar', accept: 'Aceptar', investigate: 'Investigar' };

export function AdmReport({ data }) {
  const cur = data.currency;
  const money = (n) => (n === undefined || n === null ? '—' : fmtMoney(n, cur));
  const max = Math.max(1, ...(data.byCategory ?? []).map((c) => c.amount));

  return (
    <section className="eval-card" aria-label="Análisis de ADMs">
      <p className="eyebrow">Análisis de ADMs</p>
      <div className="stats">
        <div><span className="muted small">ADMs</span><strong>{data.totals.count}</strong></div>
        <div><span className="muted small">Monto total</span><strong>{money(data.totals.amount)}</strong></div>
        <div><span className="muted small">Disputable</span><strong className="ok">{money(data.totals.disputableAmount)}</strong></div>
      </div>

      {data.byCategory?.length > 0 && (
        <ul className="bars" aria-label="Por categoría">
          {data.byCategory.map((c) => (
            <li key={c.category}>
              <span className="small">{c.category} · {c.count}</span>
              <span className="bar"><span style={{ width: `${(c.amount / max) * 100}%` }} /></span>
              <span className="small mono">{money(c.amount)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="table-wrap">
        <table className="adm-table">
          <thead>
            <tr><th>ADM</th><th>Aerolínea</th><th>Boleto / PNR</th><th>Categoría</th><th>Monto</th><th>Veredicto</th><th>Evidencia</th></tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.admNumber}>
                <td className="mono">{it.admNumber}</td>
                <td>{it.airline ?? '—'}</td>
                <td className="mono small">{[it.ticketNumber, it.confirmationId].filter(Boolean).join(' · ') || '—'}</td>
                <td>{it.category}</td>
                <td className="mono">{money(it.amount)}</td>
                <td><span className={`tag tag--${it.verdict}`}>{VERDICT[it.verdict] ?? it.verdict}</span></td>
                <td className="small">{it.evidence ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.rootCauses?.length > 0 && (
        <>
          <p className="eyebrow">Causas raíz</p>
          <ul className="small">{data.rootCauses.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </>
      )}
      {data.recommendations?.length > 0 && (
        <>
          <p className="eyebrow">Controles recomendados</p>
          <ul className="small">{data.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </>
      )}
    </section>
  );
}
