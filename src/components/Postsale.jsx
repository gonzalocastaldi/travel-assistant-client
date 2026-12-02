import { useState } from 'react';
import { fmtMoney } from '../format.js';

const TYPE_LABEL = { exchange: 'Cambio', refund: 'Reembolso', mixed: 'Mixta', keep: 'Mantener' };
const yesNo = (v) => (v === undefined ? '—' : v ? 'Sí' : 'No');

export function PostsaleEvaluation({ data, disabled, onSelect }) {
  const [chosen, setChosen] = useState(null);
  const cur = data.currency;
  const money = (n) => (n === undefined || n === null ? '—' : fmtMoney(n, cur));
  const locked = disabled || chosen !== null;

  return (
    <section className="eval-card" aria-label="Evaluación posventa">
      <header>
        <p className="eyebrow">Evaluación conjunta aéreo + hotel{data.confirmationId ? ` · ${data.confirmationId}` : ''}</p>
        {data.summary && <p>{data.summary}</p>}
      </header>

      <div className="eval-grid">
        {data.air && (
          <div className="eval-box">
            <p className="eyebrow">Aéreo</p>
            <dl className="kv">
              {data.air.fareBasis && <><dt>Tarifa</dt><dd className="mono">{data.air.fareBasis}</dd></>}
              <dt>Reembolsable</dt><dd>{yesNo(data.air.refundable)}</dd>
              <dt>Penalidad cambio</dt><dd>{money(data.air.changePenalty)}</dd>
              <dt>Penalidad reembolso</dt><dd>{money(data.air.refundPenalty)}</dd>
              <dt>Valor residual</dt><dd>{money(data.air.residualValue)}</dd>
              <dt>Void</dt><dd>{yesNo(data.air.voidEligible)}</dd>
            </dl>
            {data.air.notes && <p className="muted small">{data.air.notes}</p>}
          </div>
        )}
        {data.hotel && (
          <div className="eval-box">
            <p className="eyebrow">Hotel</p>
            <dl className="kv">
              {data.hotel.name && <><dt>Hotel</dt><dd>{data.hotel.name}</dd></>}
              {data.hotel.checkIn && <><dt>Estadía</dt><dd>{data.hotel.checkIn} → {data.hotel.checkOut}</dd></>}
              <dt>Reembolsable</dt><dd>{yesNo(data.hotel.refundable)}</dd>
              <dt>Deadline</dt><dd>{data.hotel.cancelDeadline ?? '—'}</dd>
              <dt>Penalidad</dt><dd>{money(data.hotel.cancelPenalty)}</dd>
            </dl>
            {data.hotel.notes && <p className="muted small">{data.hotel.notes}</p>}
          </div>
        )}
      </div>

      <ul className="eval-options">
        {data.options.map((o) => (
          <li key={o.id} className={`eval-opt${o.recommended ? ' eval-opt--rec' : ''}${chosen === o.id ? ' eval-opt--chosen' : ''}`}>
            <div className="eval-opt__head">
              <strong>{o.title}</strong>
              <span className="tag">{TYPE_LABEL[o.type] ?? o.type}</span>
              {o.recommended && <span className="tag tag--ok">Recomendada</span>}
            </div>
            {(o.airAction || o.hotelAction) && (
              <p className="small">
                {o.airAction && <>✈ {o.airAction}<br /></>}
                {o.hotelAction && <>🏨 {o.hotelAction}</>}
              </p>
            )}
            {o.rationale && <p className="muted small">{o.rationale}</p>}
            <div className="eval-opt__foot">
              <span>Costo <strong>{money(o.totalCost)}</strong></span>
              <span>Reintegro <strong>{money(o.totalRefund)}</strong></span>
              <button
                type="button"
                className="btn btn--primary"
                disabled={locked}
                onClick={() => { setChosen(o.id); onSelect(`Elijo la opción "${o.title}".`); }}
              >
                Elegir
              </button>
            </div>
          </li>
        ))}
      </ul>

      {data.admRisks?.length > 0 && (
        <div className="risks">
          <p className="eyebrow">Riesgos de ADM</p>
          <ul>
            {data.admRisks.map((r, i) => (
              <li key={i} className={`risk risk--${r.severity}`}>
                <span className="tag">{r.severity}</span> <strong>{r.issue}</strong>
                <span className="muted small"> — {r.mitigation}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function ConfirmActions({ data, disabled, onConfirm }) {
  const [decision, setDecision] = useState(null);
  const locked = disabled || decision !== null;
  return (
    <section className="eval-card eval-card--confirm" aria-label="Confirmación requerida">
      <p className="eyebrow">Confirmación requerida</p>
      <h3>{data.title}</h3>
      <ol className="small">
        {data.actions.map((a, i) => <li key={i}><strong>{a.component}:</strong> {a.description}</li>)}
      </ol>
      {data.financialImpact && <p><strong>Impacto:</strong> {data.financialImpact}</p>}
      <div className="row">
        <button type="button" className="btn btn--primary" disabled={locked}
          onClick={() => { setDecision('ok'); onConfirm('Confirmo. Ejecuta las acciones.', true); }}>
          {decision === 'ok' ? 'Confirmado' : 'Confirmar y ejecutar'}
        </button>
        <button type="button" className="btn btn--ghost" disabled={locked}
          onClick={() => { setDecision('no'); onConfirm('No confirmo. No ejecutes nada.', false); }}>
          Cancelar
        </button>
      </div>
    </section>
  );
}
