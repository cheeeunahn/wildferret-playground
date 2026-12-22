import { Button, Group, Progress, Stack, Text } from '@mantine/core';
import { useChatBusy } from '../chatBusy';
import { useKeptState } from '../keptState';
import classes from './cards.module.css';

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const deal = (questions) =>
  questions.map((q) => ({ ...q, options: shuffle([q.answer, ...q.wrongAnswers]) }));

export default function Quiz({ title, questions, kept, onFinish }) {
  const busy = useChatBusy();
  const [dealt, setDealt] = useKeptState(kept, 'dealt', () => deal(questions));
  const [index, setIndex] = useKeptState(kept, 'index', () => 0);
  // The chosen option's position for each answered question.
  const [picks, setPicks] = useKeptState(kept, 'picks', () => []);
  const [sent, setSent] = useKeptState(kept, 'sent', () => false);

  const missed = dealt.filter((q, i) => q.options[picks[i]] !== q.answer);

  if (index === dealt.length) {
    const score = dealt.length - missed.length;
    return (
      <Stack gap="md">
        <div>
          <Text size="sm" c="ink.5">{title}</Text>
          <Text fz={32} fw={700}>
            {score} / {dealt.length}
          </Text>
        </div>
        {missed.length > 0 ? (
          <Stack gap="xs">
            <Text size="sm" fw={600}>To review</Text>
            {missed.map((q) => (
              <Text key={q.question} size="sm" c="ink.6">
                {q.question} <b>{q.answer}</b>
              </Text>
            ))}
          </Stack>
        ) : (
          <Text size="sm" c="ink.6">Every answer right.</Text>
        )}
        <Group gap="xs">
          <Button
            disabled={sent || busy}
            onClick={() => {
              setSent(true);
              onFinish({
                title,
                score,
                total: dealt.length,
                missed: missed.map((q) => q.question),
              });
            }}
          >
            Next quiz
          </Button>
          <Button
            variant="default"
            onClick={() => {
              setDealt(deal(questions));
              setPicks([]);
              setIndex(0);
            }}
          >
            Try again
          </Button>
        </Group>
      </Stack>
    );
  }

  const { question, options, answer, explanation } = dealt[index];
  const pick = picks[index];
  const answered = pick !== undefined;
  const correct = answered && options[pick] === answer;

  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" c="ink.5">{title}</Text>
        <Text size="sm" c="ink.5" style={{ flexShrink: 0 }}>
          {index + 1} of {dealt.length}
        </Text>
      </Group>
      <Progress
        value={((index + (answered ? 1 : 0)) / dealt.length) * 100}
        size="sm"
        aria-label="Quiz progress"
      />
      <Text fw={700} size="lg">{question}</Text>

      <Stack gap="xs">
        {options.map((option, i) => {
          let state;
          if (answered && option === answer) state = 'right';
          else if (i === pick) state = 'wrong';
          return (
            <button
              key={`${index}-${i}`}
              type="button"
              className={classes.option}
              data-state={state}
              disabled={answered}
              onClick={() => setPicks([...picks, i])}
            >
              <span>{option}</span>
              {state ? (
                <span className={classes.mark}>
                  {state === 'right' ? '✓ Correct' : '✕ Your answer'}
                </span>
              ) : null}
            </button>
          );
        })}
      </Stack>

      <div aria-live="polite">
        {answered ? (
          <Text size="sm" c="ink.6">
            <b>{correct ? 'Right.' : 'Not quite.'}</b> {explanation}
          </Text>
        ) : null}
      </div>
      {answered ? (
        <Button onClick={() => setIndex(index + 1)} style={{ alignSelf: 'flex-start' }}>
          {index + 1 === dealt.length ? 'See score' : 'Next question'}
        </Button>
      ) : null}
    </Stack>
  );
}
