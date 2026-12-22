import { useEffect, useRef, useState } from 'react';
import {
  A2uiSurface,
  createComponentImplementation,
  useA2uiSurface,
} from '@a2ui/react';
import { renderMarkdown } from '@a2ui/markdown-it';
import {
  injectBasicCatalogStyles,
  MessageProcessor,
  setMarkdownRenderer,
} from '@a2ui/web_core/v1_0';
import { createQuizCatalog, FlashcardsApi, QuizApi } from '../catalog';
import { keptFor } from '../keptState';
import Flashcards from './Flashcards';
import Quiz from './Quiz';

injectBasicCatalogStyles();
setMarkdownRenderer(renderMarkdown);

// Registers a React component under its catalog entry. Finishing always emits
// the same action, so the model never has to wire one up.
const register = (api, Component) =>
  createComponentImplementation(api, function CatalogEntry({ props, context }) {
    const surface = useA2uiSurface();
    return (
      <Component
        {...props}
        kept={keptFor(surface, context.componentModel.id)}
        onFinish={(result) =>
          surface.dispatchAction(
            { event: { name: 'finished', context: result } },
            context.componentModel.id,
          )
        }
      />
    );
  });

const catalog = createQuizCatalog([
  register(QuizApi, Quiz),
  register(FlashcardsApi, Flashcards),
]);

/**
 * Renders the A2UI messages of one chat turn. Each turn has its own processor,
 * so surface ids only need to be unique within a turn. `messages` only grows.
 */
export default function AgentSurface({ messages, onAction }) {
  const latestOnAction = useRef(onAction);
  const processed = useRef(0);
  const [surfaces, setSurfaces] = useState([]);
  const [processor] = useState(
    () =>
      new MessageProcessor([catalog], (action) =>
        latestOnAction.current(action),
      ),
  );

  useEffect(() => {
    latestOnAction.current = onAction;
  }, [onAction]);

  useEffect(() => {
    const fresh = messages.slice(processed.current);
    if (fresh.length === 0) return;
    processed.current = messages.length;
    processor.processMessages(fresh);
    setSurfaces([...processor.model.surfacesMap.values()]);
  }, [messages, processor]);

  return surfaces.map((surface) => (
    <A2uiSurface key={surface.id} surface={surface} />
  ));
}
