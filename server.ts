import path from 'path';
import { fileURLToPath } from 'url';
import express, { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const APPWRITE_ENDPOINT = (
  process.env.APPWRITE_ENDPOINT ||
  process.env.VITE_APPWRITE_ENDPOINT ||
  'https://nyc.cloud.appwrite.io/v1'
).replace(/\/+$/, '');

const APPWRITE_PROJECT_ID =
  process.env.APPWRITE_PROJECT_ID ||
  process.env.VITE_APPWRITE_PROJECT_ID ||
  '6b18731b002e244c3a09';

// Allow-list of request headers safe to forward to Appwrite Cloud.
const FORWARDED_REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'authorization',
  'content-type',
  'content-length',
  'cookie',
  'range',
  'x-appwrite-project',
  'x-appwrite-locale',
  'x-appwrite-mode',
  'x-appwrite-jwt',
  'x-appwrite-response-format',
  'x-appwrite-timeout',
  'x-appwrite-id',
  'x-appwrite-timestamp',
  'x-appwrite-session',
  'x-appwrite-platform',
  'x-fallback-cookies',
  'x-sdk-version',
  'x-sdk-name',
  'x-sdk-language',
  'x-sdk-platform',
  'x-sdk-graphql',
  'x-sdk-profile',
];

const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'content-disposition',
  'content-range',
  'accept-ranges',
  'cache-control',
  'etag',
  'expires',
  'pragma',
  'x-appwrite-session',
  'x-fallback-cookies',
];

function collectRawBody(req: Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function rewriteSetCookie(raw: string): string {
  // Strip upstream domain so cookie scopes cleanly to the proxy origin.
  return raw.replace(/;\s*Domain=[^;]*/gi, '').replace(/;\s*Path=[^;]*/gi, '; Path=/');
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);

  // Health check for the proxy itself
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, endpoint: APPWRITE_ENDPOINT });
  });

  // Strict fixed-origin proxy to Appwrite Cloud (strips Origin to avoid general_unknown_origin).
  app.use('/api/appwrite', async (req: Request, res: Response) => {
    try {
      const subPath = req.originalUrl.replace(/^\/api\/appwrite/, '');
      if (!subPath.startsWith('/') || subPath.startsWith('//')) {
        res.status(400).json({ message: 'Invalid proxy path' });
        return;
      }

      const targetUrl = new URL(APPWRITE_ENDPOINT + subPath);
      const baseOrigin = new URL(APPWRITE_ENDPOINT).origin;
      if (targetUrl.origin !== baseOrigin) {
        res.status(400).json({ message: 'Blocked cross-origin proxy target' });
        return;
      }

      const headers = new Headers();
      for (const name of FORWARDED_REQUEST_HEADERS) {
        const val = req.headers[name];
        if (typeof val === 'string') {
          headers.set(name, val);
        } else if (Array.isArray(val)) {
          headers.set(name, val.join(', '));
        }
      }
      if (!headers.has('x-appwrite-project')) {
        headers.set('x-appwrite-project', APPWRITE_PROJECT_ID);
      }

      const method = req.method.toUpperCase();
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const body = hasBody ? await collectRawBody(req) : undefined;

      const upstream = await fetch(targetUrl.toString(), {
        method,
        headers,
        body: body && body.length > 0 ? new Uint8Array(body) : undefined,
        redirect: 'manual',
      });

      res.status(upstream.status);

      for (const name of FORWARDED_RESPONSE_HEADERS) {
        const val = upstream.headers.get(name);
        if (val !== null) {
          res.setHeader(name, val);
        }
      }

      const getSetCookie = (upstream.headers as Headers & { getSetCookie?: () => string[] })
        .getSetCookie;
      if (typeof getSetCookie === 'function') {
        const cookies = getSetCookie.call(upstream.headers);
        if (cookies.length > 0) {
          res.setHeader('set-cookie', cookies.map(rewriteSetCookie));
        }
      } else {
        const singleCookie = upstream.headers.get('set-cookie');
        if (singleCookie) {
          res.setHeader('set-cookie', rewriteSetCookie(singleCookie));
        }
      }

      const arrayBuffer = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Proxy request failed';
      res.status(502).json({ message: `Appwrite proxy error: ${message}` });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NearU server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
