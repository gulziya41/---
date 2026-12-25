import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  plan: 'free' | 'monthly' | 'annual';
  planUpdatedAt: string | null;
  createdAt: string;
}

interface StoredJournalEntry {
  id: string;
  userId: string;
  dateIso: string;
  durationMinutes: number;
  practiceTitle: string;
  mood: 'serene' | 'grounded' | 'tired' | 'anxious' | 'grateful';
  note: string;
}

interface StoredDailyTasks {
  userId: string;
  dateKey: string;
  completedIds: string[];
}

interface StoredDailyCheckIn {
  id: string;
  userId: string;
  dateKey: string;
  updatedAt: string;
  sleepHours: number;
  bodyHeaviness: 'none' | 'mild' | 'yes';
  resentment: 'none' | 'mild' | 'yes';
  anger: 'none' | 'mild' | 'yes';
  fear: 'none' | 'mild' | 'yes';
  financialWorry?: 'none' | 'mild' | 'yes';
  innerPeace: number;
  breathingState: 'tight' | 'steady' | 'deep';
}

interface StoredGratitudeEntry {
  id: string;
  userId: string;
  dateKey: string;
  period: 'morning' | 'evening';
  text: string;
  updatedAt: string;
}

interface StoredGoodNewsItem {
  url?: string;
  title: string;
  summary: string;
  category: string;
}

interface StoredGoodNewsSource {
  url: string;
  title?: string;
}

interface StoredGoodNewsDigest {
  dateKey: string;
  lang: string;
  fetchedAt: string;
  items: StoredGoodNewsItem[];
  sources: StoredGoodNewsSource[];
}

interface StoreShape {
  users: StoredUser[];
  journals: StoredJournalEntry[];
  dailyTasks: StoredDailyTasks[];
  checkIns: StoredDailyCheckIn[];
  gratitude: StoredGratitudeEntry[];
  goodNews: StoredGoodNewsDigest[];
}

interface TokenPayload {
  sub: string;
  exp: number;
}

interface AuthedRequest extends Request {
  userId?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'meditation_store.json');
const VALID_MOODS = new Set(['serene', 'grounded', 'tired', 'anxious', 'grateful']);
const VALID_TASK_IDS = new Set(['task-breath', 'task-audio', 'task-nature', 'task-journal']);
const VALID_THREE_LEVELS = new Set(['none', 'mild', 'yes']);
const VALID_BREATH_STATES = new Set(['tight', 'steady', 'deep']);

function loadStore(): StoreShape {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { users: [], journals: [], dailyTasks: [], checkIns: [], gratitude: [], goodNews: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      journals: Array.isArray(parsed.journals) ? parsed.journals : [],
      dailyTasks: Array.isArray(parsed.dailyTasks) ? parsed.dailyTasks : [],
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      gratitude: Array.isArray(parsed.gratitude) ? parsed.gratitude : [],
      goodNews: Array.isArray(parsed.goodNews) ? parsed.goodNews : [],
    };
  } catch {
    return { users: [], journals: [], dailyTasks: [], checkIns: [], gratitude: [], goodNews: [] };
  }
}

function saveStore(store: StoreShape): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Graceful fallback if filesystem is read-only
  }
}

const store: StoreShape = loadStore();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signToken(userId: string): string {
  const payload: TokenPayload = {
    sub: userId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!payload.sub || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function publicUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    planUpdatedAt: user.planUpdatedAt,
    createdAt: user.createdAt,
  };
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Авторизация талап кылынат' });
    return;
  }
  const payload = verifyToken(match[1]);
  if (!payload) {
    res.status(401).json({ error: 'Сессия жараксыз же мөөнөтү бүттү' });
    return;
  }
  const exists = store.users.some((u) => u.id === payload.sub);
  if (!exists) {
    res.status(401).json({ error: 'Колдонуучу табылган жок' });
    return;
  }
  req.userId = payload.sub;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Auth: Register
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 60) {
      res.status(400).json({ error: 'Аты-жөнүңүз 2ден 60 белгиге чейин болушу керек' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) || emailRaw.length > 120) {
      res.status(400).json({ error: 'Туура электрондук почта дарегин жазыңыз' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Сырсөз кеминде 6 белгиден турушу керек' });
      return;
    }

    if (store.users.some((u) => u.email === emailRaw)) {
      res.status(409).json({ error: 'Бул электрондук почта мурда катталган' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email: emailRaw,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      plan: 'free',
      planUpdatedAt: null,
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signToken(newUser.id);
    res.status(201).json({
      token,
      user: publicUser(newUser),
    });
  });

  // Auth: Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const user = store.users.find((u) => u.email === emailRaw);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Почта же сырсөз туура эмес' });
      return;
    }

    const token = signToken(user.id);
    res.json({
      token,
      user: publicUser(user),
    });
  });

  // Auth: Current profile
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Колдонуучу табылган жок' });
      return;
    }
    res.json({ user: publicUser(user) });
  });

  // Subscription: Upgrade or switch plan
  app.post('/api/subscription/upgrade', requireAuth, (req: AuthedRequest, res: Response) => {
    const plan = req.body?.plan;
    if (plan !== 'monthly' && plan !== 'annual' && plan !== 'free') {
      res.status(400).json({ error: 'Туура тарифти тандаңыз' });
      return;
    }
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Колдонуучу табылган жок' });
      return;
    }
    user.plan = plan;
    user.planUpdatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ user: publicUser(user) });
  });

  // Daily Tasks: Get today's completed task IDs
  app.get('/api/tasks', requireAuth, (req: AuthedRequest, res: Response) => {
    const dateKey = todayKey();
    const rec = store.dailyTasks.find(
      (t) => t.userId === req.userId && t.dateKey === dateKey
    );
    res.json({ dateKey, completedIds: rec?.completedIds ?? [] });
  });

  // Daily Tasks: Toggle a task
  app.post('/api/tasks/toggle', requireAuth, (req: AuthedRequest, res: Response) => {
    const taskId = typeof req.body?.taskId === 'string' ? req.body.taskId : '';
    const forceComplete = typeof req.body?.forceComplete === 'boolean' ? req.body.forceComplete : undefined;

    if (!VALID_TASK_IDS.has(taskId)) {
      res.status(400).json({ error: 'Тапшырма табылган жок' });
      return;
    }

    const dateKey = todayKey();
    let rec = store.dailyTasks.find(
      (t) => t.userId === req.userId && t.dateKey === dateKey
    );
    if (!rec) {
      rec = { userId: req.userId!, dateKey, completedIds: [] };
      store.dailyTasks.push(rec);
    }

    const exists = rec.completedIds.includes(taskId);
    if (forceComplete === true) {
      if (!exists) rec.completedIds.push(taskId);
    } else if (exists) {
      rec.completedIds = rec.completedIds.filter((id) => id !== taskId);
    } else {
      rec.completedIds.push(taskId);
    }

    saveStore(store);
    res.json({ dateKey, completedIds: rec.completedIds });
  });

  // Journal: List user entries
  app.get('/api/journal', requireAuth, (req: AuthedRequest, res: Response) => {
    const items = store.journals
      .filter((j) => j.userId === req.userId)
      .sort((a, b) => (a.dateIso < b.dateIso ? 1 : -1))
      .slice(0, 60);
    res.json({ entries: items });
  });

  // Journal: Create entry
  app.post('/api/journal', requireAuth, (req: AuthedRequest, res: Response) => {
    const durationRaw = Number(req.body?.durationMinutes);
    const durationMinutes = Number.isFinite(durationRaw)
      ? Math.max(1, Math.min(180, Math.round(durationRaw)))
      : 5;
    const practiceTitle =
      typeof req.body?.practiceTitle === 'string'
        ? req.body.practiceTitle.trim().slice(0, 120)
        : 'Медитация';
    const mood =
      typeof req.body?.mood === 'string' && VALID_MOODS.has(req.body.mood)
        ? (req.body.mood as StoredJournalEntry['mood'])
        : 'serene';
    const note =
      typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 800) : '';

    const entry: StoredJournalEntry = {
      id: crypto.randomUUID(),
      userId: req.userId!,
      dateIso: new Date().toISOString(),
      durationMinutes,
      practiceTitle: practiceTitle || 'Медитация',
      mood,
      note,
    };

    store.journals.unshift(entry);
    saveStore(store);
    res.status(201).json({ entry });
  });

  // Journal: Delete owned entry
  app.delete('/api/journal/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const targetId = req.params.id;
    const idx = store.journals.findIndex(
      (j) => j.id === targetId && j.userId === req.userId
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Жазуу табылган жок' });
      return;
    }
    store.journals.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Daily Self-Check-In: List user's check-ins
  app.get('/api/checkin', requireAuth, (req: AuthedRequest, res: Response) => {
    const items = store.checkIns
      .filter((c) => c.userId === req.userId)
      .sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1))
      .slice(0, 30);
    res.json({ checkIns: items });
  });

  // Daily Self-Check-In: Save or update today's 7-question check-in
  app.post('/api/checkin', requireAuth, (req: AuthedRequest, res: Response) => {
    const sleepRaw = Number(req.body?.sleepHours);
    const sleepHours = Number.isFinite(sleepRaw)
      ? Math.max(0, Math.min(24, Math.round(sleepRaw * 2) / 2))
      : 7;

    const bodyHeaviness = VALID_THREE_LEVELS.has(req.body?.bodyHeaviness)
      ? (req.body.bodyHeaviness as StoredDailyCheckIn['bodyHeaviness'])
      : 'none';
    const resentment = VALID_THREE_LEVELS.has(req.body?.resentment)
      ? (req.body.resentment as StoredDailyCheckIn['resentment'])
      : 'none';
    const anger = VALID_THREE_LEVELS.has(req.body?.anger)
      ? (req.body.anger as StoredDailyCheckIn['anger'])
      : 'none';
    const fear = VALID_THREE_LEVELS.has(req.body?.fear)
      ? (req.body.fear as StoredDailyCheckIn['fear'])
      : 'none';
    const financialWorry = VALID_THREE_LEVELS.has(req.body?.financialWorry)
      ? (req.body.financialWorry as NonNullable<StoredDailyCheckIn['financialWorry']>)
      : 'none';

    const peaceRaw = Number(req.body?.innerPeace);
    const innerPeace = Number.isFinite(peaceRaw)
      ? Math.max(1, Math.min(5, Math.round(peaceRaw)))
      : 3;

    const breathingState = VALID_BREATH_STATES.has(req.body?.breathingState)
      ? (req.body.breathingState as StoredDailyCheckIn['breathingState'])
      : 'steady';

    const dateKey = todayKey();
    const existingIdx = store.checkIns.findIndex(
      (c) => c.userId === req.userId && c.dateKey === dateKey
    );

    const record: StoredDailyCheckIn = {
      id: existingIdx >= 0 ? store.checkIns[existingIdx].id : crypto.randomUUID(),
      userId: req.userId!,
      dateKey,
      updatedAt: new Date().toISOString(),
      sleepHours,
      bodyHeaviness,
      resentment,
      anger,
      fear,
      financialWorry,
      innerPeace,
      breathingState,
    };

    if (existingIdx >= 0) {
      store.checkIns[existingIdx] = record;
    } else {
      store.checkIns.unshift(record);
    }

    saveStore(store);
    res.status(201).json({ checkIn: record });
  });

  // Daily Gratitude (Morning & Bedtime): List entries
  app.get('/api/gratitude', requireAuth, (req: AuthedRequest, res: Response) => {
    const items = store.gratitude
      .filter((g) => g.userId === req.userId)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
      .slice(0, 60);
    res.json({ gratitude: items });
  });

  // Daily Gratitude: Save or update today's morning/evening gratitude
  app.post('/api/gratitude', requireAuth, (req: AuthedRequest, res: Response) => {
    const period = req.body?.period === 'evening' ? 'evening' : req.body?.period === 'morning' ? 'morning' : null;
    if (!period) {
      res.status(400).json({ error: 'Туура убакытты тандаңыз (morning же evening)' });
      return;
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 800) : '';
    if (text.length < 2) {
      res.status(400).json({ error: 'Ыраазычылык сөзүңүздү жазыңыз' });
      return;
    }

    const dateKey = todayKey();
    const existingIdx = store.gratitude.findIndex(
      (g) => g.userId === req.userId && g.dateKey === dateKey && g.period === period
    );

    const entry: StoredGratitudeEntry = {
      id: existingIdx >= 0 ? store.gratitude[existingIdx].id : crypto.randomUUID(),
      userId: req.userId!,
      dateKey,
      period,
      text,
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      store.gratitude[existingIdx] = entry;
    } else {
      store.gratitude.unshift(entry);
    }

    saveStore(store);
    res.status(201).json({ entry });
  });

  // Daily Gratitude: Delete owned entry
  app.delete('/api/gratitude/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const targetId = req.params.id;
    const idx = store.gratitude.findIndex(
      (g) => g.id === targetId && g.userId === req.userId
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Жазуу табылган жок' });
      return;
    }
    store.gratitude.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Dynamic UI & Meditation Content Translation via Gemini API
  app.post('/api/translate', async (req: Request, res: Response) => {
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string'
        ? req.body.targetLanguage.trim().slice(0, 60)
        : '';
    const sourcePack = req.body?.sourcePack;

    if (targetLanguage.length < 2) {
      res.status(400).json({ error: 'Тилдин аталышын жазыңыз (мисалы: Türkçe, Қазақша, Deutsch)' });
      return;
    }
    if (!sourcePack || typeof sourcePack !== 'object') {
      res.status(400).json({ error: 'Invalid translation payload' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY туураланган эмес. Settings > Secrets бөлүмүнөн текшериңиз же кол менен которууну колдонуңуз.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate all string values in this meditation app JSON pack naturally and warmly into "${targetLanguage}". Keep the exact same JSON keys, structure, array lengths, and IDs. Only translate the human-readable text values (and provide a short 2-3 character uppercase shortCode like "TR", "KK", "DE", "JA" for shortCode). Keep numbers and frequencies (432 Hz, 528 Hz, 4-4-4-4) intact.\n\n${JSON.stringify(sourcePack)}`,
        config: {
          systemInstruction:
            'You are a careful localization translator for a calm mindfulness and meditation application. Return strictly valid JSON matching the input structure.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Бош жооп кайтарылды. Кайра аракет кылып көрүңүз.' });
        return;
      }

      const translated = JSON.parse(rawText) as Record<string, unknown>;
      res.json({ translated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation failed';
      res.status(502).json({ error: message });
    }
  });

  // Daily 08:00 positive world news: Good News Network RSS + MyMemory translation (no API keys)
  const GOOD_NEWS_FEED_URL = 'https://www.goodnewsnetwork.org/feed/';
  const GOOD_NEWS_COUNT = 6;
  const FEED_TTL_MS = 30 * 60 * 1000;
  const TRANSLATION_COOLDOWN_MS = 60 * 60 * 1000;
  // Recurring columns that are not news stories
  const NOT_NEWS = /good news in history|horoscope|quote of the day/i;
  const TRANSLATION_CODES: Record<string, string> = { ky: 'ky', ru: 'ru', zh: 'zh-CN' };

  const NEWS_CATEGORIES: { match: RegExp; label: Record<string, string> }[] = [
    {
      match: /animal|wildlife|dogs|cats|birds/i,
      label: { ky: 'Жаныбарлар', ru: 'Животные', en: 'Animals', zh: '动物' },
    },
    {
      match: /environment|nature|earth|conservation|rivers|parks|power|electricity|waste/i,
      label: { ky: 'Жаратылыш', ru: 'Природа', en: 'Nature', zh: '自然' },
    },
    {
      match: /health|cancer|medic/i,
      label: { ky: 'Ден соолук', ru: 'Здоровье', en: 'Health', zh: '健康' },
    },
    {
      match: /science|space|archeology|breakthrough|tech/i,
      label: { ky: 'Илим', ru: 'Наука', en: 'Science', zh: '科学' },
    },
    {
      match: /hero|rescue|kindness|charity|donation|inspiring|compassion/i,
      label: { ky: 'Боорукердик', ru: 'Доброта', en: 'Kindness', zh: '善意' },
    },
  ];
  const DEFAULT_CATEGORY: Record<string, string> = { ky: 'Дүйнө', ru: 'Мир', en: 'World', zh: '世界' };

  interface FeedStory {
    url: string;
    title: string;
    summary: string;
    tags: string[];
  }

  function safeHttpUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function decodeEntities(text: string): string {
    const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    return text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (whole, dec, hex, name) => {
      if (name) return named[String(name).toLowerCase()] ?? whole;
      const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
  }

  function feedText(xml: string, tag: string): string {
    const raw = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? '';
    return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  }

  function toSummary(html: string): string {
    const firstParagraph = html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? html;
    const text = decodeEntities(firstParagraph.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    const truncated = /\[\s*(…|\.\.\.)\s*\]$/.test(text);
    const body = text.replace(/\s*\[\s*(…|\.\.\.)\s*\]$/, '');
    if (!truncated && body.length <= 260) return body;
    // Prefer ending on a whole sentence over the feed's mid-sentence cut
    const sentences = body.slice(0, 260).match(/^[\s\S]*[.!?](?=\s|$)/)?.[0];
    if (sentences && sentences.length >= 60) return sentences.trim();
    return `${body.slice(0, 240).replace(/\s+\S*$/, '')}…`;
  }

  let feedCache: { fetchedAtMs: number; stories: FeedStory[] } | null = null;

  async function loadFeedStories(forceRefresh: boolean): Promise<FeedStory[]> {
    if (!forceRefresh && feedCache && Date.now() - feedCache.fetchedAtMs < FEED_TTL_MS) {
      return feedCache.stories;
    }
    const response = await fetch(GOOD_NEWS_FEED_URL, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
      throw new Error(`Жаңылык булагы ката кайтарды (${response.status}).`);
    }
    const xml = await response.text();
    const stories = (xml.match(/<item>[\s\S]*?<\/item>/g) ?? [])
      .map((item) => ({
        url: decodeEntities(feedText(item, 'link')).trim(),
        title: decodeEntities(feedText(item, 'title')).trim().slice(0, 180),
        summary: toSummary(feedText(item, 'description')),
        tags: [...item.matchAll(/<category>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/category>/g)].map((m) => m[1]),
      }))
      .filter((s) => s.title && s.summary && safeHttpUrl(s.url) && !NOT_NEWS.test(s.title))
      .slice(0, GOOD_NEWS_COUNT);
    feedCache = { fetchedAtMs: Date.now(), stories };
    return stories;
  }

  const translationCache = new Map<string, string>();
  let translationPausedUntil = 0;

  // Returns null when no translation is available; callers fall back to the English original.
  async function translateFromEnglish(text: string, langCode: string): Promise<string | null> {
    const target = TRANSLATION_CODES[langCode];
    if (!target) return null;
    const cacheKey = `${target}|${text}`;
    const cached = translationCache.get(cacheKey);
    if (cached) return cached;
    if (Date.now() < translationPausedUntil) return null;
    try {
      const url = new URL('https://api.mymemory.translated.net/get');
      url.searchParams.set('q', text);
      url.searchParams.set('langpair', `en|${target}`);
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      const data = (await response.json()) as {
        responseStatus?: number | string;
        quotaFinished?: boolean;
        responseData?: { translatedText?: string };
      };
      if (response.status === 429 || Number(data.responseStatus) === 429 || data.quotaFinished) {
        translationPausedUntil = Date.now() + TRANSLATION_COOLDOWN_MS;
        return null;
      }
      const translated = decodeEntities(data.responseData?.translatedText ?? '').trim();
      if (!response.ok || Number(data.responseStatus) !== 200 || !translated) return null;
      if (translationCache.size > 500) translationCache.clear();
      translationCache.set(cacheKey, translated);
      return translated;
    } catch {
      return null;
    }
  }

  function serverEditionKey(now = new Date()): string {
    const d = new Date(now);
    if (d.getHours() < 8) {
      d.setDate(d.getDate() - 1);
    }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  async function fetchGoodNewsDigest(
    dateKey: string,
    langCode: string,
    forceRefresh = false
  ): Promise<StoredGoodNewsDigest> {
    const stories = await loadFeedStories(forceRefresh);
    if (stories.length === 0) {
      throw Object.assign(
        new Error('Жаңылыктарды алуу мүмкүн болгон жок. Кайра аракет кылып көрүңүз.'),
        { statusCode: 502 }
      );
    }

    let fullyTranslated = true;
    const items = await Promise.all(
      stories.map(async (story): Promise<StoredGoodNewsItem> => {
        const [title, summary] = await Promise.all([
          translateFromEnglish(story.title, langCode),
          translateFromEnglish(story.summary, langCode),
        ]);
        if (TRANSLATION_CODES[langCode] && (!title || !summary)) fullyTranslated = false;
        const labels =
          NEWS_CATEGORIES.find((c) => story.tags.some((tag) => c.match.test(tag)))?.label ?? DEFAULT_CATEGORY;
        // Never mix languages inside one card
        const translated = title && summary ? { title, summary } : { title: story.title, summary: story.summary };
        return { url: story.url, ...translated, category: labels[langCode] ?? labels.en };
      })
    );

    const digest: StoredGoodNewsDigest = {
      dateKey,
      lang: langCode,
      fetchedAt: new Date().toISOString(),
      items,
      sources: [{ url: 'https://www.goodnewsnetwork.org/', title: 'Good News Network' }],
    };

    // Leave partial translations uncached so a later request can complete them
    if (!fullyTranslated) return digest;

    const existingIdx = store.goodNews.findIndex(
      (d) => d.dateKey === dateKey && d.lang === langCode
    );
    if (existingIdx >= 0) {
      store.goodNews[existingIdx] = digest;
    } else {
      store.goodNews.unshift(digest);
      // Keep the most recent 24 cached digests
      if (store.goodNews.length > 24) {
        store.goodNews = store.goodNews.slice(0, 24);
      }
    }
    saveStore(store);
    return digest;
  }

  let lastScheduledEdition = '';
  const runMorningNewsSchedule = () => {
    const now = new Date();
    if (now.getHours() === 8 && now.getMinutes() === 0) {
      const edition = serverEditionKey(now);
      if (lastScheduledEdition !== edition) {
        lastScheduledEdition = edition;
        const alreadyCached = store.goodNews.some(
          (d) => d.dateKey === edition && d.lang === 'ky'
        );
        if (!alreadyCached) {
          void fetchGoodNewsDigest(edition, 'ky').catch(() => {
            // Leave uncached so next request can retry
          });
        }
      }
    }
  };
  const morningTimer = setInterval(runMorningNewsSchedule, 60_000);
  morningTimer.unref();

  app.get('/api/good-news', async (req: Request, res: Response) => {
    const langRaw = typeof req.query.lang === 'string' ? req.query.lang.trim() : 'ky';
    const langCode = /^[a-z0-9_-]{2,40}$/i.test(langRaw) ? langRaw : 'ky';
    const editionRaw = typeof req.query.edition === 'string' ? req.query.edition.trim() : '';
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(editionRaw) ? editionRaw : serverEditionKey();
    const forceRefresh = req.query.refresh === '1';

    if (!forceRefresh) {
      const cached = store.goodNews.find((d) => d.dateKey === dateKey && d.lang === langCode);
      if (cached) {
        res.json({ digest: cached });
        return;
      }
    }

    try {
      const digest = await fetchGoodNewsDigest(dateKey, langCode);
      res.json({ digest });
    } catch (err) {
      const status =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 502;
      const message = err instanceof Error ? err.message : 'Жаңылыктарды жүктөөдө ката кетти';
      res.status(status).json({ error: message });
    }
  });

  // Weather via Open-Meteo (no API key). City list derived from GeoNames (CC BY 4.0).
  type CityRow = [id: number, name: string, lat: number, lng: number];
  const COUNTRY_CITIES = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'src/data/countryCities.json'), 'utf8')
  ) as Record<string, CityRow[]>;

  const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
  const weatherCache = new Map<string, { fetchedAtMs: number; payload: unknown }>();

  async function cachedWeather(key: string, forceRefresh: boolean, load: () => Promise<unknown>): Promise<unknown> {
    const cached = weatherCache.get(key);
    if (!forceRefresh && cached && Date.now() - cached.fetchedAtMs < WEATHER_CACHE_TTL_MS) {
      return cached.payload;
    }
    const payload = await load();
    weatherCache.delete(key);
    weatherCache.set(key, { fetchedAtMs: Date.now(), payload });
    if (weatherCache.size > 200) {
      const oldestKey = weatherCache.keys().next().value;
      if (oldestKey) weatherCache.delete(oldestKey);
    }
    return payload;
  }

  async function openMeteo<T>(params: Record<string, string>): Promise<T> {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
      throw new Error(`Аба ырайы кызматы ката кайтарды (${response.status}).`);
    }
    return (await response.json()) as T;
  }

  // Kyrgyz spellings missing from the geocoder
  const cityNameCache = new Map<string, string>([
    ['ky|1528249', 'Жалал-Абад'],
    ['ky|1527513', 'Өзгөн'],
  ]);

  async function localizedCityName(id: number, fallback: string, lang: string): Promise<string> {
    if (lang === 'en') return fallback;
    const cacheKey = `${lang}|${id}`;
    const cached = cityNameCache.get(cacheKey);
    if (cached) return cached;
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${id}&language=${lang}`, {
        signal: AbortSignal.timeout(8_000),
      });
      if (!response.ok) return fallback;
      let name = ((await response.json()) as { name?: string }).name || fallback;
      // Many places have no Kyrgyz name on record; the Russian one is closer than the Latin one
      if (lang === 'ky' && !/\p{Script=Cyrillic}/u.test(name)) name = await localizedCityName(id, name, 'ru');
      cityNameCache.set(cacheKey, name);
      return name;
    } catch {
      return fallback;
    }
  }

  app.get('/api/country-weather', async (req: Request, res: Response) => {
    const country = typeof req.query.country === 'string' ? req.query.country.toUpperCase() : '';
    const langRaw = typeof req.query.lang === 'string' ? req.query.lang : '';
    const lang = ['ky', 'ru', 'zh'].includes(langRaw) ? langRaw : 'en';
    if (!Object.hasOwn(COUNTRY_CITIES, country)) {
      res.status(404).json({ error: 'Бул өлкө боюнча маалымат жок.' });
      return;
    }

    try {
      const rows = COUNTRY_CITIES[country];
      const payload = await cachedWeather(`${country}|${lang}`, false, async () => {
        type Point = { current: { temperature_2m: number; weather_code: number; is_day: number } };
        const [result, names] = await Promise.all([
          openMeteo<Point | Point[]>({
            latitude: rows.map((r) => r[2]).join(','),
            longitude: rows.map((r) => r[3]).join(','),
            current: 'temperature_2m,weather_code,is_day',
          }),
          Promise.all(rows.map((r) => localizedCityName(r[0], r[1], lang))),
        ]);
        const points = Array.isArray(result) ? result : [result];
        return {
          country,
          countryName: new Intl.DisplayNames([lang], { type: 'region' }).of(country) ?? country,
          cities: rows.map(([id, , lat, lng], i) => ({
            id,
            name: names[i],
            lat,
            lng,
            temperature: points[i].current.temperature_2m,
            code: points[i].current.weather_code,
            isDay: points[i].current.is_day === 1,
          })),
        };
      });
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Аба ырайын жүктөөдө ката кетти.';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/weather', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat || NaN);
    const lng = Number(req.query.lng || NaN);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Туура координаттарды бериңиз.' });
      return;
    }

    try {
      const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
      const payload = await cachedWeather(key, req.query.refresh === '1', async () => {
        const data = await openMeteo<{
          current: Record<string, number>;
          daily: {
            time: string[];
            weather_code: number[];
            temperature_2m_max: number[];
            temperature_2m_min: number[];
            precipitation_probability_max: (number | null)[];
          };
        }>({
          latitude: lat.toFixed(2),
          longitude: lng.toFixed(2),
          current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
          forecast_days: '5',
          timezone: 'auto',
        });
        return {
          fetchedAt: new Date().toISOString(),
          current: {
            code: data.current.weather_code,
            isDay: data.current.is_day === 1,
            temperature: data.current.temperature_2m,
            feelsLike: data.current.apparent_temperature,
            humidity: data.current.relative_humidity_2m,
            windSpeed: data.current.wind_speed_10m,
          },
          days: data.daily.time.map((date, i) => ({
            date,
            code: data.daily.weather_code[i],
            max: data.daily.temperature_2m_max[i],
            min: data.daily.temperature_2m_min[i],
            rainChance: data.daily.precipitation_probability_max[i],
          })),
        };
      });
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Аба ырайын жүктөөдө ката кетти.';
      res.status(502).json({ error: message });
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
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
