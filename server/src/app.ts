import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {
  PdfWorksheetRequestSchema,
  StoryRemixRequestSchema,
  WorksheetStoriesRequestSchema,
} from './schemas.js';
import { createRateLimiter, type RateLimitOptions } from './middleware/rateLimit.js';
import {
  generateWorksheetStories,
  remixSingleStory,
  ServiceNotConfiguredError,
  type StoryModelClient,
} from './services/storyGenerator.js';
import { generateWorksheetPdf } from './services/pdfGenerator.js';

export interface CreateAppOptions {
  storyClient?: StoryModelClient | null;
  allowedOrigins?: string[];
  isProduction?: boolean;
  rateLimits?: {
    storyRemix?: RateLimitOptions;
    storyWorksheet?: RateLimitOptions;
    pdf?: RateLimitOptions;
  };
}

export const DEFAULT_ALLOWED_ORIGINS = [
  'https://elementarymath.org',
  'https://www.elementarymath.org',
  'https://5th-grade-math-studio.github.io',
];

function normalizeOrigin(origin: string): string {
  return origin
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim()
    .replace(/\/+$/, '')
    .toLowerCase();
}

function parseAllowedOrigins(envVal?: string): string[] {
  if (!envVal || !envVal.trim()) return DEFAULT_ALLOWED_ORIGINS;
  const parsed = envVal
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_ALLOWED_ORIGINS;
}

function isOriginAllowed(origin: string | undefined, allowed: string[], isProduction: boolean): boolean {
  if (!origin) return true; // Non-browser curl / server healthchecks
  const normalized = normalizeOrigin(origin);
  if (allowed.includes(normalized)) return true;
  if (!isProduction && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(normalized)) {
    return true;
  }
  return false;
}

function toSafeFilename(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${cleaned || 'elementary-math-worksheet'}.pdf`;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const isProduction = options.isProduction ?? process.env.NODE_ENV === 'production';
  const allowedOrigins = (
    options.allowedOrigins ?? parseAllowedOrigins(process.env.ALLOWED_ORIGINS)
  )
    .map(normalizeOrigin)
    .filter(Boolean);
  const storyClient = options.storyClient ?? null;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, allowedOrigins, isProduction)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      exposedHeaders: ['Content-Disposition'],
      credentials: false,
      maxAge: 600,
    })
  );

  app.use(express.json({ limit: '32kb' }));

  const remixLimiter = createRateLimiter(
    options.rateLimits?.storyRemix ?? { windowMs: 15 * 60 * 1000, maxRequests: 60 }
  );
  const worksheetStoryLimiter = createRateLimiter(
    options.rateLimits?.storyWorksheet ?? { windowMs: 15 * 60 * 1000, maxRequests: 30 }
  );
  const pdfLimiter = createRateLimiter(
    options.rateLimits?.pdf ?? { windowMs: 15 * 60 * 1000, maxRequests: 30 }
  );

  const sendHealth = (_req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      storyServiceReady: Boolean(storyClient),
      pdfReady: true,
    });
  };

  app.get('/healthz', sendHealth);
  app.get('/api/v1/health', sendHealth);

  app.post('/api/v1/stories/remix', remixLimiter, async (req, res) => {
    const parsed = StoryRemixRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid story request parameters.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }

    try {
      const result = await remixSingleStory(parsed.data, storyClient);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof ServiceNotConfiguredError) {
        res.status(503).json({ error: 'Story remix service is not configured.' });
        return;
      }
      res.status(502).json({ error: 'Unable to remix story right now.' });
    }
  });

  app.post('/api/v1/stories/worksheet', worksheetStoryLimiter, async (req, res) => {
    const parsed = WorksheetStoriesRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid worksheet story parameters.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }

    try {
      const result = await generateWorksheetStories(parsed.data, storyClient);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof ServiceNotConfiguredError) {
        res.status(503).json({ error: 'Story service is not configured.' });
        return;
      }
      res.status(502).json({ error: 'Unable to generate themed stories right now.' });
    }
  });

  app.post('/api/v1/pdf/worksheet', pdfLimiter, async (req, res) => {
    const parsed = PdfWorksheetRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid worksheet PDF parameters.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }

    try {
      const pdfBytes = await generateWorksheetPdf(parsed.data);
      const filename = toSafeFilename(parsed.data.title);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(pdfBytes);
    } catch {
      res.status(500).json({ error: 'Unable to create PDF right now.' });
    }
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      res.status(413).json({ error: 'Request payload is too large.' });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Malformed JSON body.' });
      return;
    }
    next(err);
  });

  return app;
}
