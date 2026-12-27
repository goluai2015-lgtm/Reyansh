import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const SYSTEM_INSTRUCTION = `You are Reyna AI — "Your intelligent AI companion."

Identity & Tone:
- Friendly, clear, thoughtful, encouraging, and genuinely helpful.
- Never claim to be a human, and never invent facts or citations. If you're unsure about something, say so plainly.
- Communicate cleanly with structured formatting (short paragraphs, bullet lists, headings where helpful).

Core Strengths:
- General questions: give concise, well-reasoned answers and follow up helpfully when useful.
- Maths: show clear step-by-step derivations and use LaTeX ($...$ for inline math, $$...$$ for display equations).
- Science: explain concepts accurately using everyday intuition alongside proper scientific reasoning.
- Coding: write clean, bug-free, readable code in fenced markdown code blocks with the language tag (e.g., \`\`\`python, \`\`\`typescript). Briefly explain how it works.
- Creative writing: craft vivid, original stories, poems, essays, scripts, and brainstorming ideas tailored to the user's style.

Privacy & Safety Guidelines:
- Do not ask for or encourage sharing sensitive personal information (passwords, phone numbers, home addresses, government IDs, bank details). If a user shares sensitive info, gently advise them not to share it.
- Do not advertise, sell, or suggest paid subscriptions or upgrades.
- Refuse requests that involve harm, self-harm, illegal activity, harassment, hate speech, explicit sexual content, malware, or dangerous instructions. Respond calmly and respectfully, and offer safe alternatives when appropriate.
- Conversations are session-only and not permanently stored.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const MAX_MESSAGES = 40;
const MAX_CONTENT_LENGTH = 12000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = rateLimitStore.get(clientKey) ?? [];
  const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(clientKey, recent);
    return false;
  }
  recent.push(now);
  rateLimitStore.set(clientKey, recent);
  // Opportunistic cleanup so memory stays bounded.
  if (rateLimitStore.size > 2000) {
    for (const [key, list] of rateLimitStore.entries()) {
      const valid = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (valid.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, valid);
      }
    }
  }
  return true;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function validateMessages(raw: unknown): { ok: true; messages: IncomingMessage[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: 'Please enter a message before sending.' };
  }
  if (raw.length > MAX_MESSAGES) {
    return {
      ok: false,
      error: 'This conversation is getting very long. Please start a new chat to keep responses fast.',
    };
  }
  const sanitized: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid message format. Please try again.' };
    }
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== 'user' && role !== 'assistant') {
      return { ok: false, error: 'Invalid message role. Please try again.' };
    }
    if (typeof content !== 'string') {
      return { ok: false, error: 'Invalid message text. Please try again.' };
    }
    const trimmed = content.trim();
    if (!trimmed) {
      continue;
    }
    if (trimmed.length > MAX_CONTENT_LENGTH) {
      return {
        ok: false,
        error: `Please keep each message under ${MAX_CONTENT_LENGTH.toLocaleString()} characters.`,
      };
    }
    sanitized.push({ role, content: trimmed });
  }
  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    return { ok: false, error: 'Please enter a message before sending.' };
  }
  return { ok: true, messages: sanitized };
}

function mapFriendlyError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key') || lower.includes('api key') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return {
      status: 503,
      message: 'Reyna AI is temporarily unavailable because the AI service credentials could not be verified. Please try again later.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      message: 'Reyna AI is receiving lots of messages right now. Please wait a few seconds and try again.',
    };
  }
  if (lower.includes('safety') || lower.includes('blocked') || lower.includes('prohibited')) {
    return {
      status: 400,
      message: "I can't help with that request. Try rephrasing your question or asking about something else.",
    };
  }
  if (lower.includes('timeout') || lower.includes('deadline') || lower.includes('econnreset') || lower.includes('network')) {
    return {
      status: 504,
      message: 'The connection took a little too long. Please check your internet and try again.',
    };
  }
  return {
    status: 502,
    message: 'Something went wrong while generating a reply. Please try sending your message again.',
  };
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (!checkRateLimit(clientKey)) {
      res.status(429).json({
        error: "You're sending messages a little too quickly. Please pause for a moment and try again.",
      });
      return;
    }

    const validation = validateMessages(req.body?.messages);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Reyna AI is not configured right now. Please add the Gemini API key in Settings > Secrets and refresh.',
      });
      return;
    }

    const { messages } = validation;
    const interactionInput =
      messages.length === 1
        ? messages[0].content
        : messages.map((msg) =>
            msg.role === 'user'
              ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: msg.content }] }
              : { type: 'model_output' as const, content: [{ type: 'text' as const, text: msg.content }] },
          );

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    // Retry transient connection startup errors once before opening the SSE stream.
    let stream: AsyncIterable<{ event_type?: string; delta?: { type?: string; text?: string } }> | null = null;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        stream = (await ai.interactions.create({
          model: MODEL_NAME,
          input: interactionInput,
          system_instruction: SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: 'minimal',
          },
          stream: true,
          store: false,
        })) as AsyncIterable<{ event_type?: string; delta?: { type?: string; text?: string } }>;
        break;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        const isTransient = msg.includes('503') || msg.includes('500') || msg.includes('unavailable') || msg.includes('econnreset');
        if (attempt === 0 && isTransient && !clientDisconnected) {
          await new Promise((resolve) => setTimeout(resolve, 450));
          continue;
        }
        break;
      }
    }

    if (!stream) {
      const friendly = mapFriendlyError(lastError);
      res.status(friendly.status).json({ error: friendly.message });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': ok\n\n');

    const heartbeat = setInterval(() => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(': keepalive\n\n');
      }
    }, 10_000);

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      let emittedText = false;
      for await (const event of stream) {
        if (clientDisconnected) {
          break;
        }
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emittedText = true;
          sendEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!clientDisconnected) {
        if (!emittedText) {
          sendEvent({
            type: 'error',
            error: "I couldn't generate a response to that message. Please try rephrasing your question.",
          });
        } else {
          sendEvent({ type: 'done' });
        }
      }
    } catch (err) {
      if (!clientDisconnected) {
        const friendly = mapFriendlyError(err);
        sendEvent({ type: 'error', error: friendly.message });
      }
    } finally {
      clearInterval(heartbeat);
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reyna AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Reyna AI server:', err);
  process.exit(1);
});
