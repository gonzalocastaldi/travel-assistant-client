import { useState } from 'react';
import { fmtDate, fmtDuration, fmtMoney, fmtTime } from '../format.js';

function Leg({ leg, from, to }) {
  const overnight = leg.arrivalDate && leg.arrivalDate !== leg.departureDate;
  const stops = leg.via?.length ?? 0;
  const stopsLabel = stops === 0 ? 'Directo' : `Vía ${leg.via.join(', ')}`;
  return (
    <div className="leg">
      <div className="leg__point">
        <span className="leg__time">{fmtTime(leg.departureTime)}</span>
        <span className="leg__code">{from}</span>
        <span className="leg__date">{fmtDate(leg.departureDate)}</span>
      </div>
      <div className="leg__line">
        <span className="leg__track" aria-hidden="true" />
        <span className="leg__stops">{stopsLabel}</span>
      </div>
      <div className="leg__point leg__point--end">
        <span className="leg__time">
          {fmtTime(leg.arrivalTime)}
          {overnight && <sup title="Llega al día siguiente">+1</sup>}
        </span>
        <span className="leg__code">{to}</span>
        <span className="leg__date">{fmtDate(leg.arrivalDate)}</span>
      </div>
    </div>
  );
}

export function FlightOffers({ data, disabled, onSelect }) {
  const [chosen, setChosen] = useState(null);
  const cheapest = Math.min(...data.offers.map((o) => Number(o.price) || Infinity));

  return (
    <section className="offers" aria-label="Ofertas de vuelo">
      {data.route && <p className="eyebrow">{data.route}</p>}
      <ol className="offers__list">
        {data.offers.map((o) => {
          const isChosen = chosen === o.option;
          return (
            <li key={o.option} className={`ticket${isChosen ? ' ticket--chosen' : ''}`}>
              <div className="ticket__main">
                <div className="ticket__airline">
                  <span className="ticket__badge">{o.airlineCode}</span>
                  <span>
                    <strong>{o.airlineName ?? o.airlineCode}</strong>
                    <span className="mono muted"> {o.flightNumbers.join(' · ')}</span>
                  </span>
                  {o.brand && <span className="chip">{o.brand}</span>}
                </div>
                <Leg leg={o} from={o.departureAirport} to={o.arrivalAirport} />
                {o.returnLeg && <Leg leg={o.returnLeg} from={o.arrivalAirport} to={o.departureAirport} />}
                {o.durationMinutes ? <p className="mono muted small">{fmtDuration(o.durationMinutes)}</p> : null}
              </div>
              <div className="ticket__stub">
                {Number(o.price) === cheapest && <span className="chip chip--accent">Más barato</span>}
                <span className="ticket__price">{fmtMoney(o.price, o.currency)}</span>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={disabled || chosen !== null}
                  aria-pressed={isChosen}
                  onClick={() => {
                    setChosen(o.option);
                    onSelect(`Quiero reservar la opción ${o.option} (${o.flightNumbers.join('/')}, ${fmtMoney(o.price, o.currency)}).`);
                  }}
                >
                  {isChosen ? 'Elegido' : 'Elegir'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
