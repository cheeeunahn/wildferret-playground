import { lazy } from 'react';

export const quizFeature = {
  id: 'quiz',
  label: 'quiz',
  path: 'quiz',
  // The A2UI renderer is heavy, so only this page loads it.
  Component: lazy(() => import('./QuizPage')),
};
