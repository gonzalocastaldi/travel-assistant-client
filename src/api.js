export async function* streamChat(sessionId, message, signal, agent, confirm) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message, agent, confirm }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`Error del servidor (${res.status})`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (line) yield JSON.parse(line);
    }
  }
}

export async function fetchBooking(id) {
  const res = await fetch(`/api/booking/${encodeURIComponent(id)}`);
  return res.json();
}

export async function cancelBooking(id) {
  const res = await fetch(`/api/booking/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
  return res.json();
}

export async function resetSession(id) {
  await fetch(`/api/chat/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
}
