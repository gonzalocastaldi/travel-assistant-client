import { useCallback, useEffect, useRef, useState } from 'react';
import { resetSession, streamChat, fetchBooking } from './api.js';
import { DynamicForm } from './components/DynamicForm.jsx';
import { FlightOffers } from './components/FlightOffers.jsx';
import { BookingCard } from './components/BookingCard.jsx';
import { PostsaleEvaluation, ConfirmActions } from './components/Postsale.jsx';
import { AdmReport } from './components/AdmReport.jsx';

const TOOL_LABELS = {
  FlightBookingManagementWorkflow: 'Preparando flujo de vuelos',
  SearchAndBookHotelWorkflow: 'Preparando flujo de hoteles',
  FlightIssuedTicketManagementWorkflow: 'Preparando flujo de boletos',
  FlightBookingExchangeWorkflow: 'Preparando flujo de cambio',
  ExchangeBookingAPI_OpenAPISpec: 'Leyendo especificación de exchange',
  FlightReshopAPI_OpenAPISpec: 'Leyendo especificación de reshop',
  FlightShopAPI_OpenAPISpec: 'Leyendo especificación de búsqueda',
  BookingManagementAPI_OpenAPISpec: 'Leyendo especificación de reservas',
  FlightCheckAPI_OpenAPISpec: 'Leyendo especificación de revalidación',
};
const PATH_LABELS = {
  '/v1/offers/flightShop': 'Buscando vuelos',
  '/v1/offers/flightCheck': 'Revalidando oferta',
  '/v1/trip/orders/createBooking': 'Creando reserva',
  '/v1/trip/orders/getBooking': 'Consultando reserva',
  '/v1/trip/orders/fulfillFlightTickets': 'Emitiendo boletos',
  '/v1/trip/orders/cancelBooking': 'Cancelando reserva',
  '/v1/hotels/hotelSearch': 'Buscando hoteles',
};
const toolLabel = (t) => PATH_LABELS[t.fullPath] ?? TOOL_LABELS[t.name] ?? t.fullPath ?? t.name;

const newSessionId = () => crypto.randomUUID();

function ToolTrace({ tools }) {
  if (!tools.length) return null;
  return (
    <ul className="trace" aria-label="Actividad en Sabre">
      {tools.map((t) => (
        <li key={t.id} className={`trace__item trace__item--${t.status}`}>
          <span className="trace__dot" aria-hidden="true" />
          {toolLabel(t)}
          {t.status === 'running' && '…'}
          {t.status === 'blocked' && ' · bloqueado por política'}
          {t.status === 'error' && <span className="sr-only"> (error)</span>}
        </li>
      ))}
    </ul>
  );
}

function RichText({ text }) {
  return text.split(/\n{2,}/).map((para, i) => (
    <p key={i}>
      {para.split(/(\*\*[^*]+\*\*)/g).map((chunk, j) =>
        chunk.startsWith('**') && chunk.endsWith('**') ? (
          <strong key={j}>{chunk.slice(2, -2)}</strong>
        ) : (
          chunk.split('\n').flatMap((line, k) => (k ? [<br key={`${j}-${k}`} />, line] : [line]))
        ),
      )}
    </p>
  ));
}

function AssistantBlock({ block, locked, onSend }) {
  switch (block.kind) {
    case 'text':
      return <div className="bubble"><RichText text={block.text} /></div>;
    case 'ui_request_form':
      return <DynamicForm form={block.data} disabled={locked} onSubmit={onSend} />;
    case 'ui_show_flight_offers':
      return <FlightOffers data={block.data} disabled={locked} onSelect={(t) => onSend(t)} />;
    case 'ui_show_postsale_evaluation':
      return <PostsaleEvaluation data={block.data} disabled={locked} onSelect={(t) => onSend(t)} />;
    case 'ui_request_confirmation':
      return <ConfirmActions data={block.data} disabled={locked} onConfirm={(t, ok) => onSend(t, undefined, ok)} />;
    case 'ui_show_adm_report':
      return <AdmReport data={block.data} />;
    case 'booking':
      return <BookingCard booking={block.booking} confirmationId={block.confirmationId} />;
    case 'error':
      return <div className="bubble bubble--error" role="alert">{block.text}</div>;
    default:
      return null;
  }
}

function UserMessage({ msg }) {
  return (
    <div className="msg msg--user">
      {msg.formSummary ? (
        <div className="bubble bubble--user">
          <p className="eyebrow eyebrow--inv">{msg.formSummary.title}</p>
          <dl className="summary">
            {msg.formSummary.fields.map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
          </dl>
        </div>
      ) : (
        <div className="bubble bubble--user">{msg.text}</div>
      )}
    </div>
  );
}

function LookupPanel({ onContinue }) {
  const [pnr, setPnr] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const id = pnr.trim().toUpperCase();
    if (!id) return;
    setLoading(true);
    setResult(null);
    try {
      setResult({ id, key: Date.now(), booking: await fetchBooking(id) });
    } catch (err) {
      setResult({ id, key: Date.now(), booking: { errors: [{ description: String(err.message ?? err) }] } });
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="panel" aria-label="Consultar reserva">
      <form onSubmit={submit} className="lookup">
        <label htmlFor="pnr" className="eyebrow">Consultar localizador</label>
        <div className="lookup__row">
          <input
            id="pnr"
            name="pnr"
            value={pnr}
            onChange={(e) => setPnr(e.target.value.toUpperCase())}
            placeholder="PXBYOS…"
            maxLength={8}
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn btn--primary" disabled={loading || !pnr.trim()}>
            {loading ? 'Buscando…' : 'Ver'}
          </button>
        </div>
      </form>
      {result && (
        <div className="panel__result">
          <BookingCard key={result.key} booking={result.booking} confirmationId={result.id} />
          {result.booking?.bookingId && (
            <button type="button" className="btn btn--ghost" onClick={() => onContinue(`Trabajemos sobre la reserva ${result.id}.`)}>
              Continuar en el chat →
            </button>
          )}
        </div>
      )}
      <p className="panel__note muted small">
        Las consultas van directo a <span className="mono">/getBooking</span> en el PCC configurado, sin pasar por el LLM.
      </p>
    </aside>
  );
}

const TABS = [
  {
    id: 'posventa',
    label: 'Posventa',
    eyebrow: 'Posventa · Cambios y reembolsos',
    title: <>Cambios y<br /><em>reembolsos</em></>,
    lede: 'Evalúo aéreo y hotel en conjunto, propongo la mejor opción, audito riesgos de ADM y ejecuto solo con tu confirmación.',
    placeholder: 'Ej.: el pasajero de PXBYOS quiere volver 2 días después…',
    suggestions: [
      'Evalúa cambio vs. reembolso para la reserva PXBYOS (vuelo + hotel)',
      'El cliente quiere adelantar el viaje 3 días, ajusta vuelo y hotel',
      'Reembolso total de la reserva PXBYOS',
      'Revisa riesgos de ADM antes de reemitir PXBYOS',
    ],
  },
  {
    id: 'finanzas',
    label: 'Finanzas · ADMs',
    eyebrow: 'Finanzas · Control de ADMs',
    title: <>Control de<br /><em>ADMs</em></>,
    lede: 'Pega o carga tus ADMs: los clasifico, los valido contra la reserva en Sabre y te digo cuáles disputar y por qué.',
    placeholder: 'Pega aquí los ADMs (texto o CSV)…',
    suggestions: [
      'Quiero cargar un lote de ADMs para analizar',
      'ADM 123456 de AA por USD 250, boleto 0012345678901, PNR PXBYOS, motivo: no-show',
      '¿Cuáles son las causas más comunes de ADM y cómo prevenirlas?',
    ],
  },
  {
    id: 'consultas',
    label: 'Consultas',
    eyebrow: 'Consultas · Reservas y dudas',
    title: <>¿En qué te<br /><em>ayudo</em>?</>,
    lede: 'Pregunta por cualquier reserva o duda de viaje. Solo consulto, no modifico nada.',
    placeholder: 'Escribe tu consulta…',
    suggestions: [
      '¿Cuál es el estado de la reserva PXBYOS?',
      '¿A qué hora sale el vuelo de PXBYOS?',
      '¿Qué equipaje incluye la reserva PXBYOS?',
    ],
  },
];

function ChatPanel({ tab, hidden }) {
  const [sessionId, setSessionId] = useState(newSessionId);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const endRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (!hidden) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, hidden]);

  const send = useCallback(
    async (text, formSummary, confirm) => {
      if (!text.trim() || busy) return;
      setBusy(true);
      const assistantId = crypto.randomUUID();
      setMessages((m) => [
        ...m,
        { role: 'user', id: crypto.randomUUID(), text, formSummary },
        { role: 'assistant', id: assistantId, blocks: [], tools: [] },
      ]);

      const patch = (fn) => setMessages((m) => m.map((msg) => (msg.id === assistantId ? fn(msg) : msg)));
      const addBlock = (block) => patch((a) => ({ ...a, blocks: [...a.blocks, block] }));

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        for await (const evt of streamChat(sessionId, text, controller.signal, tab.id, confirm === true)) {
          switch (evt.type) {
            case 'text': addBlock({ kind: 'text', text: evt.text }); break;
            case 'ui': addBlock({ kind: evt.name, data: evt.data }); break;
            case 'booking': addBlock({ kind: 'booking', booking: evt.booking, confirmationId: evt.confirmationId }); break;
            case 'error': addBlock({ kind: 'error', text: evt.error }); break;
            case 'tool':
              patch((a) => {
                const exists = a.tools.some((t) => t.id === evt.id);
                return { ...a, tools: exists ? a.tools.map((t) => (t.id === evt.id ? { ...t, ...evt } : t)) : [...a.tools, evt] };
              });
              break;
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError') addBlock({ kind: 'error', text: String(err.message ?? err) });
      } finally {
        abortRef.current = null;
        setBusy(false);
      }
    },
    [busy, sessionId, tab.id],
  );

  function newChat() {
    abortRef.current?.abort();
    resetSession(sessionId);
    setSessionId(newSessionId());
    setMessages([]);
    setInput('');
  }

  function submit(e) {
    e.preventDefault();
    const text = input;
    setInput('');
    send(text);
  }

  const lastId = messages.at(-1)?.id;

  return (
    <main className="layout" id={`panel-${tab.id}`} role="tabpanel" aria-labelledby={`tab-${tab.id}`} hidden={hidden}>
      <section className="chat" aria-label={`Conversación ${tab.label}`}>
        <div className="chat__toolbar">
          <button type="button" className="btn btn--ghost" onClick={newChat}>Nueva conversación</button>
        </div>
        <div className="chat__scroll" aria-live="polite">
          {messages.length === 0 ? (
            <div className="hero">
              <p className="eyebrow">{tab.eyebrow}</p>
              <h1>{tab.title}</h1>
              <p className="muted hero__lede">{tab.lede}</p>
              <ul className="suggestions">
                {tab.suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" className="suggestion" onClick={() => send(s)}>{s}</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            messages.map((m) =>
              m.role === 'user' ? (
                <UserMessage key={m.id} msg={m} />
              ) : (
                <div key={m.id} className="msg msg--assistant">
                  <ToolTrace tools={m.tools} />
                  {m.blocks.map((b, i) => (
                    <AssistantBlock key={i} block={b} locked={busy || m.id !== lastId} onSend={send} />
                  ))}
                  {busy && m.id === lastId && m.blocks.length === 0 && !m.tools.some((t) => t.status === 'running') && (
                    <div className="typing" role="status" aria-label="Pensando"><span /><span /><span /></div>
                  )}
                </div>
              ),
            )
          )}
          <div ref={endRef} />
        </div>

        <form className="composer" onSubmit={submit}>
          <label htmlFor={`msg-${tab.id}`} className="sr-only">Mensaje</label>
          <textarea
            id={`msg-${tab.id}`}
            name="msg"
            rows={1}
            value={input}
            placeholder={tab.placeholder}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
            }}
          />
          <button className="btn btn--primary" disabled={busy || !input.trim()}>
            {busy ? 'Trabajando…' : 'Enviar'}
          </button>
        </form>
      </section>

      <LookupPanel onContinue={send} />
    </main>
  );
}

export default function App() {
  const [active, setActive] = useState(TABS[0].id);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then(setHealth).catch(() => setHealth({ ok: false }));
  }, []);

  function onTabKey(e) {
    const i = TABS.findIndex((t) => t.id === active);
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">R</span>
          <div>
            <strong className="brand__name">Rumbo</strong>
            <span className="brand__sub mono">
              {health === null ? 'Conectando…' : health.ok ? `Sabre MCP · PCC ${health.pcc} · ${health.model}` : 'Sin conexión con Sabre MCP'}
            </span>
          </div>
        </div>
        <nav className="tabs" role="tablist" aria-label="Casos de uso" onKeyDown={onTabKey}>
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={active === t.id ? 0 : -1}
              className="tab"
              onClick={() => setActive(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {TABS.map((t) => <ChatPanel key={t.id} tab={t} hidden={active !== t.id} />)}
    </div>
  );
}
