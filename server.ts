import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiRouter, type ApiContext } from './src/server/api.ts';
import { renderSeoHtmlResponse, resolvePublicOrigin } from './src/server/seo.ts';

const DISCOVERY_FILES: Record<string, { file: string; contentType: string }> = {
  '/robots.txt': { file: 'robots.txt', contentType: 'text/plain; charset=utf-8' },
  '/sitemap.xml': { file: 'sitemap.xml', contentType: 'application/xml; charset=utf-8' },
  '/llms.txt': { file: 'llms.txt', contentType: 'text/plain; charset=utf-8' },
  '/llms-full.txt': { file: 'llms-full.txt', contentType: 'text/plain; charset=utf-8' },
  '/site.webmanifest': {
    file: 'site.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
};

export async function createDeployOSServer(options?: {
  isProd?: boolean;
  rootDir?: string;
  origin?: string;
  apiContext?: ApiContext;
}) {
  const app = express();
  const isProd = options?.isProd ?? process.env.NODE_ENV === 'production';
  const rootDir = options?.rootDir ?? process.cwd();
  const origin = resolvePublicOrigin(options?.origin);

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const api = options?.apiContext ?? createApiRouter();
  await api.store.init();
  app.use('/api', api.router);

  const distDir = path.resolve(rootDir, 'dist');
  const publicDir = path.resolve(rootDir, 'public');

  // Well-known LLM discovery redirect
  app.get('/.well-known/llms.txt', (_req, res) => {
    res.redirect(301, '/llms.txt');
  });

  // Serve generated SEO & LLM discovery files with explicit UTF-8 MIME headers
  for (const [routePath, spec] of Object.entries(DISCOVERY_FILES)) {
    app.get(routePath, (_req, res) => {
      const candidateDist = path.join(distDir, spec.file);
      const candidatePublic = path.join(publicDir, spec.file);
      const target = fs.existsSync(candidateDist)
        ? candidateDist
        : fs.existsSync(candidatePublic)
        ? candidatePublic
        : null;
      if (!target) {
        res.status(404).type('text/plain').send(`${spec.file} not found.`);
        return;
      }
      res.setHeader('Content-Type', spec.contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(target);
    });
  }

  if (!isProd) {
    // Handle canonical redirects & noindex headers before Vite SPA middleware
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/src/') &&
        !req.path.startsWith('/@') &&
        !req.path.startsWith('/node_modules/') &&
        !path.extname(req.path)
      ) {
        const preview = renderSeoHtmlResponse(req.path, '', origin);
        if (preview.status === 301 && preview.redirectLocation) {
          res.redirect(301, preview.redirectLocation);
          return;
        }
        for (const [hKey, hVal] of Object.entries(preview.headers)) {
          if (hKey.toLowerCase() !== 'content-type') {
            res.setHeader(hKey, hVal);
          }
        }
      }
      next();
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { maxAge: '1d', index: false, redirect: false }));
    app.use(express.static(publicDir, { maxAge: '1d', index: false, redirect: false }));

    const distIndex = path.join(distDir, 'index.html');
    const cachedTemplate = fs.existsSync(distIndex) ? fs.readFileSync(distIndex, 'utf8') : null;

    app.get('*', (req, res) => {
      const template =
        cachedTemplate ?? (fs.existsSync(distIndex) ? fs.readFileSync(distIndex, 'utf8') : null);
      if (!template) {
        res.status(404).send('Build output not found. Run npm run build first.');
        return;
      }

      const rendered = renderSeoHtmlResponse(req.path, template, origin);
      for (const [k, v] of Object.entries(rendered.headers)) {
        res.setHeader(k, v);
      }
      if (rendered.status === 301 && rendered.redirectLocation) {
        res.redirect(301, rendered.redirectLocation);
        return;
      }
      res.status(rendered.status).send(rendered.html);
    });
  }

  return { app, store: api.store, cache: api.cache };
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;
  const { app, store, cache } = await createDeployOSServer({ isProd });

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `DeployOS server listening on http://0.0.0.0:${port} (mode=${isProd ? 'production' : 'development'}, storage=${store.storageBackend})`
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down DeployOS cleanly...`);
    server.close(async () => {
      try {
        await Promise.allSettled([cache.close(), store.close()]);
      } catch {
        // Ignore shutdown close errors
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

const currentFile = path.resolve(fileURLToPath(import.meta.url)).toLowerCase();
const entryFile = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';

if (currentFile === entryFile) {
  startServer().catch((err) => {
    console.error('Failed to start DeployOS server:', err);
    process.exit(1);
  });
}
