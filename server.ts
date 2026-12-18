import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

interface HfModelRaw {
  id?: string;
  modelId?: string;
  likes?: number;
  downloads?: number;
  pipeline_tag?: string;
  tags?: string[];
  library_name?: string;
  createdAt?: string;
}

function inferAuthorAndName(modelId: string): { author: string; shortName: string } {
  const parts = modelId.split('/');
  if (parts.length >= 2) {
    return { author: parts[0], shortName: parts.slice(1).join('/') };
  }
  return { author: 'Community', shortName: modelId };
}

function inferIconKey(modelId: string, author: string): string {
  const hay = `${modelId} ${author}`.toLowerCase();
  if (hay.includes('gemini') || hay.includes('gemma') || hay.includes('google')) return 'gemini';
  if (hay.includes('openai') || hay.includes('whisper') || hay.includes('gpt')) return 'chatgpt';
  if (hay.includes('claude') || hay.includes('anthropic')) return 'claude';
  if (hay.includes('deepseek')) return 'deepseek';
  if (hay.includes('qwen') || hay.includes('alibaba')) return 'qwen';
  if (hay.includes('llama') || hay.includes('meta-llama') || hay.includes('facebook')) return 'meta-ai';
  if (hay.includes('mistral') || hay.includes('mixtral')) return 'mistral';
  if (hay.includes('flux') || hay.includes('black-forest')) return 'flux';
  if (hay.includes('stable-diffusion') || hay.includes('stability')) return 'stability';
  if (hay.includes('nvidia') || hay.includes('nemotron')) return 'nvidia';
  if (hay.includes('microsoft') || hay.includes('phi-')) return 'copilot';
  if (hay.includes('cohere') || hay.includes('command-r')) return 'cohere';
  if (hay.includes('grok') || hay.includes('xai')) return 'grok';
  if (hay.includes('runway')) return 'runway';
  if (hay.includes('minimax') || hay.includes('hailuo')) return 'minimax';
  if (hay.includes('kling')) return 'kling';
  if (hay.includes('luma')) return 'luma';
  if (hay.includes('fishaudio')) return 'fishaudio';
  return 'huggingface';
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/models', async (req, res) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
      const pipeline = typeof req.query.pipeline === 'string' ? req.query.pipeline.trim().slice(0, 60) : '';
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'downloads';
      const sort = ['downloads', 'likes', 'lastModified'].includes(sortRaw) ? sortRaw : 'downloads';
      const limitNum = Math.min(Math.max(Number(req.query.limit) || 36, 1), 60);

      const url = new URL('https://huggingface.co/api/models');
      if (search) url.searchParams.set('search', search);
      if (pipeline && pipeline !== 'all') url.searchParams.set('pipeline_tag', pipeline);
      url.searchParams.set('sort', sort);
      url.searchParams.set('direction', '-1');
      url.searchParams.set('limit', String(limitNum));

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Upstream model hub unavailable', models: [] });
        return;
      }

      const rawList = (await upstream.json()) as HfModelRaw[];
      const models = rawList
        .map((item) => {
          const fullId = item.id || item.modelId || '';
          if (!fullId) return null;
          const { author, shortName } = inferAuthorAndName(fullId);
          return {
            id: fullId,
            name: shortName,
            author,
            pipelineTag: item.pipeline_tag || 'ai-model',
            downloads: Number(item.downloads || 0),
            likes: Number(item.likes || 0),
            library: item.library_name || '',
            iconKey: inferIconKey(fullId, author),
            url: `https://huggingface.co/${fullId}`,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      res.json({
        models,
        source: 'huggingface.co',
        query: search,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch live models';
      res.status(502).json({ error: msg, models: [] });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI FUTURE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
