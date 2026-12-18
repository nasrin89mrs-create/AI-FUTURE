import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Home,
  Info,
  Layers,
  LayoutGrid,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import { AiCategory, WORLD_AI_DIRECTORY, WorldAiEntry } from '../data/ais';
import { AiBrandLogo } from './AiBrandLogos';
import { DirectoryTab, LiveHubModel } from './AiDirectoryDrawer';

export type NavSection = 'hero' | 'story' | 'manifesto' | 'lineup';

interface TopNavbarProps {
  activeSection: NavSection;
  directoryOpen: boolean;
  onNavigateSection: (target: 'home' | 'all' | 'features' | 'about') => void;
  onSelectCategory: (cat: 'All' | AiCategory) => void;
  onFocusEdition: (slotIndex: number) => void;
  onOpenDirectory: (initialQuery?: string, initialTab?: DirectoryTab) => void;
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

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeSection,
  directoryOpen,
  onNavigateSection,
  onSelectCategory,
  onFocusEdition,
  onOpenDirectory,
}) => {
  const [catOpen, setCatOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [liveMatches, setLiveMatches] = useState<LiveHubModel[]>([]);
  const catRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (catRef.current && !catRef.current.contains(target)) {
        setCatOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || !searchFocused) {
      setLiveMatches([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const resp = await fetch(
          `/api/models?search=${encodeURIComponent(q)}&limit=4`,
          { signal: controller.signal },
        );
        if (!resp.ok) return;
        const data = (await resp.json()) as { models?: LiveHubModel[] };
        setLiveMatches(Array.isArray(data.models) ? data.models : []);
      } catch {
        // ignore abort or offline fallback
      }
    }, 240);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchFocused]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return WORLD_AI_DIRECTORY.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.maker.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    ).slice(0, 5);
  }, [searchQuery]);

  const homeActive = !directoryOpen && activeSection === 'hero';
  const allAiActive = directoryOpen || activeSection === 'lineup';
  const featuresActive = !directoryOpen && activeSection === 'story';
  const aboutActive = !directoryOpen && activeSection === 'manifesto';

  return (
    <header className="top-nav">
      <nav className="nav-links" aria-label="Primary Navigation">
        <button
          type="button"
          className={`nav-item ${homeActive ? 'active' : ''}`}
          onClick={() => {
            setCatOpen(false);
            onNavigateSection('home');
          }}
        >
          <Home size={16} strokeWidth={2.1} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`nav-item ${allAiActive ? 'active' : ''}`}
          onClick={() => {
            setCatOpen(false);
            onNavigateSection('all');
          }}
        >
          <LayoutGrid size={16} strokeWidth={2.1} />
          <span>All AI</span>
        </button>

        <div ref={catRef} className="relative">
          <button
            type="button"
            className={`nav-item ${catOpen ? 'active' : ''}`}
            aria-expanded={catOpen}
            aria-haspopup="menu"
            onClick={() => setCatOpen((prev) => !prev)}
          >
            <Layers size={16} strokeWidth={2.1} />
            <span>Categories</span>
            <ChevronDown
              size={14}
              strokeWidth={2.2}
              className={`transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {catOpen && (
            <div
              role="menu"
              aria-label="AI Categories"
              className="absolute left-0 top-[calc(100%+10px)] w-60 rounded-2xl border border-[#00B8FF]/35 bg-[#060E24] p-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.75)] z-40"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setCatOpen(false);
                    onSelectCategory(cat);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-slate-200 hover:bg-[#00B8FF]/20 hover:text-white transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span>{cat === 'All' ? 'All Platforms (60+)' : cat}</span>
                  <ArrowUpRight size={13} className="text-[#38BDF8] opacity-75" />
                </button>
              ))}
              <div className="my-1 border-t border-white/10" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setCatOpen(false);
                  onOpenDirectory('', 'models');
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-[#38BDF8] hover:bg-[#00B8FF]/20 transition-colors cursor-pointer flex items-center justify-between"
              >
                <span>Global Models (Live Hub)</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className={`nav-item nav-item-label-hide ${featuresActive ? 'active' : ''}`}
          onClick={() => {
            setCatOpen(false);
            onNavigateSection('features');
          }}
        >
          <Star size={16} strokeWidth={2.1} />
          <span>Features</span>
        </button>

        <button
          type="button"
          className={`nav-item nav-item-label-hide ${aboutActive ? 'active' : ''}`}
          onClick={() => {
            setCatOpen(false);
            onNavigateSection('about');
          }}
        >
          <Info size={16} strokeWidth={2.1} />
          <span>About</span>
        </button>
      </nav>

      <div className="nav-right">
        <div ref={searchRef} className="relative">
          <form
            className="nav-search-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              if (searchResults.length > 0) {
                const first = searchResults[0];
                if (first.bottleIndex !== undefined) {
                  onFocusEdition(first.bottleIndex);
                  setSearchFocused(false);
                } else {
                  onOpenDirectory(searchQuery, 'platforms');
                  setSearchFocused(false);
                }
              } else {
                onOpenDirectory(searchQuery, 'models');
                setSearchFocused(false);
              }
            }}
          >
            <Search size={16} className="text-slate-300 shrink-0" aria-hidden="true" />
            <label htmlFor="top-nav-ai-search" className="sr-only">
              Search any AI or model
            </label>
            <input
              id="top-nav-ai-search"
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search AI or models..."
              className="nav-search-input"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear AI search"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X size={14} />
              </button>
            )}
          </form>

          {searchFocused && searchQuery.trim().length > 0 && (
            <div
              role="listbox"
              aria-label="AI search results"
              className="absolute right-0 top-[calc(100%+10px)] w-88 max-w-[90vw] rounded-2xl border border-[#00B8FF]/35 bg-[#060E24] p-2 shadow-[0_22px_48px_rgba(0,0,0,0.82)] z-40"
            >
              {searchResults.length === 0 && liveMatches.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-400">
                  Searching global AIs for “{searchQuery}”...
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {searchResults.map((ai: WorldAiEntry) => (
                    <div
                      key={ai.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (ai.bottleIndex !== undefined) {
                            onFocusEdition(ai.bottleIndex);
                          } else {
                            onOpenDirectory(ai.name, 'platforms');
                          }
                          setSearchFocused(false);
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#0D1528] border border-white/10 flex items-center justify-center shrink-0">
                          <AiBrandLogo id={ai.id} size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-white truncate">
                            {ai.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {ai.category} · {ai.maker}
                          </div>
                        </div>
                      </button>

                      <a
                        href={ai.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Use ${ai.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#00B8FF] text-[#030712] text-[11px] font-extrabold uppercase tracking-wide hover:bg-[#38BDF8] shrink-0"
                      >
                        Use
                        <ArrowUpRight size={12} />
                      </a>
                    </div>
                  ))}

                  {liveMatches.length > 0 && (
                    <>
                      <div className="px-2.5 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                        Live Open-Source Models
                      </div>
                      {liveMatches.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/[0.06] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-7 h-7 rounded-lg bg-[#0D1528] border border-white/10 flex items-center justify-center shrink-0">
                              <AiBrandLogo id={m.iconKey} size={17} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold text-white truncate">
                                {m.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {m.author} · {m.pipelineTag}
                              </div>
                            </div>
                          </div>
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-[#00B8FF]/60 text-[#38BDF8] text-[10px] font-bold uppercase hover:bg-[#00B8FF] hover:text-[#030712] shrink-0"
                          >
                            Model
                            <ArrowUpRight size={11} />
                          </a>
                        </div>
                      ))}
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onOpenDirectory(searchQuery, 'models');
                      setSearchFocused(false);
                    }}
                    className="mt-1 w-full py-2 rounded-xl text-center text-xs font-semibold text-[#38BDF8] hover:bg-[#00B8FF]/15 cursor-pointer"
                  >
                    Search Millions of Live AI Models →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="nav-profile-btn"
          aria-label="Open World AI Directory"
          onClick={() => onOpenDirectory('', 'platforms')}
        >
          <User size={18} strokeWidth={2} />
        </button>
      </div>
    </header>
  );
};
