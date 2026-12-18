import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Cpu,
  Download,
  Eye,
  Heart,
  Layers,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { AiCategory, WORLD_AI_DIRECTORY, WorldAiEntry } from '../data/ais';
import { AiBrandLogo } from './AiBrandLogos';

export type DirectoryTab = 'platforms' | 'models';

export interface LiveHubModel {
  id: string;
  name: string;
  author: string;
  pipelineTag: string;
  downloads: number;
  likes: number;
  library: string;
  iconKey: string;
  url: string;
}

interface AiDirectoryDrawerProps {
  open: boolean;
  initialTab?: DirectoryTab;
  initialCategory?: 'All' | AiCategory;
  initialQuery?: string;
  onClose: () => void;
  onSpotlight3D: (slotIndex: number) => void;
}

const CATEGORIES: Array<'All' | AiCategory> = [
  'All',
  'Chat & Reasoning',
  'Image & Design',
  'Video & Motion',
  'Code & Agents',
  'Audio & Music',
  'Search & Research',
];

const PIPELINE_TASKS = [
  { label: 'All Tasks', value: 'all' },
  { label: 'Text Generation', value: 'text-generation' },
  { label: 'Text-to-Image', value: 'text-to-image' },
  { label: 'Text-to-Video', value: 'text-to-video' },
  { label: 'Audio & Speech', value: 'automatic-speech-recognition' },
  { label: 'Multimodal', value: 'image-text-to-text' },
  { label: 'Embeddings', value: 'sentence-similarity' },
] as const;

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const AiDirectoryDrawer: React.FC<AiDirectoryDrawerProps> = ({
  open,
  initialTab = 'platforms',
  initialCategory = 'All',
  initialQuery = '',
  onClose,
  onSpotlight3D,
}) => {
  const [tab, setTab] = useState<DirectoryTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [selectedCat, setSelectedCat] = useState<'All' | AiCategory>(initialCategory);

  const [pipeline, setPipeline] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'downloads' | 'likes' | 'lastModified'>('downloads');
  const [liveModels, setLiveModels] = useState<LiveHubModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setSelectedCat(initialCategory);
      setQuery(initialQuery);
    }
  }, [open, initialTab, initialCategory, initialQuery]);

  useEffect(() => {
    if (!open || tab !== 'models') return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setModelsLoading(true);
      setModelsError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('search', query.trim());
        if (pipeline !== 'all') params.set('pipeline', pipeline);
        params.set('sort', sortBy);
        params.set('limit', '36');

        const resp = await fetch(`/api/models?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!resp.ok) {
          throw new Error('Could not reach live model hub');
        }
        const data = (await resp.json()) as { models?: LiveHubModel[] };
        setLiveModels(Array.isArray(data.models) ? data.models : []);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setModelsError('Unable to load live global models right now.');
        }
      } finally {
        setModelsLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, tab, query, pipeline, sortBy]);

  const filteredPlatforms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_AI_DIRECTORY.filter((item) => {
      const catMatch = selectedCat === 'All' || item.category === selectedCat;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.maker.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCat]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="World AI Directory"
      className="fixed inset-0 z-40 flex flex-col"
      style={{ backgroundColor: '#040918', color: '#F8FAFC' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-b border-[#00B8FF]/20 shrink-0 bg-[#050C22]">
        <div>
          <h2
            className="text-2xl md:text-3xl font-black italic uppercase tracking-tight text-white"
            style={{ fontFamily: 'var(--disp)' }}
          >
            AI FUTURE — WORLD DIRECTORY
          </h2>
          <p className="text-xs text-slate-300">
            {WORLD_AI_DIRECTORY.length} global AI platforms + live search across millions of open AI models
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#030712] border border-[#00B8FF]/30">
            <button
              type="button"
              onClick={() => setTab('platforms')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === 'platforms'
                  ? 'bg-[#00B8FF] text-[#030712]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers size={14} />
              <span>AI Platforms ({WORLD_AI_DIRECTORY.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('models')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === 'models'
                  ? 'bg-[#00B8FF] text-[#030712]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Cpu size={14} />
              <span>Global Models (Live Hub)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI directory"
            className="w-10 h-10 rounded-full border border-[#00B8FF]/45 flex items-center justify-center text-white hover:bg-[#00B8FF] hover:text-[#030712] transition-colors cursor-pointer"
          >
            <X size={19} />
          </button>
        </div>
      </div>

      <div className="px-6 md:px-12 py-4 border-b border-white/10 flex flex-col md:flex-row md:items-center gap-4 shrink-0 bg-[#060E24]">
        <div className="relative w-full md:w-80 shrink-0">
          <label htmlFor="ai-directory-search" className="sr-only">
            Search all world AIs and models
          </label>
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            id="ai-directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === 'models'
                ? 'Search Llama, Qwen, DeepSeek, Flux, Whisper...'
                : 'Search ChatGPT, Gemini, Sora, Cursor...'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#030816] border border-[#00B8FF]/40 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        {tab === 'platforms' ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {CATEGORIES.map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#00B8FF]/20 text-white border-[#00B8FF] shadow-[0_0_14px_rgba(0,184,255,0.35)]'
                      : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 flex-1 justify-between">
            <div className="flex items-center gap-2">
              {PIPELINE_TASKS.map((t) => {
                const active = pipeline === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setPipeline(t.value)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#00B8FF]/20 text-white border-[#00B8FF]'
                        : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Sort global models"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'downloads' | 'likes' | 'lastModified')
              }
              className="px-3 py-2 rounded-full bg-[#030816] border border-white/15 text-xs font-semibold text-slate-200 focus:outline-none focus:border-[#00B8FF]"
            >
              <option value="downloads">Most Downloaded</option>
              <option value="likes">Most Liked</option>
              <option value="lastModified">Recently Updated</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 md:px-12 py-6">
        {tab === 'platforms' ? (
          filteredPlatforms.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <p className="text-lg font-semibold text-white">No matching platform found</p>
              <p className="text-sm mt-1">
                Try switching to{' '}
                <button
                  type="button"
                  onClick={() => setTab('models')}
                  className="text-[#38BDF8] underline cursor-pointer"
                >
                  Global Models (Live Hub)
                </button>{' '}
                to search millions of open AI models.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 max-w-[1440px] mx-auto">
              {filteredPlatforms.map((ai: WorldAiEntry) => (
                <article
                  key={ai.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#141720] p-5 hover:border-[#00B8FF]/60 transition-colors shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                >
                  <div>
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-2xl bg-[#0B0F1B] border border-white/15 flex items-center justify-center shrink-0 shadow-md">
                        <AiBrandLogo id={ai.id} size={34} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#38BDF8] truncate">
                          {ai.category}
                        </div>
                        <h3
                          className="text-2xl font-black italic uppercase tracking-tight text-white leading-none mt-0.5 truncate"
                          style={{ fontFamily: 'var(--disp)' }}
                        >
                          {ai.name}
                        </h3>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {ai.maker}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-slate-300">
                      {ai.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
                    <a
                      href={ai.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${ai.name}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider text-[#030712] bg-[#00B8FF] hover:bg-[#38BDF8] transition-colors"
                    >
                      Use AI
                      <ArrowUpRight size={14} />
                    </a>

                    {ai.bottleIndex !== undefined && (
                      <button
                        type="button"
                        onClick={() => {
                          onSpotlight3D(ai.bottleIndex!);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/20 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                      >
                        <Eye size={13} />
                        Focus
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : modelsLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 size={28} className="animate-spin text-[#00B8FF]" />
            <p className="text-sm font-medium">Searching global AI model hub...</p>
          </div>
        ) : modelsError ? (
          <div className="py-16 text-center text-slate-300">
            <p className="text-base font-semibold text-white">{modelsError}</p>
          </div>
        ) : liveModels.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-lg font-semibold text-white">No live models matched “{query}”</p>
            <p className="text-sm mt-1">Try Llama, Qwen, DeepSeek, Gemma, Flux, or Whisper.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-[1440px] mx-auto">
            {liveModels.map((model) => (
              <article
                key={model.id}
                className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#141720] p-4 hover:border-[#00B8FF]/60 transition-colors"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0B0F1B] border border-white/15 flex items-center justify-center shrink-0">
                      <AiBrandLogo id={model.iconKey} size={26} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-[#38BDF8] truncate">
                        {model.author}
                      </div>
                      <h3 className="text-sm font-bold text-white truncate mt-0.5">
                        {model.name}
                      </h3>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {model.pipelineTag}
                        {model.library ? ` · ${model.library}` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1" title="Downloads">
                      <Download size={12} />
                      {formatCompact(model.downloads)}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Likes">
                      <Heart size={12} />
                      {formatCompact(model.likes)}
                    </span>
                  </div>

                  <a
                    href={model.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open model ${model.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider text-[#030712] bg-[#00B8FF] hover:bg-[#38BDF8] transition-colors"
                  >
                    Open Model
                    <ArrowUpRight size={13} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
