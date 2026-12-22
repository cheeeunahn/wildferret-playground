import Anthropic from '@anthropic-ai/sdk';
import { A2uiGenerator, CatalogConfig, ExpressFormatFactory } from '@a2ui/agent';
import { Catalog } from '@a2ui/web_core/catalog';
import catalogDocument from './catalog.json' with { type: 'json' };
import { rateLimitKey } from './rateLimitKey.js';

const MODEL = 'claude-opus-5-6';
// This endpoint is public and every call costs money, so a request is bounded.
const MAX_MESSAGES = 40;
const MAX_CHARS = 60_000;

const catalog = Catalog.fromJson(catalogDocument);
const generator = new A2uiGenerator(
  [new CatalogConfig(catalog)],
  undefined,
  new ExpressFormatFactory(),
);
const capabilities = { '1.0': { supportedCatalogIds: [catalog.id] } };

const INSTRUCTIONS = `You are a friendly study buddy in a chat. You help people learn, and you answer with interfaces you compose for the request rather than with long text.

Reply with one short sentence and one interface. Pick what fits, and combine components freely:
- Quiz: when the user names a topic or pastes notes, or asks to be tested. 5 questions by default, at most 10.
- Flashcards: when they want cards or want to memorise terms. 8 cards by default, at most 20.
- A setup form: when they want to choose the topic, length or difficulty themselves. Bind every input to the data model, and send the values in the Button's Event.
- A study plan: a Column with a CheckBox per task, grouped by day, each bound to its own path so it can be ticked.
- A comparison or lesson: Tabs, with one side or step per tab. A lesson can end with a Quiz in its last tab.

Rules:
- Give root a Column when it holds more than one component. Headings are Text with Markdown, such as Text("### Day 1").
- Label every Button with a Text child, and give its Event a userMessage that says in the user's words what the click means.
- Quiz and Flashcards report their own results, so they need no Button.
- If the user pasted notes, base every question on those notes.
- Only state facts and ask questions you are sure of, and make sure no wrong answer could also be correct.
- A message starting with "A2UI action:" is sent by the interface, not typed. For "finished", comment on the result in one or two sentences, then show a new Quiz that targets what they missed, or a slightly harder one if they missed nothing. For any other action, do what its name and context say.
- Never put questions or their answers in the chat text. They belong in the interface.
- Write in the user's language. The chat text itself is plain text, so use Markdown only inside Text components.

A setup form looks like this:
<a2ui>
surface("setup")
$/topic = ""
$/count = 5
$/level = ["medium"]
root = Column([Text("### Build your quiz"), topic, count, level, start])
topic = TextField("Topic", $/topic, "e.g. photosynthesis")
count = Slider("Questions", 3, 10, $/count, 7)
level = ChoicePicker("Difficulty", "mutuallyExclusive", [{label: "Easy", value: "easy"}, {label: "Medium", value: "medium"}, {label: "Hard", value: "hard"}], $/level, "chips")
start = Button(Text("Start quiz"), "primary", Event("start_quiz", {topic: $/topic, count: $/count, level: $/level}, userMessage=formatString("Quiz me on \${/topic}")), checks=[?required($/topic, "Enter a topic first.")])
</a2ui>`;

const json = (status, error) => Response.json({ error }, { status });

function readMessages(body) {
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  if (messages.length > MAX_MESSAGES) return null;

  let chars = 0;
  for (const message of messages) {
    if (message?.role !== 'user' && message?.role !== 'assistant') return null;
    if (typeof message.content !== 'string' || !message.content.trim()) {
      return null;
    }
    chars += message.content.length;
  }
  if (chars > MAX_CHARS) return null;
  if (messages[0].role !== 'user' || messages.at(-1).role !== 'user') {
    return null;
  }
  return messages.map(({ role, content }) => ({ role, content }));
}

function describeError(error) {
  if (error instanceof Anthropic.AuthenticationError) {
    return 'The server’s Anthropic API key was rejected.';
  }
  if (error instanceof Anthropic.RateLimitError) {
    return 'The model is busy right now. Try again in a moment.';
  }
  if (error instanceof Anthropic.APIError) {
    return 'The model could not be reached. Try again in a moment.';
  }
  return 'The reply could not be displayed. Try again.';
}

/**
 * POST /api/quiz with `{messages: [{role, content}]}`.
 *
 * Streams one JSON object per line: `{type: 'text', text}`,
 * `{type: 'a2ui', messages}` with validated A2UI messages, then either
 * `{type: 'done', raw}` or `{type: 'error', error}`. `raw` is the model's own
 * output, which the page sends back as the assistant turn on the next request.
 */
export async function handleQuizRequest(request, env) {
  if (request.method !== 'POST') return json(405, 'Use POST.');
  if (!env.ANTHROPIC_API_KEY) {
    return json(503, 'ANTHROPIC_API_KEY is not set on the server.');
  }

  if (env.QUIZ_RATE_LIMITER) {
    const key = rateLimitKey(request.headers.get('cf-connecting-ip'));
    const { success } = await env.QUIZ_RATE_LIMITER.limit({ key });
    if (!success) return json(429, 'Too many requests. Wait a minute.');
  }

  const messages = readMessages(await request.json().catch(() => null));
  if (!messages) {
    return json(400, 'This chat is too long or malformed. Start a new one.');
  }

  const processor = generator.createProcessor(capabilities);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const abort = new AbortController();
  const encoder = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      const send = (event) => {
        if (abort.signal.aborted) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const sendParts = (parts) => {
        for (const part of parts) {
          if (part.type === 'text') send({ type: 'text', text: part.text });
          else send({ type: 'a2ui', messages: part.a2ui });
        }
      };

      try {
        const reply = client.beta.messages.stream(
          {
            model: MODEL,
            max_tokens: 16_000,
            output_config: { effort: 'low' },
            // Re-runs a request the safety classifiers decline on another model.
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            cache_control: { type: 'ephemeral' },
            system: `${INSTRUCTIONS}\n\n${processor.promptSnippet}`,
            messages,
          },
          { signal: abort.signal },
        );

        const parser = processor.openStream();
        let raw = '';
        for await (const event of reply) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            raw += event.delta.text;
            sendParts(parser.feed(event.delta.text));
          }
        }

        const { stop_reason: stopReason } = await reply.finalMessage();
        if (stopReason === 'refusal') {
          send({ type: 'error', error: 'I can’t help with that topic.' });
        } else if (stopReason !== 'end_turn' || !raw.trim()) {
          send({ type: 'error', error: 'The reply was cut short. Try again.' });
        } else {
          sendParts(parser.close());
          send({ type: 'done', raw });
        }
      } catch (error) {
        if (!abort.signal.aborted) {
          console.error('quiz:', error);
          send({ type: 'error', error: describeError(error) });
        }
      }
      if (!abort.signal.aborted) controller.close();
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(body, {
    headers: {
      'content-type': 'application/x-ndjson',
      'cache-control': 'no-store',
    },
  });
}
