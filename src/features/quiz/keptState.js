import { useState } from 'react';

// Progress of every component on a surface, as surface -> component id -> Map.
const progress = new WeakMap();

/** The Map that holds one component's progress for as long as its surface. */
export function keptFor(surface, componentId) {
  if (!progress.has(surface)) progress.set(surface, new Map());
  const components = progress.get(surface);
  if (!components.has(componentId)) components.set(componentId, new Map());
  return components.get(componentId);
}

/**
 * useState that survives unmounting. A2UI's Tabs removes the content of a
 * hidden tab, and a quiz must not start over because the learner looked back
 * at the lesson.
 */
export function useKeptState(kept, name, init) {
  const [value, setValue] = useState(() => {
    if (!kept.has(name)) kept.set(name, init());
    return kept.get(name);
  });
  const set = (next) => {
    kept.set(name, next);
    setValue(next);
  };
  return [value, set];
}
