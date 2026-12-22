import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';
import { ChatBusyContext } from './chatBusy';
import A2uiSource from './components/A2uiSource';
import AgentSurface from './components/AgentSurface';
import classes from './QuizPage.module.css';
import { useQuizChat } from './useQuizChat';

// Each one leads the agent to a different kind of interface.
const SUGGESTIONS = [
  '조선시대 역사 퀴즈 내줘',
  'Flashcards for basic Japanese greetings',
  'Let me set up my own quiz',
  'Make a 5-day study plan for the TOEIC',
  'Compare TCP and UDP',
  'Teach me photosynthesis, then quiz me',
];

export default function QuizPage() {
  useDocumentTitle("quiz · wildferret's playground");
  const { turns, busy, error, send, retry, reset } = useQuizChat();
  const [draft, setDraft] = useState('');
  const end = useRef(null);
  const lastTurn = turns.at(-1);

  const hasSurface = Boolean(lastTurn?.a2ui?.length);

  // Follow new turns, the card that starts in them and its finished height, but
  // not every streamed chunk: that would fight a reader who scrolled up. The frame's delay lets
  // the surface render first, so its height counts.
  useEffect(() => {
    if (turns.length === 0) return undefined;
    const frame = requestAnimationFrame(() =>
      end.current?.scrollIntoView({ block: 'nearest' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [turns.length, hasSurface, busy, error]);

  const submit = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    send(text);
    setDraft('');
  };

  const onAction = ({ name, context, userMessage }) => {
    const action = { name, context };
    const label =
      name === 'finished'
        ? `${context.title}: ${context.score} / ${context.total}`
        : (userMessage ?? name.replaceAll('_', ' '));
    send(`A2UI action: ${JSON.stringify(action)}`, { label, action });
  };

  return (
    <Paper
      bg="var(--wf-surface)"
      radius="lg"
      withBorder
      className={classes.frame}
      style={{ borderColor: 'var(--wf-hairline)' }}
    >
      <div className={classes.log}>
        {turns.length === 0 ? (
          <Stack gap="md" m="auto" align="center" ta="center">
            <div>
              <Text fw={700} size="xl">What are you studying?</Text>
              <Text size="sm" c="ink.5">
                Name a topic, paste your notes, or ask for a plan. The agent builds the interface to fit.
              </Text>
            </div>
            <Group gap="xs" justify="center" maw={640}>
              {SUGGESTIONS.map((text) => (
                <Button key={text} variant="default" size="sm" onClick={() => send(text)}>
                  {text}
                </Button>
              ))}
            </Group>
          </Stack>
        ) : null}

        <ChatBusyContext value={busy}>
          {turns.map((turn) =>
            turn.role === 'user' ? (
              <Stack key={turn.id} gap="xs" align="flex-end">
                <div className={classes.user}>{turn.label ?? turn.content}</div>
                {turn.action ? (
                  <A2uiSource label="View A2UI action" value={turn.action} />
                ) : null}
              </Stack>
            ) : (
              <Stack key={turn.id} gap="sm">
                {turn.text.trim() ? (
                  <Text className={classes.text}>{turn.text.trim()}</Text>
                ) : null}
                {turn.a2ui.length > 0 ? (
                  <>
                    <div className={classes.surface}>
                      <AgentSurface messages={turn.a2ui} onAction={onAction} />
                    </div>
                    <A2uiSource label="View A2UI messages" value={turn.a2ui} />
                  </>
                ) : null}
              </Stack>
            ),
          )}
        </ChatBusyContext>

        {busy ? (
          <Group gap="xs" role="status">
            <Loader size="xs" />
            <Text size="sm" c="ink.5">Building your answer…</Text>
          </Group>
        ) : null}
        {error ? (
          <Alert color="red" title="No reply">
            <Stack gap="xs" align="flex-start">
              <Text size="sm">{error}</Text>
              <Button size="xs" variant="default" onClick={retry}>Try again</Button>
            </Stack>
          </Alert>
        ) : null}
        <div ref={end} />
      </div>

      <form className={classes.composer} onSubmit={submit}>
        <Textarea
          aria-label="Topic or notes"
          placeholder="A topic, or your notes"
          autosize
          minRows={1}
          maxRows={6}
          maxLength={20000}
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            // isComposing: Enter that confirms a Korean/Japanese IME
            // composition must not send.
            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              submit(event);
            }
          }}
          style={{ flex: 1 }}
        />
        <Button type="submit" disabled={busy || !draft.trim()}>Send</Button>
        {turns.length > 0 ? (
          <Button variant="default" onClick={reset}>New chat</Button>
        ) : null}
      </form>
    </Paper>
  );
}
