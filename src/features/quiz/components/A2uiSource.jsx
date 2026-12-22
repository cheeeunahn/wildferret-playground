import classes from './A2uiSource.module.css';

/** What went over the wire for one turn, folded away until asked for. */
export default function A2uiSource({ label, value }) {
  return (
    <details className={classes.root}>
      <summary>{label}</summary>
      <pre tabIndex={0}>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}
