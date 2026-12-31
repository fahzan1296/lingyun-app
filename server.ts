import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const GITHUB_RELEASE_PREFIX = '/fahzan1296/lingyun/releases/';

function isOfficialReleaseUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'github.com' ||
      !url.pathname.startsWith(GITHUB_RELEASE_PREFIX)
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/model', async (req, res) => {
    const target = isOfficialReleaseUrl(String(req.query.url || ''));
    if (!target) {
      res.status(400).json({ error: 'Only official Lingyun GitHub release URLs are proxied.' });
      return;
    }
    try {
      const upstream = await fetch(target, {
        redirect: 'follow',
        signal: AbortSignal.timeout(120_000),
      });
      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({ error: 'Model download failed.' });
        return;
      }
      res.setHeader('Content-Type', 'application/octet-stream');
      const length = upstream.headers.get('content-length');
      if (length) res.setHeader('Content-Length', length);
      Readable.from(upstream.body as unknown as AsyncIterable<Uint8Array>)
        .on('error', () => res.destroy())
        .pipe(res);
    } catch {
      res.status(502).json({ error: 'Model download failed.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lingyun server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
