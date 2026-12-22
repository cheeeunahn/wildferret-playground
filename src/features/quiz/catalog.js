import { z } from 'zod';
import { basicCatalog } from '@a2ui/web_core/v1_0';

// The contract between the agent and the page. The page registers React
// components under these names (components/AgentSurface.jsx). The Worker reads
// the same schemas from worker/catalog.json, which `pnpm catalog` writes from
// this file: the built-ins are custom elements, which the Workers runtime cannot
// load. Descriptions are prompt text: the model reads them.
export const QUIZ_CATALOG_ID =
  'https://playground.wildferret.dev/catalogs/quiz/v1/catalog.json';

export const QuizApi = {
  name: 'Quiz',
  schema: z
    .object({
      title: z.string().describe('Short topic name shown above the questions.'),
      questions: z
        .array(
          z.object({
            question: z.string(),
            answer: z.string().describe('The one correct answer.'),
            wrongAnswers: z
              .array(z.string())
              .min(1)
              .max(4)
              .describe(
                '3 plausible but wrong answers, or 1 for true/false. The page mixes them with the correct one, so never refer to an option by letter or position.',
              ),
            explanation: z
              .string()
              .describe('One sentence on why the answer is right.'),
          }),
        )
        .min(1)
        .max(10),
    })
    .describe(
      'Multiple-choice quiz. Shows one question at a time, grades each answer on the spot, and reports the score back when finished.',
    ),
};

export const FlashcardsApi = {
  name: 'Flashcards',
  schema: z
    .object({
      title: z.string().describe('Short topic name shown above the cards.'),
      cards: z
        .array(
          z.object({
            front: z.string().describe('Term or prompt. Keep it short.'),
            back: z.string().describe('Definition or answer. Keep it short.'),
          }),
        )
        .min(1)
        .max(20),
    })
    .describe(
      'Flippable study cards. The learner marks each as known or still learning, and the result is reported back when finished.',
    ),
};

// The A2UI built-ins the agent may combine with ours. Image, Video and Modal are
// left out, and so is openUrl: the model would have to make up the addresses.
// Card is out because the page already frames every surface.
const BUILT_IN_COMPONENTS = [
  'Button',
  'CheckBox',
  'ChoicePicker',
  'Column',
  'Divider',
  'Row',
  'Slider',
  'Tabs',
  'Text',
  'TextField',
];
const BUILT_IN_FUNCTIONS = ['formatString', 'required'];

export const createQuizCatalog = (components) =>
  basicCatalog.derive({
    catalogId: QUIZ_CATALOG_ID,
    components: [...BUILT_IN_COMPONENTS, ...components],
    functions: BUILT_IN_FUNCTIONS,
  });
