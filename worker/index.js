import { handleQuizRequest } from './quiz.js';

// Everything except the API is a static asset, SPA fallback included.
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/quiz') return handleQuizRequest(request, env);
    if (pathname.startsWith('/api/')) {
      return Response.json({ error: 'Not found.' }, { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
};
