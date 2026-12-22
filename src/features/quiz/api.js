/**
 * Sends the conversation and yields the agent's events as they arrive. See
 * worker/quiz.js for the event shapes. Throws an Error with a message fit to
 * show the user.
 */
export async function* streamReply(messages, signal) {
  const response = await fetch('/api/quiz', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? 'The server could not answer. Try again.');
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let finished = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.type === 'error') throw new Error(event.error);
      if (event.type === 'done') finished = true;
      yield event;
    }
  }
  if (!finished) throw new Error('The connection dropped. Try again.');
}
