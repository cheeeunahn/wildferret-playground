import { useState } from 'react';
import classes from './A2uiSource.module.css';

/** What went over the wire for one turn, folded away until asked for. */
export default function A2uiSource({ label, value }) {
  // The chat re-renders on every streamed chunk, so the JSON is only built
  // while someone is looking at it.
import { useState } from 'react';
import classes from './A2uiSource.module.css';

/** What went over the wire for one turn, folded away until asked for. */
export default function A2uiSource({ label, value }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className={classes.root}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{label}</summary>
      {open ? <pre tabIndex={0}>{JSON.stringify(value, null, 2)}</pre> : null}
    </details>
  );
}
