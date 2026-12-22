import { Component } from 'react';
import { Button, Paper, Stack, Text } from '@mantine/core';

/**
 * Keeps a page that fails from taking the whole site down with it. The usual
 * cause is a lazy page whose file is gone since a deploy, or a dropped
 * connection, and reloading fixes both. Key it by path, so that moving to
 * another page clears the error.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Paper
        bg="var(--wf-surface)"
        radius="lg"
        p="xl"
        withBorder
        role="alert"
        style={{ borderColor: 'var(--wf-hairline)' }}
      >
        <Stack gap="sm" align="center" ta="center">
          <Text fw={700}>This page didn&rsquo;t load</Text>
          <Text size="sm" c="ink.5">
            The site may have been updated, or your connection dropped.
          </Text>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </Stack>
      </Paper>
    );
  }
}
