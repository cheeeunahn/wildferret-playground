// Writes worker/catalog.json from src/features/quiz/catalog.js. `pnpm dev` and
// `pnpm build` run it first, so the Worker and the page always agree.
import { writeFileSync } from 'node:fs';
import {
  createQuizCatalog,
  FlashcardsApi,
  QuizApi,
} from '../src/features/quiz/catalog.js';

const document = createQuizCatalog([QuizApi, FlashcardsApi]).toJson();
writeFileSync(
  new URL('../worker/catalog.json', import.meta.url),
  `${JSON.stringify(document, null, 2)}\n`,
);
