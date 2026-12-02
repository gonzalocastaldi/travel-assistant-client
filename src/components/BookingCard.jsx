import { useState, useTransition } from 'react';
import { cancelBooking, fetchBooking } from '../api.js';
import { fmtDate, fmtDuration, fmtMoney, fmtTime } from '../format.js';

function statusOf(b) {
  if (!b.flights?.length && !b.hotels?.length && !b.cars?.length) return { label: 'Cancelada', tone: 'muted' };
  if (b.isTicketed) return { label: 'Emitida', tone: 'ok' };
  return { label: 'Sin emitir', tone: 'warn' };
}

export function BookingCard({ booking: initial, confirmationId }) {
  const [booking, setBooking] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const errors = booking?.errors?.filter((e) => e.type !== 'RESOURCE_UNAVAILABLE');
  if (!booking || !booking.bookingId) {
    return (
      <div className="booking booking--error" role="alert">
        <p className="eyebrow">Reserva {confirmationId}</p>
        <p>{errors?.[0]?.description ?? 'No se pudo obtener la reserva.'}</p>
      </div>
    );
  }

  const status = statusOf(booking);
  const fare = booking.fares?.[0];
  const deadline = fare?.creationDetails?.purchaseDeadlineDate;
  const tickets = booking.flightTickets ?? [];
  const hasItems = booking.flights?.length > 0;

  const refresh = () =>
    startTransition(async () => {
      const next = await fetchBooking(booking.bookingId);
      startTransition(() => setBooking(next));
    });
  const cancel = () =>
    startTransition(async () => {
      await cancelBooking(booking.bookingId);
      const next = await fetchBooking(booking.bookingId);
      startTransition(() => {
        setConfirming(false);
        setBooking(next);
      });
    });

  return (
    <article className="booking" aria-busy={pending}>
      <header className="booking__head">
        <div>
          <p className="eyebrow">Localizador</p>
          <h3 className="booking__pnr">{booking.bookingId}</h3>
        </div>
        <span className={`status status--${status.tone}`}>{status.label}</span>
      </header>

      <div className="booking__section">
        <p className="eyebrow">Pasajeros</p>
        <ul className="plain">
          {booking.travelers?.map((t) => (
            <li key={t.nameAssociationId ?? t.surname}>
              <strong>{t.givenName} {t.surname}</strong> <span className="muted mono">{t.passengerCode}</span>
            </li>
          ))}
        </ul>
      </div>

      {hasItems && (
        <div className="booking__section">
          <p className="eyebrow">Vuelos</p>
          <ul className="plain segs">
            {booking.flights.map((f) => (
              <li key={f.itemId} className="seg">
                <span className="mono seg__flight">{f.airlineCode} {f.flightNumber}</span>
                <span className="seg__route">
                  <strong>{f.fromAirportCode}</strong> {fmtTime(f.departureTime)} → <strong>{f.toAirportCode}</strong> {fmtTime(f.arrivalTime)}
                </span>
                <span className="muted small">
                  {fmtDate(f.departureDate)} · Clase {f.bookingClass}
                  {f.durationInMinutes ? ` · ${fmtDuration(f.durationInMinutes)}` : ''}
                </span>
                <span className={`chip${f.flightStatusCode === 'HK' ? ' chip--ok' : ''}`} title={f.flightStatusName}>
                  {f.flightStatusCode}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="booking__facts">
        {fare?.totals && (
          <div>
            <dt>Total</dt>
            <dd className="mono">{fmtMoney(fare.totals.total, fare.totals.currencyCode)}</dd>
          </div>
        )}
        {fare?.fareConstruction?.[0] && (
          <div>
            <dt>Tarifa</dt>
            <dd className="mono">
              {fare.fareConstruction[0].fareBasisCode}
              {fare.fareConstruction[0].brandFareName ? ` · ${fare.fareConstruction[0].brandFareName}` : ''}
            </dd>
          </div>
        )}
        {!booking.isTicketed && deadline && (
          <div>
            <dt>Emitir antes de</dt>
            <dd className="mono">{fmtDate(deadline)} {fare.creationDetails.purchaseDeadlineTime}</dd>
          </div>
        )}
        {tickets.length > 0 && (
          <div>
            <dt>Boletos</dt>
            <dd className="mono">{tickets.map((t) => t.number).join(', ')}</dd>
          </div>
        )}
        {booking.contactInfo?.emails?.[0] && (
          <div>
            <dt>Contacto</dt>
            <dd>{booking.contactInfo.emails[0]}</dd>
          </div>
        )}
      </dl>

      <footer className="booking__actions">
        <button type="button" className="btn" onClick={refresh} disabled={pending}>
          {pending ? 'Actualizando…' : 'Actualizar'}
        </button>
        {hasItems && !booking.isTicketed && (
          confirming ? (
            <>
              <button type="button" className="btn btn--danger" onClick={cancel} disabled={pending}>
                Confirmar cancelación
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>
                Volver
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirming(true)}>
              Cancelar reserva…
            </button>
          )
        )}
      </footer>
    </article>
  );
}
