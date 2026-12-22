import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function readDevVars() {
  try {
    return parseEnv(
      readFileSync(new URL('.dev.vars', import.meta.url), 'utf8'),
    );
  } catch {
    // No file means no keys; the API answers with a clear error.
    return {};
  }
}

// Serves the Worker's /api routes from `pnpm dev`, with the same handler and
// the same .dev.vars that `wrangler dev` uses.
function workerApiDev() {
  return {
    name: 'worker-api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        try {
          const { default: worker } = await server.ssrLoadModule(
            '/worker/index.js',
          );
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
          const response = await worker.fetch(
            new Request(new URL(req.originalUrl, 'http://localhost'), {
              method: req.method,
              headers: { 'content-type': 'application/json' },
              body: hasBody ? Readable.toWeb(req) : undefined,
              duplex: 'half',
            }),
            readDevVars(),
          );
          res.writeHead(response.status, Object.fromEntries(response.headers));
          await pipeline(Readable.fromWeb(response.body), res);
        } catch (error) {
          // The visitor closing the page mid-reply is not a server error.
          if (error.code === 'ERR_STREAM_PREMATURE_CLOSE') return;
          if (res.headersSent) res.destroy();
          else next(error);
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), workerApiDev()],
})
