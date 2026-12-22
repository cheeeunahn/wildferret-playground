import { useState } from 'react';
import { Button, Group, Stack, Text } from '@mantine/core';
import { useChatBusy } from '../chatBusy';
import { useKeptState } from '../keptState';
import classes from './cards.module.css';

export default function Flashcards({ title, cards, kept, onFinish }) {
  const busy = useChatBusy();
  // The cards in this round: all of them, then only the ones still learning.
  const [round, setRound] = useKeptState(kept, 'round', () => cards);
  const [index, setIndex] = useKeptState(kept, 'index', () => 0);
  const [flipped, setFlipped] = useState(false);
  const [learning, setLearning] = useKeptState(kept, 'learning', () => []);
  // Every card missed in any round: a card learned on the second try is still
  // one the next quiz should cover.
  const [everMissed, setEverMissed] = useKeptState(
    kept,
    'everMissed',
    () => [],
  );
  const [sent, setSent] = useKeptState(kept, 'sent', () => false);

  const start = (nextRound) => {
    setRound(nextRound);
    setLearning([]);
    setIndex(0);
    setFlipped(false);
  };

  if (index === round.length) {
    return (
      <Stack gap="md">
        <div>
          <Text size="sm" c="ink.5">{title}</Text>
          <Text fz={32} fw={700}>
            {round.length - learning.length} / {round.length} known
          </Text>
        </div>
        <Group gap="xs">
          <Button
            disabled={sent || busy}
            onClick={() => {
              setSent(true);
              onFinish({
                title,
                score: cards.length - everMissed.length,
                total: cards.length,
                missed: everMissed.map((card) => card.front),
              });
            }}
          >
            Quiz me on these
          </Button>
          {learning.length > 0 ? (
            <Button variant="default" onClick={() => start(learning)}>
              Repeat {learning.length} still learning
            </Button>
          ) : (
            <Button
              variant="default"
              onClick={() => {
                setEverMissed([]);
                start(cards);
              }}
            >
              Start over
            </Button>
          )}
        </Group>
      </Stack>
    );
  }

  const card = round[index];
  const next = (known) => {
    if (!known) {
      setLearning([...learning, card]);
      if (!everMissed.includes(card)) setEverMissed([...everMissed, card]);
    }
    setFlipped(false);
    setIndex(index + 1);
  };

  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" c="ink.5">{title}</Text>
        <Text size="sm" c="ink.5" style={{ flexShrink: 0 }}>
          {index + 1} of {round.length}
        </Text>
      </Group>
      {/* Keyed by card, so the next card starts face up instead of turning
          back and showing its answer on the way. */}
      <button
        key={index}
        type="button"
        className={classes.card}
        data-flipped={flipped || undefined}
        onClick={() => setFlipped(!flipped)}
      >
        <span className={classes.inner}>
          <span className={classes.face} aria-hidden={flipped}>
            {card.front}
            <span className={classes.hint}>Tap to flip</span>
          </span>
          <span
            className={`${classes.face} ${classes.back}`}
            aria-hidden={!flipped}
          >
            {card.back}
          </span>
        </span>
      </button>
      <Group grow gap="xs">
        <Button variant="default" onClick={() => next(false)}>
          Still learning
        </Button>
        <Button onClick={() => next(true)}>I know it</Button>
      </Group>
    </Stack>
  );
}
