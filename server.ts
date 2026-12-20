import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { DEFAULT_SITE_CONTENT } from './src/data/defaultSiteContent.ts';
import type { ContactMessage, SiteContent } from './src/types/cms.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'site-store.json');

// Session signing key kept in memory if SESSION_SECRET env var is unset
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface AdminCredentialRecord {
  username: string;
  passwordHash: string;
  salt: string;
}

interface PersistedStore {
  siteContent: SiteContent;
  adminCredential: AdminCredentialRecord | null;
  messages: ContactMessage[];
}

function ensureStorageDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readStore(): PersistedStore {
  ensureStorageDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const initial: PersistedStore = {
      siteContent: structuredClone(DEFAULT_SITE_CONTENT),
      adminCredential: null,
      messages: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      siteContent: parsed.siteContent ?? structuredClone(DEFAULT_SITE_CONTENT),
      adminCredential: parsed.adminCredential ?? null,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    return {
      siteContent: structuredClone(DEFAULT_SITE_CONTENT),
      adminCredential: null,
      messages: [],
    };
  }
}

function writeStore(store: PersistedStore): void {
  ensureStorageDirs();
  const tempPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

// Constant-time string comparison using SHA-256 digests so lengths never leak
function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string): { salt: string; passwordHash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash };
}

function verifyScryptPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSignedToken(username: string): string {
  const payload = {
    sub: username,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifySignedToken(token: string): { sub: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!safeCompareStrings(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as { sub?: string; exp?: number };
    if (!parsed.sub || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return { sub: parsed.sub };
  } catch {
    return null;
  }
}

function isSafeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/uploads/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeText(val: unknown, fallback = '', maxLen = 2000): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeSiteContent(input: unknown, fallback: SiteContent): SiteContent {
  if (!input || typeof input !== 'object') {
    return fallback;
  }
  const raw = input as Partial<SiteContent>;

  const brand = {
    siteName: sanitizeText(raw.brand?.siteName, fallback.brand.siteName, 80) || fallback.brand.siteName,
    pageTitle: sanitizeText(raw.brand?.pageTitle, fallback.brand.pageTitle, 120) || fallback.brand.pageTitle,
    logoStyle:
      raw.brand?.logoStyle === 'wordmark' ||
      raw.brand?.logoStyle === 'monogram' ||
      raw.brand?.logoStyle === 'image'
        ? raw.brand.logoStyle
        : fallback.brand.logoStyle,
    logoText: sanitizeText(raw.brand?.logoText, fallback.brand.logoText, 60) || fallback.brand.logoText,
    logoMonogram: sanitizeText(raw.brand?.logoMonogram, fallback.brand.logoMonogram, 6) || 'MV',
    logoImageUrl: isSafeImageUrl(raw.brand?.logoImageUrl),
    studioEmail: sanitizeText(raw.brand?.studioEmail, fallback.brand.studioEmail, 120) || fallback.brand.studioEmail,
    locationLabel: sanitizeText(raw.brand?.locationLabel, fallback.brand.locationLabel, 80),
    footerCopyright: sanitizeText(raw.brand?.footerCopyright, fallback.brand.footerCopyright, 120),
  };

  const heroStats = Array.isArray(raw.hero?.stats)
    ? raw.hero.stats.slice(0, 6).map((s, idx) => ({
        id: sanitizeText(s?.id, `stat-${idx + 1}`, 40) || `stat-${idx + 1}`,
        value: sanitizeText(s?.value, '', 40),
        label: sanitizeText(s?.label, '', 60),
      }))
    : fallback.hero.stats;

  const hero = {
    kicker: sanitizeText(raw.hero?.kicker, fallback.hero.kicker, 120),
    headline: sanitizeText(raw.hero?.headline, fallback.hero.headline, 160) || fallback.hero.headline,
    description: sanitizeText(raw.hero?.description, fallback.hero.description, 500),
    primaryCtaLabel: sanitizeText(raw.hero?.primaryCtaLabel, fallback.hero.primaryCtaLabel, 40) || 'Say hey!',
    secondaryCtaLabel: sanitizeText(raw.hero?.secondaryCtaLabel, fallback.hero.secondaryCtaLabel, 40) || 'Explore portfolio',
    stats: heroStats,
  };

  const validIllustrations = new Set([
    'wayfinder',
    'koto',
    'loomis',
    'fieldnotes',
    'verve',
    'monotype',
  ]);

  const projects = Array.isArray(raw.projects)
    ? raw.projects.slice(0, 30).map((p, idx) => ({
        id: sanitizeText(p?.id, `project-${idx + 1}`, 60) || `project-${idx + 1}`,
        title: sanitizeText(p?.title, 'Untitled Project', 120) || 'Untitled Project',
        category: sanitizeText(p?.category, 'Product Design', 50) || 'Product Design',
        year: sanitizeText(p?.year, '2026', 16) || '2026',
        client: sanitizeText(p?.client, 'Client', 80) || 'Client',
        summary: sanitizeText(p?.summary, '', 400),
        illustration: validIllustrations.has(String(p?.illustration))
          ? p.illustration
          : 'wayfinder',
        imageUrl: isSafeImageUrl(p?.imageUrl),
        featured: Boolean(p?.featured),
        role: sanitizeText(p?.role, 'Designer', 80),
        deliverables: Array.isArray(p?.deliverables)
          ? p.deliverables.slice(0, 10).map((d) => sanitizeText(d, '', 80)).filter(Boolean)
          : [],
        outcomeMetric: sanitizeText(p?.outcomeMetric, '', 140),
        challenge: sanitizeText(p?.challenge, '', 1200),
        solution: sanitizeText(p?.solution, '', 1200),
      }))
    : fallback.projects;

  const posts = Array.isArray(raw.posts)
    ? raw.posts.slice(0, 40).map((post, idx) => ({
        id: sanitizeText(post?.id, `post-${idx + 1}`, 60) || `post-${idx + 1}`,
        title: sanitizeText(post?.title, 'Untitled Note', 180) || 'Untitled Note',
        topic: sanitizeText(post?.topic, 'Design', 50) || 'Design',
        date: sanitizeText(post?.date, '2026', 50) || '2026',
        readTime: sanitizeText(post?.readTime, '3 min read', 30) || '3 min read',
        excerpt: sanitizeText(post?.excerpt, '', 400),
        paragraphs: Array.isArray(post?.paragraphs)
          ? post.paragraphs.slice(0, 25).map((para) => sanitizeText(para, '', 3000)).filter(Boolean)
          : [],
        keyTakeaway: sanitizeText(post?.keyTakeaway, '', 500),
      }))
    : fallback.posts;

  const testimonials = Array.isArray(raw.testimonials)
    ? raw.testimonials.slice(0, 24).map((t, idx) => ({
        id: sanitizeText(t?.id, `testimonial-${idx + 1}`, 60) || `testimonial-${idx + 1}`,
        quote: sanitizeText(t?.quote, '', 600),
        authorName: sanitizeText(t?.authorName, 'Client Name', 80) || 'Client Name',
        authorRole: sanitizeText(t?.authorRole, 'Role', 80),
        company: sanitizeText(t?.company, 'Company', 80),
        outcome: sanitizeText(t?.outcome, '', 120),
        avatarUrl: isSafeImageUrl(t?.avatarUrl),
      }))
    : fallback.testimonials;

  const capabilities = Array.isArray(raw.about?.capabilities)
    ? raw.about.capabilities.slice(0, 12).map((c, idx) => ({
        id: sanitizeText(c?.id, `cap-${idx + 1}`, 40) || `cap-${idx + 1}`,
        index: sanitizeText(c?.index, String(idx + 1).padStart(2, '0'), 10),
        title: sanitizeText(c?.title, 'Capability', 100),
        description: sanitizeText(c?.description, '', 400),
      }))
    : fallback.about.capabilities;

  const experience = Array.isArray(raw.about?.experience)
    ? raw.about.experience.slice(0, 15).map((e, idx) => ({
        id: sanitizeText(e?.id, `exp-${idx + 1}`, 40) || `exp-${idx + 1}`,
        period: sanitizeText(e?.period, '', 50),
        role: sanitizeText(e?.role, '', 100),
        studio: sanitizeText(e?.studio, '', 100),
        location: sanitizeText(e?.location, '', 80),
      }))
    : fallback.about.experience;

  return {
    brand,
    hero,
    portfolioHeading: sanitizeText(raw.portfolioHeading, fallback.portfolioHeading, 80) || 'Portfolio',
    portfolioSubheading: sanitizeText(raw.portfolioSubheading, fallback.portfolioSubheading, 240),
    projects,
    blogHeading: sanitizeText(raw.blogHeading, fallback.blogHeading, 80) || 'Blog',
    blogSubheading: sanitizeText(raw.blogSubheading, fallback.blogSubheading, 240),
    posts,
    testimonialsHeading: sanitizeText(raw.testimonialsHeading, fallback.testimonialsHeading, 80) || 'Client Words',
    testimonialsSubheading: sanitizeText(raw.testimonialsSubheading, fallback.testimonialsSubheading, 240),
    testimonials,
    about: {
      heading: sanitizeText(raw.about?.heading, fallback.about.heading, 80) || 'About',
      bio: sanitizeText(raw.about?.bio, fallback.about.bio, 1500),
      capabilities,
      experience,
    },
    contact: {
      heading: sanitizeText(raw.contact?.heading, fallback.contact.heading, 80) || 'Say hello!',
      description: sanitizeText(raw.contact?.description, fallback.contact.description, 400),
      ctaLabel: sanitizeText(raw.contact?.ctaLabel, fallback.contact.ctaLabel, 40) || 'Say hey!',
      availabilityNote: sanitizeText(raw.contact?.availabilityNote, fallback.contact.availabilityNote, 100),
    },
  };
}

// Simple in-memory rate limit for auth attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (record.count >= 15) {
    return false;
  }
  record.count += 1;
  return true;
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return {
      username: envUser || 'admin',
      password: envPass,
    };
  }
  return null;
}

interface AuthenticatedRequest extends Request {
  adminUser?: string;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifySignedToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminUser = verified.sub;
  next();
}

function validateImageMagicBytes(buf: Buffer, mimeType: string): string | null {
  if (mimeType === 'image/png') {
    if (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return 'png';
    }
    return null;
  }
  if (mimeType === 'image/jpeg') {
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return 'jpg';
    }
    return null;
  }
  if (mimeType === 'image/webp') {
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }
    return null;
  }
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  const sseClients = new Set<Response>();

  const broadcastSiteContent = (content: SiteContent) => {
    const payload = `data: ${JSON.stringify(content)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  // Public site content
  app.get('/api/content', (_req, res) => {
    const store = readStore();
    res.json(store.siteContent);
  });

  // Live content stream (SSE)
  app.get('/api/content/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    sseClients.add(res);

    const store = readStore();
    res.write(`data: ${JSON.stringify(store.siteContent)}\n\n`);

    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Public contact message submission
  app.post('/api/contact', (req, res) => {
    const { name, email, topic, message } = req.body ?? {};
    const cleanName = sanitizeText(name, '', 100);
    const cleanEmail = sanitizeText(email, '', 120);
    const cleanTopic = sanitizeText(topic, 'General', 80);
    const cleanMessage = sanitizeText(message, '', 2000);

    if (!cleanName || !cleanEmail || !cleanMessage) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const store = readStore();
    const entry: ContactMessage = {
      id: crypto.randomUUID(),
      name: cleanName,
      email: cleanEmail,
      topic: cleanTopic,
      message: cleanMessage,
      sentAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    store.messages = [entry, ...store.messages].slice(0, 100);
    writeStore(store);

    res.status(201).json({ ok: true, entry });
  });

  // Admin auth status
  app.get('/api/admin/auth-status', (req, res) => {
    const envCreds = getEnvAdminCredentials();
    const store = readStore();
    const configured = Boolean(envCreds || store.adminCredential);

    const authHeader = req.headers.authorization;
    let authenticated = false;
    let username: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const verified = verifySignedToken(authHeader.slice('Bearer '.length).trim());
      if (verified) {
        authenticated = true;
        username = verified.sub;
      }
    }

    res.json({
      configured,
      envManaged: Boolean(envCreds),
      authenticated,
      username,
    });
  });

  // First-run atomic admin claim route (locked once claimed or when env password exists)
  app.post('/api/admin/claim', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    if (getEnvAdminCredentials()) {
      res.status(403).json({ error: 'Admin credentials are managed by environment secrets.' });
      return;
    }

    const store = readStore();
    if (store.adminCredential) {
      res.status(403).json({ error: 'Admin access has already been claimed. Please sign in.' });
      return;
    }

    const username = sanitizeText(req.body?.username, '', 60);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const { salt, passwordHash } = hashPassword(password);
    store.adminCredential = { username, passwordHash, salt };
    writeStore(store);

    const token = createSignedToken(username);
    res.status(201).json({ token, username });
  });

  // Admin login route
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }

    const username = sanitizeText(req.body?.username, '', 60);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userMatches = safeCompareStrings(username, envCreds.username);
      const passMatches = safeCompareStrings(password, envCreds.password);
      if (!userMatches || !passMatches) {
        res.status(401).json({ error: 'Invalid admin username or password.' });
        return;
      }
      const token = createSignedToken(envCreds.username);
      res.json({ token, username: envCreds.username });
      return;
    }

    const store = readStore();
    if (!store.adminCredential) {
      res.status(409).json({ error: 'Admin account is not set up yet. Please claim it first.' });
      return;
    }

    const userMatches = safeCompareStrings(username, store.adminCredential.username);
    const passMatches = verifyScryptPassword(
      password,
      store.adminCredential.salt,
      store.adminCredential.passwordHash
    );

    if (!userMatches || !passMatches) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const token = createSignedToken(store.adminCredential.username);
    res.json({ token, username: store.adminCredential.username });
  });

  // Protected: update full site content
  app.put('/api/admin/content', requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = readStore();
    const sanitized = sanitizeSiteContent(req.body, store.siteContent);
    store.siteContent = sanitized;
    writeStore(store);
    broadcastSiteContent(sanitized);
    res.json(sanitized);
  });

  // Protected: reset content to defaults
  app.post('/api/admin/reset-defaults', requireAdmin, (_req, res) => {
    const store = readStore();
    store.siteContent = structuredClone(DEFAULT_SITE_CONTENT);
    writeStore(store);
    broadcastSiteContent(store.siteContent);
    res.json(store.siteContent);
  });

  // Protected: list & delete visitor messages
  app.get('/api/admin/messages', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json(store.messages);
  });

  app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, '', 80);
    const store = readStore();
    store.messages = store.messages.filter((m) => m.id !== id);
    writeStore(store);
    res.json({ ok: true });
  });

  // Protected: update admin credentials (when not managed via env secrets)
  app.post('/api/admin/change-password', requireAdmin, (req: AuthenticatedRequest, res) => {
    if (getEnvAdminCredentials()) {
      res.status(403).json({ error: 'Credentials are controlled via environment secrets.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = sanitizeText(req.body?.newUsername, '', 60);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const store = readStore();
    if (!store.adminCredential) {
      res.status(400).json({ error: 'Admin account not initialized.' });
      return;
    }

    if (
      !verifyScryptPassword(
        currentPassword,
        store.adminCredential.salt,
        store.adminCredential.passwordHash
      )
    ) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const targetUsername = newUsername.length >= 3 ? newUsername : store.adminCredential.username;
    if (newPassword.length > 0 && newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    if (newPassword.length >= 6) {
      const { salt, passwordHash } = hashPassword(newPassword);
      store.adminCredential = { username: targetUsername, passwordHash, salt };
    } else {
      store.adminCredential = {
        ...store.adminCredential,
        username: targetUsername,
      };
    }

    writeStore(store);
    const token = createSignedToken(store.adminCredential.username);
    res.json({ ok: true, username: store.adminCredential.username, token });
  });

  // Protected: raster image upload (PNG / JPG / WEBP)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const mimeType = sanitizeText(req.body?.mimeType, '', 40).toLowerCase();
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';

    if (!dataBase64) {
      res.status(400).json({ error: 'No image data provided.' });
      return;
    }

    const base64Body = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(base64Body, 'base64');

    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 2MB.' });
      return;
    }

    const ext = validateImageMagicBytes(buffer, mimeType);
    if (!ext) {
      res.status(400).json({ error: 'Only valid PNG, JPEG, or WebP images are supported.' });
      return;
    }

    ensureStorageDirs();
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/api/uploads/${fileName}` });
  });

  // Public safe image download route with strict path confinement
  app.get('/api/uploads/:file', (req, res) => {
    const rawFile = req.params.file;
    if (!/^[a-f0-9-]+\.(png|jpg|webp)$/i.test(rawFile)) {
      res.status(404).end();
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, rawFile);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolvedPath);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
