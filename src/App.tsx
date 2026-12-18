import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Globe,
  LayoutGrid,
  Zap,
} from 'lucide-react';
import { AiBrandLogo } from './components/AiBrandLogos';
import { AiDirectoryDrawer, DirectoryTab } from './components/AiDirectoryDrawer';
import { NavSection, TopNavbar } from './components/TopNavbar';
import {
  AI_EDITIONS,
  AiCategory,
  AiEdition,
  BACKDROP_IMAGE,
  STORY_STEPS,
} from './data/ais';
import {
  CardDomPose,
  clamp,
  computeHeroCardPose,
  computeLineupCardPose,
  computeManifestoCardPose,
  computeOverlayOpacity,
  computeStoryCardPose,
  computeTimeline,
  lerp,
  stepSpring,
} from './utils/scrollMath';

function mod16(n: number): number {
  return ((n % 16) + 16) % 16;
}

function wrapDelta16(d: number): number {
  let w = mod16(d);
  if (w > 8) w -= 16;
  return w;
}

function lerpPose(p1: CardDomPose, p2: CardDomPose, t: number): CardDomPose {
  return {
    x: lerp(p1.x, p2.x, t),
    y: lerp(p1.y, p2.y, t),
    z: lerp(p1.z, p2.z, t),
    scale: lerp(p1.scale, p2.scale, t),
    rotY: lerp(p1.rotY, p2.rotY, t),
    rotZ: lerp(p1.rotZ, p2.rotZ, t),
    opacity: lerp(p1.opacity, p2.opacity, t),
    zIndex: Math.round(lerp(p1.zIndex, p2.zIndex, t)),
  };
}

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const heroOverlayRef = useRef<HTMLElement | null>(null);
  const storyOverlayRef = useRef<HTMLElement | null>(null);
  const manifestoOverlayRef = useRef<HTMLDivElement | null>(null);

  const [centerEdition, setCenterEdition] = useState<AiEdition>(AI_EDITIONS[0]);
  const [titleAnimKey, setTitleAnimKey] = useState(0);
  const [titleDir, setTitleDir] = useState<'next' | 'prev'>('next');
  const [storyStep, setStoryStep] = useState(0);
  const [activeBackRow, setActiveBackRow] = useState(-1);
  const [phase, setPhase] = useState<NavSection>('hero');
  const [lineupHover, setLineupHover] = useState<AiEdition | null>(null);

  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [directoryTab, setDirectoryTab] = useState<DirectoryTab>('platforms');
  const [directoryCat, setDirectoryCat] = useState<'All' | AiCategory>('All');
  const [directoryQuery, setDirectoryQuery] = useState('');

  // Mutable animation refs (never trigger 60Hz React re-renders)
  const targetThetaRef = useRef(0);
  const thetaSpringRef = useRef({ value: 0, velocity: 0 });
  const scrollSpringRef = useRef({ value: 0, velocity: 0 });
  const centerIdxRef = useRef(0);
  const phaseRef = useRef<NavSection>('hero');
  const storyStepRef = useRef(0);
  const activeBackRowRef = useRef(-1);

  const scrollToY = (targetY: number) => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const px = (clamp(targetY, 0, 7.05) / 7.05) * maxScroll;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: px, behavior: reduced ? 'auto' : 'smooth' });
  };

  const stepCarousel = (delta: number) => {
    const next = Math.round(targetThetaRef.current) + delta;
    targetThetaRef.current = next;
  };

  const centerOnSlot = (slotIdx: number) => {
    const currentRounded = Math.round(targetThetaRef.current);
    const curMod = mod16(currentRounded);
    const diff = wrapDelta16(slotIdx - curMod);
    targetThetaRef.current = currentRounded + diff;
  };

  useEffect(() => {
    document.body.classList.add('ready');

    let rafId = 0;
    let lastTime = performance.now();
    const introStart = performance.now();

    const applyAccentCss = (ed: AiEdition) => {
      document.documentElement.style.setProperty('--sc', ed.accent);
      document.documentElement.style.setProperty('--sg', `${ed.accent}78`);
    };
    applyAccentCss(AI_EDITIONS[0]);

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const omega = reduced ? 40 : 5.6;

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const rawY = clamp((window.scrollY / maxScroll) * 7.05, 0, 7.05);

      scrollSpringRef.current = stepSpring(scrollSpringRef.current, rawY, omega, dt);
      thetaSpringRef.current = stepSpring(
        thetaSpringRef.current,
        targetThetaRef.current,
        reduced ? 40 : 8.5,
        dt,
      );

      const Y = scrollSpringRef.current.value;
      const theta = thetaSpringRef.current.value;
      const introElapsed = (now - introStart) / 1000;
      const introProgress = reduced ? 1 : clamp(introElapsed / 0.65, 0, 1);

      const { a, s, b, m, c, l } = computeTimeline(Y);
      const { heroOpacity, storyOpacity, manifestoOpacity } = computeOverlayOpacity(
        Y,
        introProgress,
      );

      // Update overlay opacity & pointer-events directly on DOM
      if (heroOverlayRef.current) {
        heroOverlayRef.current.style.opacity = String(heroOpacity);
        heroOverlayRef.current.style.pointerEvents = heroOpacity > 0.05 ? 'auto' : 'none';
      }
      if (storyOverlayRef.current) {
        storyOverlayRef.current.style.opacity = String(storyOpacity);
        storyOverlayRef.current.style.pointerEvents = storyOpacity > 0.05 ? 'auto' : 'none';
      }
      if (manifestoOverlayRef.current) {
        manifestoOverlayRef.current.style.opacity = String(manifestoOpacity);
      }

      // Discrete phase change
      let nextPhase: NavSection = 'hero';
      if (Y >= 5.1) nextPhase = 'lineup';
      else if (Y >= 3.65) nextPhase = 'manifesto';
      else if (Y >= 0.55) nextPhase = 'story';

      if (nextPhase !== phaseRef.current) {
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
        if (nextPhase !== 'lineup') {
          setLineupHover(null);
        }
      }

      // Active centered edition
      const nextCenterIdx = mod16(Math.round(theta));
      if (nextCenterIdx !== centerIdxRef.current) {
        const diff = wrapDelta16(nextCenterIdx - centerIdxRef.current);
        centerIdxRef.current = nextCenterIdx;
        const ed = AI_EDITIONS[nextCenterIdx];
        applyAccentCss(ed);
        setTitleDir(diff >= 0 ? 'next' : 'prev');
        setCenterEdition(ed);
        setTitleAnimKey((k) => k + 1);
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const centerEd = AI_EDITIONS[centerIdxRef.current];

      // Story pose & active row sync
      const storyInfo = computeStoryCardPose(s, centerEd.tiltDeg, vw, vh);
      const nextStoryStep = clamp(Math.floor(3 * s), 0, 2);
      if (nextStoryStep !== storyStepRef.current) {
        storyStepRef.current = nextStoryStep;
        setStoryStep(nextStoryStep);
      }
      if (storyInfo.activeRow !== activeBackRowRef.current) {
        activeBackRowRef.current = storyInfo.activeRow;
        setActiveBackRow(storyInfo.activeRow);
      }

      const manifestoPose = computeManifestoCardPose(m, vw, vh);

      // Update every 3D card transform directly on DOM
      for (let i = 0; i < AI_EDITIONS.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const ed = AI_EDITIONS[i];
        const heroOffset = wrapDelta16(i - theta);
        const heroPose = computeHeroCardPose(heroOffset, ed.tiltDeg, vw, vh);
        const isCenter = i === centerIdxRef.current;

        let pose: CardDomPose;

        if (c > 0.001) {
          // Transition from Manifesto (c=0) -> Lineup (c=1)
          const lineup = computeLineupCardPose(i, l, vw, vh).pose;
          if (isCenter) {
            const mNormPose: CardDomPose = {
              ...manifestoPose,
              rotY: 0, // 720deg modulo 360 is 0deg for seamless transition to lineup rotY
            };
            pose = lerpPose(mNormPose, lineup, c);
          } else {
            pose = {
              ...lineup,
              opacity: lineup.opacity * c,
            };
          }
        } else if (b > 0.001) {
          // Transition from Story (b=0) -> Manifesto (b=1)
          if (isCenter) {
            pose = lerpPose(storyInfo.pose, manifestoPose, b);
          } else {
            pose = { ...heroPose, opacity: 0 };
          }
        } else if (a > 0.001) {
          // Transition from Hero (a=0) -> Story (a=1)
          if (isCenter) {
            pose = lerpPose(heroPose, storyInfo.pose, a);
          } else {
            const sign = heroOffset >= 0 ? 1 : -1;
            pose = {
              ...heroPose,
              x: heroPose.x + sign * 620 * a,
              opacity: heroPose.opacity * (1 - a),
            };
          }
        } else {
          // Hero Carousel
          pose = heroPose;
        }

        const visible = pose.opacity > 0.01;
        const normRotY = ((pose.rotY % 360) + 360) % 360;
        const showBack = normRotY > 90 && normRotY < 270;

        // Avoid setting grouping opacity < 1 when fully opaque so preserve-3d stays intact in Blink
        el.style.opacity = pose.opacity >= 0.995 ? '' : pose.opacity.toFixed(3);
        el.style.zIndex = String(pose.zIndex);
        el.style.pointerEvents = visible ? 'auto' : 'none';
        el.style.visibility = visible ? 'visible' : 'hidden';
        el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, ${pose.z.toFixed(1)}px) rotateY(${pose.rotY.toFixed(2)}deg) rotateZ(${pose.rotZ.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;

        const frontFace = el.firstElementChild as HTMLElement | null;
        const backFace = el.lastElementChild as HTMLElement | null;
        if (frontFace && backFace) {
          frontFace.style.pointerEvents = visible && !showBack ? 'auto' : 'none';
          backFace.style.pointerEvents = visible && showBack ? 'auto' : 'none';
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Keyboard arrows + pointer drag carousel on Hero stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (directoryOpen) {
        if (e.key === 'Escape') setDirectoryOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (phaseRef.current === 'hero') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepCarousel(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepCarousel(-1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [directoryOpen]);

  // Pointer drag state for smooth horizontal hero carousel swipe
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startTheta: number;
    lastX: number;
    lastT: number;
    vx: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startTheta: 0,
    lastX: 0,
    lastT: 0,
    vx: 0,
    moved: false,
  });

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'hero') return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('a, button, input')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startTheta: targetThetaRef.current,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      moved: false,
    };
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastT);
    dragRef.current.vx = (e.clientX - dragRef.current.lastX) / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastT = now;

    const pxPerSlot = Math.max(210, window.innerWidth * 0.22);
    targetThetaRef.current = dragRef.current.startTheta - dx / pxPerSlot;
  };

  const onStagePointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const throwSlots = clamp(-dragRef.current.vx * 1.4, -2.2, 2.2);
    targetThetaRef.current = Math.round(targetThetaRef.current + throwSlots);
  };

  const jumpToStoryStep = (idx: number) => {
    if (idx === 3) {
      scrollToY(6.45);
      return;
    }
    const targetY = 0.75 + ((idx + 0.5) * (3.3 - 0.75)) / 3;
    scrollToY(targetY);
  };

  const spotlight3D = (slotIdx: number) => {
    scrollToY(0);
    centerOnSlot(slotIdx);
  };

  const handleNavbarNavigate = (target: 'home' | 'all' | 'features' | 'about') => {
    if (target === 'home') {
      setDirectoryOpen(false);
      scrollToY(0);
    } else if (target === 'all') {
      setDirectoryTab('platforms');
      setDirectoryCat('All');
      setDirectoryQuery('');
      setDirectoryOpen(true);
    } else if (target === 'features') {
      setDirectoryOpen(false);
      scrollToY(1.6);
    } else if (target === 'about') {
      setDirectoryOpen(false);
      scrollToY(4.45);
    }
  };

  const currentStory = STORY_STEPS[storyStep] || STORY_STEPS[0];
  const lineupFrontEdition = AI_EDITIONS[2]; // Slot 2 lands at front-left at l=1
  const activeLineupAi = lineupHover ?? lineupFrontEdition;

  return (
    <div data-phase={phase} data-active-ai={centerEdition.id}>
      {/* Razor-Sharp Deep Cosmic Backdrop */}
      <div className="cosmic-bg" aria-hidden="true">
        <img
          src={BACKDROP_IMAGE}
          alt=""
          className="cosmic-bg-img"
          referrerPolicy="no-referrer"
        />
        <div className="cosmic-bg-scrim" />
      </div>

      {/* Glowing Cyan Top Navbar */}
      <TopNavbar
        activeSection={phase}
        directoryOpen={directoryOpen}
        onNavigateSection={handleNavbarNavigate}
        onSelectCategory={(cat) => {
          setDirectoryTab('platforms');
          setDirectoryCat(cat);
          setDirectoryQuery('');
          setDirectoryOpen(true);
        }}
        onFocusEdition={(slotIdx) => {
          setDirectoryOpen(false);
          spotlight3D(slotIdx);
        }}
        onOpenDirectory={(q = '', tab: DirectoryTab = 'platforms') => {
          setDirectoryTab(tab);
          setDirectoryCat('All');
          setDirectoryQuery(q);
          setDirectoryOpen(true);
        }}
      />

      {/* Manifesto Typography Behind Centered Card */}
      <div
        ref={manifestoOverlayRef}
        className="manifesto-layer"
        aria-hidden="true"
        style={{ opacity: 0 }}
      >
        <div className="manifesto-word">EVERY AI</div>
        <div className="manifesto-word">ONE FUTURE</div>
      </div>

      {/* GPU CSS 3D Card Stage (100% Retina Sharp Text, Official SVG Logos & Real AI Artwork) */}
      <div
        ref={stageRef}
        className="stage-3d"
        data-testid="ai-stage-3d"
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
      >
        {AI_EDITIONS.map((ed, idx) => {
          const isCenter = ed.id === centerEdition.id;
          let domain = ed.url;
          try {
            domain = new URL(ed.url).hostname.replace(/^www\./, '');
          } catch {
            domain = ed.url;
          }

          return (
            <div
              key={ed.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="card-3d-wrap"
              data-ai-card={ed.id}
              onMouseEnter={() => {
                if (phaseRef.current === 'lineup') {
                  setLineupHover(ed);
                }
              }}
              onClick={(e) => {
                if (dragRef.current.moved) return;
                const targetEl = e.target as HTMLElement | null;
                if (targetEl?.closest('a')) return;
                if (phaseRef.current === 'hero' && !isCenter) {
                  centerOnSlot(ed.slotIndex);
                }
              }}
            >
              {/* FRONT FACE — Prominent Official Brand Logo + Designed Name */}
              <div
                className="card-face card-face-front"
                style={{
                  borderColor:
                    isCenter && phase === 'hero'
                      ? `${ed.accent}AA`
                      : 'rgba(255, 255, 255, 0.14)',
                  boxShadow:
                    isCenter && phase === 'hero'
                      ? `0 28px 60px rgba(0, 0, 0, 0.78), 0 0 34px ${ed.accent}36`
                      : '0 22px 44px rgba(0, 0, 0, 0.62)',
                }}
              >
                {/* Upper Brand Showcase with Large Official Logo */}
                <div
                  className="relative h-[168px] w-full shrink-0 flex flex-col items-center justify-center overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 50% 48%, ${ed.brandColors[0]}26 0%, ${ed.brandColors[1]}10 45%, rgba(20, 23, 32, 0.98) 85%)`,
                  }}
                >
                  <span className="absolute top-3 left-3.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300 bg-[#070B16]/85 px-2.5 py-1 rounded-full border border-white/10">
                    {ed.category}
                  </span>

                  <div
                    className="mt-4 w-[92px] h-[92px] rounded-[26px] bg-[#0B0F1B] border flex items-center justify-center"
                    style={{
                      borderColor: `${ed.brandColors[0]}77`,
                      boxShadow: `0 16px 38px rgba(0, 0, 0, 0.7), 0 0 26px ${ed.brandColors[0]}30, inset 0 1px 1px rgba(255,255,255,0.12)`,
                    }}
                  >
                    <AiBrandLogo id={ed.id} size={56} />
                  </div>
                </div>

                {/* Designed Brand Name + Maker + Description + Launch */}
                <div className="flex-1 px-5 pb-5 flex flex-col items-center justify-between text-center relative z-10">
                  <div className="flex flex-col items-center">
                    <h3
                      className="text-[33px] font-black italic uppercase tracking-tight leading-none"
                      style={{
                        fontFamily: 'var(--disp)',
                        backgroundImage: `linear-gradient(95deg, #FFFFFF 18%, ${ed.brandColors[0]} 64%, ${ed.brandColors[1]} 100%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {ed.name}
                    </h3>

                    <div className="mt-1 text-[11px] font-semibold text-slate-400">
                      {ed.maker}
                    </div>

                    <p className="mt-2.5 text-[12.5px] leading-[1.45] text-slate-300 line-clamp-3">
                      {ed.cardDesc}
                    </p>
                  </div>

                  <a
                    href={ed.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Use ${ed.name}`}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white border transition-colors"
                    style={{
                      backgroundColor: 'rgba(0, 184, 255, 0.14)',
                      borderColor: `${ed.accent}80`,
                    }}
                  >
                    <span>Use {ed.name}</span>
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>

              {/* BACK FACE (Revealed in Story Left-Flip) */}
              <div
                className="card-face card-face-back"
                style={{
                  borderColor: `${ed.accent}66`,
                }}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38BDF8]">
                      AI FUTURE™ SPEC
                    </div>
                    <div
                      className="text-2xl font-black italic uppercase text-white leading-tight"
                      style={{ fontFamily: 'var(--disp)' }}
                    >
                      {ed.name}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#0B0F1A] border border-white/15 flex items-center justify-center">
                    <AiBrandLogo id={ed.id} size={24} />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 my-2">
                  {[
                    {
                      label: '01 · ALL MODELS',
                      value: ed.specialty,
                    },
                    {
                      label: '02 · INSTANT LAUNCH',
                      value: `Direct access · ${domain}`,
                    },
                    {
                      label: '03 · OPEN FUTURE',
                      value: ed.tagline,
                    },
                  ].map((row, rIdx) => {
                    const active = activeBackRow === rIdx;
                    return (
                      <div
                        key={row.label}
                        className="rounded-xl px-3.5 py-2.5 border transition-colors"
                        style={{
                          backgroundColor: active
                            ? 'rgba(0, 184, 255, 0.16)'
                            : 'rgba(255, 255, 255, 0.03)',
                          borderColor: active
                            ? '#00B8FF'
                            : 'rgba(255, 255, 255, 0.09)',
                        }}
                      >
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#38BDF8]">
                          {row.label}
                        </div>
                        <div className="mt-0.5 text-[12px] font-semibold text-slate-100 leading-snug line-clamp-2">
                          {row.value}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <a
                  href={ed.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Launch ${ed.name} from spec card`}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-[#030712] bg-[#00B8FF] hover:bg-[#38BDF8] transition-colors"
                >
                  <span>Open {ed.name}</span>
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* HERO OVERLAY */}
      <section ref={heroOverlayRef} id="hero" aria-label="Featured AI Carousel">
        <div className="hero-head">
          <div className="hero-brand-kicker">AI FUTURE™ — GLOBAL AI HUB</div>
          <div className="title-wrap">
            <h1 className="title">
              <span
                key={`${centerEdition.id}-${titleAnimKey}`}
                className={`title-slot ${
                  titleAnimKey > 0
                    ? titleDir === 'next'
                      ? 'title-anim-next-enter'
                      : 'title-anim-prev-enter'
                    : ''
                }`}
              >
                {centerEdition.name}
              </span>
            </h1>
          </div>

          <div className="hero-subline">
            <span className="hero-meta">
              {centerEdition.category} · {centerEdition.maker}
            </span>
            <a
              href={centerEdition.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-launch"
            >
              Use {centerEdition.name}
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="arrows">
          <button
            type="button"
            className="arrow-btn"
            aria-label="Previous AI"
            onClick={() => stepCarousel(-1)}
          >
            <ChevronLeft size={20} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            className="arrow-btn"
            aria-label="Next AI"
            onClick={() => stepCarousel(1)}
          >
            <ChevronRight size={20} strokeWidth={2.2} />
          </button>
        </div>

        <div className="strip" aria-hidden="true" />
      </section>

      {/* FEATURES / STORY OVERLAY */}
      <section
        ref={storyOverlayRef}
        id="story"
        aria-label="AI Future Features"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        <div className="icons">
          <button
            type="button"
            className={`icon-btn ${storyStep === 0 ? 'active' : ''}`}
            aria-label="Step 1: All Models"
            onClick={() => jumpToStoryStep(0)}
          >
            <Cpu size={22} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={`icon-btn ${storyStep === 1 ? 'active' : ''}`}
            aria-label="Step 2: Instant Launch"
            onClick={() => jumpToStoryStep(1)}
          >
            <Zap size={22} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={`icon-btn ${storyStep === 2 ? 'active' : ''}`}
            aria-label="Step 3: Open Future"
            onClick={() => jumpToStoryStep(2)}
          >
            <Globe size={22} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Jump to all AI lineup"
            onClick={() => jumpToStoryStep(3)}
          >
            <LayoutGrid size={22} strokeWidth={1.9} />
          </button>
        </div>

        <div className="copy">
          <div className="tag">
            <span className="tag-sq" aria-hidden="true" />
            <span>{currentStory.tag}</span>
          </div>

          <h2 className="stitle">{currentStory.title}</h2>

          <p className="sbody">{currentStory.body}</p>

          <a
            href={centerEdition.url}
            target="_blank"
            rel="noopener noreferrer"
            className="story-cta"
          >
            Open {centerEdition.name}
            <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      {/* LINEUP ACTION BAR */}
      {phase === 'lineup' && (
        <div className="lineup-bar" role="region" aria-label="Selected AI Launch Bar">
          <span className="text-xs uppercase tracking-wider text-slate-300 hidden sm:inline">
            {lineupHover ? 'Selected AI' : 'Click any AI card to launch'}
          </span>
          <a
            href={activeLineupAi.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider text-[#030712] bg-[#00B8FF] hover:bg-[#38BDF8] whitespace-nowrap"
          >
            Use {activeLineupAi.name}
            <ArrowUpRight size={14} />
          </a>
          <button
            type="button"
            onClick={() => {
              setDirectoryTab('platforms');
              setDirectoryCat('All');
              setDirectoryQuery('');
              setDirectoryOpen(true);
            }}
            className="text-xs font-bold uppercase tracking-wider text-[#38BDF8] underline underline-offset-4 hover:text-white cursor-pointer whitespace-nowrap"
          >
            Full Directory
          </button>
        </div>
      )}

      {/* WORLD AI DIRECTORY MODAL */}
      <AiDirectoryDrawer
        open={directoryOpen}
        initialTab={directoryTab}
        initialCategory={directoryCat}
        initialQuery={directoryQuery}
        onClose={() => setDirectoryOpen(false)}
        onSpotlight3D={spotlight3D}
      />

      <div id="track" />
    </div>
  );
}
