import { useEffect, useRef, useState } from 'react';
import { streamReply } from './api';

let nextId = 0;
const newId = () => (nextId += 1);

/**
 * The conversation. A user turn is `{role, content}`, plus `label`
 * and `action` when a surface sent it: the page shows those instead. An agent turn is
 * `{role, text, a2ui, raw}`; `raw` is what the model is sent back.
 */
export function useQuizChat() {
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  const run = async (history) => {
    const abort = new AbortController();
    request.current = abort;
    const reply = { id: newId(), role: 'assistant', text: '', a2ui: [], raw: '' };
    setTurns(history);
    setError(null);
    setBusy(true);

    try {
      const messages = history.map((turn) => ({
        role: turn.role,
        content: turn.role === 'user' ? turn.content : turn.raw,
      }));
      for await (const event of streamReply(messages, abort.signal)) {
        if (abort.signal.aborted) return;
        if (event.type === 'text') reply.text += event.text;
        if (event.type === 'a2ui') reply.a2ui = [...reply.a2ui, ...event.messages];
        if (event.type === 'done') reply.raw = event.raw;
        setTurns([...history, { ...reply }]);
      }
    } catch (cause) {
      if (abort.signal.aborted) return;
      // Drop the unfinished reply, so a retry starts from the user's turn.
      setTurns(history);
      setError(
        cause instanceof TypeError
          ? 'The server could not be reached. Check your connection.'
          : cause.message,
      );
    }
    if (!abort.signal.aborted) setBusy(false);
  };

  return {
    turns,
    busy,
    error,
    send(content, fromSurface) {
      if (busy) return;
      // An unanswered question is replaced: the user moved on from it.
      const answered = turns.at(-1)?.role === 'user' ? turns.slice(0, -1) : turns;
      run([...answered, { id: newId(), role: 'user', content, ...fromSurface }]);
    },
    retry() {
      if (!busy) run(turns);
    },
    reset() {
      request.current?.abort();
      setTurns([]);
      setError(null);
      setBusy(false);
    },
  };
}
