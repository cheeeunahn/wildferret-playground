# wildferret's playground

A small React + Vite site at [playground.wildferret.dev](https://playground.wildferret.dev),
deployed to Cloudflare Workers as static assets plus one small API Worker.

## Routes

| URL | What |
| --- | --- |
| `/` | redirects to `/songs/` |
| `/songs/` | the Strudel piece archive and its player |
| `/tools/` | the tools tab: pick a tool, use it inside the page |
| `/tools/<tool-id>/` | one tool on its own page, without the site chrome |
| `/quiz/` | a study chatbot whose agent builds its own interface: quizzes, flashcards, forms, plans |
| `/api/quiz` | the chatbot's endpoint, served by `worker/` |
| `/otaku-diary`, `/otaku-diary/privacy` | 301 to [deepdivelog.app](https://deepdivelog.app), where the anime diary now lives as 다이브로그 (`public/_redirects`) |

Routing is client-side (`react-router-dom`), so `wrangler.jsonc` sets
`not_found_handling: "single-page-application"` to serve `index.html` for
every path. `public/_redirects` is applied by the assets layer before that
fallback, so the old diary URLs redirect instead of rendering the site.

## Project structure

```
src/
  main.jsx                  app bootstrap and providers
  app/                      global routing, theme, and styles
  shared/                   UI shared by multiple features
  features/
    index.js                feature registry (routing + navigation)
    songs/
      SongsPage.jsx
      components/           song-specific reusable UI
      library/              song registry + one file per song
    tools/
      ToolsPage.jsx
      ToolPage.jsx
      catalog/              tool registry + one folder per tool
    quiz/
      QuizPage.jsx          the chat
      catalog.js            A2UI component schemas, shared with the Worker
      components/           the React side of those schemas
worker/
  index.js                  routes /api/*, hands the rest to the assets
  catalog.json              generated from the quiz feature's catalog.js
  quiz.js                   calls Claude and streams back A2UI messages
.github/workflows/
  claude-code-review.yml    Claude Code review on every pull request
```

The repository is organized by feature rather than by file type. A feature owns
its pages, components, data, and feature-specific routes, which keeps unrelated
categories from becoming coupled as the playground grows.

## Adding content

### A song

1. Add one song module under `src/features/songs/library/` that exports its
   `id`, `name`, and `code`.
2. Import it in `src/features/songs/library/index.js` and append it to `SONGS`.

### A tool

1. Add a folder under `src/features/tools/catalog/` containing the tool's UI,
   styles, logic, and an `index.js` metadata export.
2. Import that metadata in `src/features/tools/catalog/index.js` and append it
   to `TOOLS`. Its `id` becomes the last segment of `/tools/<tool-id>/`.

### Another category

1. Add `src/features/<category>/` with its page and an `index.js` feature
   descriptor (`id`, `label`, `path`, and `Component`).
2. Register the descriptor in `src/features/index.js`.

The feature registry automatically supplies the main route and navigation tab.
A feature can also declare `standaloneRoutes` when it needs routes outside the
shared site layout, as tools currently does for the full-window tool view.

### An unlisted page

`src/features/index.js` has two lists for pages that stay out of the
navigation: `UNLISTED_PAGES` sit inside the site frame, and
`STANDALONE_PAGES` fill the whole screen themselves.

## The quiz chatbot

`/quiz/` is a sample of [A2UI](https://github.com/a2ui-project/a2ui), where an
agent replies with UI described as data instead of code:

1. `catalog.js` lists the components the agent may use: our own `Quiz` and
   `Flashcards`, defined as Zod schemas, and a selection of A2UI's built-ins
   (text, tabs, inputs, buttons). The agent combines them to fit the request,
   so the same chat can answer with a quiz, a form, a checklist or tabs.
2. The Worker turns them into instructions for Claude with `@a2ui/agent`,
   validates what comes back, and streams A2UI messages to the page.
3. The page renders them with `@a2ui/react`. Inputs and quiz answers are handled
   in the browser; buttons such as "Next quiz" send the values back to the agent
   as an A2UI action. "View A2UI messages" under each reply shows the data
   behind it.

To let the agent use another component, add its schema to `catalog.js`, list it
in `scripts/build-catalog.mjs`, and register its React component in
`components/AgentSurface.jsx`. `worker/catalog.json` is generated from
`catalog.js` by `pnpm catalog`, which `pnpm dev` and `pnpm build` run for you.

It needs an Anthropic API key from the
[Claude Console](https://platform.claude.com/settings/keys). Locally, add
`ANTHROPIC_API_KEY=...` to `.dev.vars` (git-ignored), which both `pnpm dev` and
`wrangler dev` read. For the deployed site:

```sh
pnpm wrangler secret put ANTHROPIC_API_KEY
```

The endpoint is public, so it is limited to 10 requests a minute per IP address,
or per /64 network on IPv6 (`ratelimits` in `wrangler.jsonc`). Set a spend limit in the Console as well.

## Deploys and pull requests

Cloudflare Workers Builds deploys `main` to
[playground.wildferret.dev](https://playground.wildferret.dev). Every other
branch gets a Preview at `<branch>-wildferret-playground.<subdomain>.workers.dev`,
built with `wrangler preview`; that is why `wrangler.jsonc` has
`"preview_urls": true` and an empty `"previews": {}` block. Preview links are
behind Cloudflare Access sign-in.

Cloudflare's bot comments on a pull request once but does not update that
comment on later pushes, so `.github/workflows/preview-link.yml` keeps a
"Preview" comment current: it waits for the Workers Builds check on each new
commit and updates the comment with the result and the branch's link.

Every pull request is also reviewed by Claude Code
(`.github/workflows/claude-code-review.yml`), which needs a
`CLAUDE_CODE_OAUTH_TOKEN` repository secret. GitHub only runs it once the
workflow file is on `main`.

## Commands

```sh
pnpm dev        # vite dev server
pnpm lint       # oxlint
pnpm build      # production build into dist/
pnpm preview    # serve the build locally
```
