export const CARD_WIDTH = 290;
export const CARD_HEIGHT = 396;

export function clamp(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutBack(t: number, overshoot = 1.15): number {
  const x = clamp(t, 0, 1);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export interface SpringState {
  value: number;
  velocity: number;
}

export function stepSpring(
  state: SpringState,
  target: number,
  omega: number,
  dt: number,
  subStepHz = 240,
): SpringState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) return state;

  const steps = Math.max(1, Math.ceil(clampedDt * subStepHz));
  const h = clampedDt / steps;
  let x = state.value;
  let v = state.velocity;

  for (let i = 0; i < steps; i++) {
    const f = -omega * omega * (x - target) - 2 * omega * v;
    v += f * h;
    x += v * h;
  }

  return { value: x, velocity: v };
}

export interface TimelinePhases {
  a: number;
  s: number;
  b: number;
  m: number;
  c: number;
  l: number;
}

export function computeTimeline(Y: number): TimelinePhases {
  return {
    a: easeInOutCubic(clamp(Y / 0.75, 0, 1)),
    s: clamp((Y - 0.75) / (3.3 - 0.75), 0, 1),
    b: easeInOutCubic(clamp((Y - 3.3) / (3.95 - 3.3), 0, 1)),
    m: clamp((Y - 3.95) / (5.0 - 3.95), 0, 1),
    c: easeInOutCubic(clamp((Y - 5.0) / (5.7 - 5.0), 0, 1)),
    l: clamp((Y - 5.7) / (7.05 - 5.7), 0, 1),
  };
}

export function computeOverlayOpacity(Y: number, introProgress: number): {
  heroOpacity: number;
  storyOpacity: number;
  manifestoOpacity: number;
} {
  const hero = introProgress >= 0.75 ? 1 - smoothstep(0.02, 0.35, Y) : 0;
  const story = smoothstep(0.5, 0.8, Y) * (1 - smoothstep(3.3, 3.55, Y));
  const manifesto = smoothstep(3.65, 4.05, Y) * (1 - smoothstep(4.95, 5.35, Y));
  return {
    heroOpacity: hero < 0.01 ? 0 : hero,
    storyOpacity: story < 0.01 ? 0 : story,
    manifestoOpacity: manifesto < 0.01 ? 0 : manifesto,
  };
}

export interface CardDomPose {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number; // degrees
  rotZ: number; // degrees
  opacity: number;
  zIndex: number;
}

export function heroCenterScalePx(viewportW: number, viewportH: number): number {
  const isDesktop = viewportW >= 720;
  const maxByH = ((isDesktop ? 0.50 : 0.40) * viewportH) / CARD_HEIGHT;
  const maxByW = ((isDesktop ? 0.24 : 0.62) * viewportW) / CARD_WIDTH;
  return clamp(Math.min(maxByH, maxByW), 0.58, 1.15);
}

export function heroCenterYPx(viewportW: number, viewportH: number): number {
  return viewportW >= 720
    ? clamp(viewportH * 0.07, 36, 86)
    : clamp(viewportH * 0.14, 76, 120);
}

export function computeHeroCardPose(
  offset: number,
  tiltDeg: number,
  viewportW: number,
  viewportH: number,
): CardDomPose {
  const hc = heroCenterScalePx(viewportW, viewportH);
  const heroY = heroCenterYPx(viewportW, viewportH);
  const absD = Math.abs(offset);
  const sign = offset >= 0 ? 1 : -1;
  const isDesktop = viewportW >= 720;

  const firstGap = isDesktop ? Math.max(280, viewportW * 0.23) : Math.max(185, viewportW * 0.50);
  const outerGap = isDesktop ? Math.max(210, viewportW * 0.165) : Math.max(145, viewportW * 0.36);

  let x = 0;
  if (absD <= 1) {
    x = offset * firstGap;
  } else {
    x = sign * (firstGap + (absD - 1) * outerGap);
  }

  const y = heroY + smoothstep(0, 1.6, absD) * (isDesktop ? 42 : 28);
  const z = 120 - absD * 145;
  const scale = hc * clamp(1 - smoothstep(0, 1, absD) * 0.18 - Math.max(0, absD - 1) * 0.13, 0.42, 1);
  const rotY = clamp(-offset * 14, -46, 46) || 0;
  const rotZ = tiltDeg + offset * 2.5;
  const opacity = absD > 3.6 ? 0 : 1 - smoothstep(2.6, 3.6, absD);
  const zIndex = Math.round(500 - absD * 40);

  return { x: x || 0, y, z, scale, rotY, rotZ, opacity, zIndex };
}

export function computeStoryCardPose(
  s: number,
  tiltDeg: number,
  viewportW: number,
  viewportH: number,
) {
  const isDesktop = viewportW >= 720;
  const hc = heroCenterScalePx(viewportW, viewportH);
  const heroY = heroCenterYPx(viewportW, viewportH);
  const turn = easeInOutCubic(clamp(s / 0.14, 0, 1));

  const targetScale = isDesktop
    ? clamp(Math.min((viewportH * 0.56) / CARD_HEIGHT, (viewportW * 0.25) / CARD_WIDTH), 0.72, 1.12)
    : clamp(Math.min((viewportH * 0.36) / CARD_HEIGHT, (viewportW * 0.56) / CARD_WIDTH), 0.54, 0.80);

  const targetX = isDesktop ? -viewportW * 0.22 : 0;
  const targetY = isDesktop ? 24 : clamp(viewportH * 0.14, 80, 134);

  const scaled = 3 * s;
  const step = Math.min(2, Math.floor(scaled));
  const frac = scaled - step;
  const f = Math.min(2, step + smoothstep(0.6, 1, frac));
  const activeRow = s >= 0.11 ? Math.min(2, Math.floor(3 * s)) : -1;

  const scale = lerp(hc, targetScale, turn);
  const x = lerp(0, targetX, turn);
  const y = lerp(heroY, targetY, turn);
  const z = lerp(120, 150, turn);
  const rotY = 180 * turn + (f - 1) * 7 * turn;
  const rotZ = lerp(tiltDeg * 0.5, 1.5, turn);

  return {
    pose: {
      x,
      y,
      z,
      scale,
      rotY,
      rotZ,
      opacity: 1,
      zIndex: 520,
    } satisfies CardDomPose,
    activeRow,
    f,
    turn,
  };
}

export function computeManifestoCardPose(
  m: number,
  viewportW: number,
  viewportH: number,
): CardDomPose {
  const isDesktop = viewportW >= 720;
  const scale = isDesktop
    ? clamp(Math.min((viewportH * 0.54) / CARD_HEIGHT, (viewportW * 0.26) / CARD_WIDTH), 0.72, 1.14)
    : clamp(Math.min((viewportH * 0.42) / CARD_HEIGHT, (viewportW * 0.62) / CARD_WIDTH), 0.60, 0.88);
  const y = isDesktop ? 16 : 36;
  // Spin 360 -> 720 over first 36% of manifesto, then rest cleanly facing FRONT across About landing
  const rotY = 360 + easeInOutCubic(clamp(m / 0.36, 0, 1)) * 360;
  return {
    x: 0,
    y,
    z: 140,
    scale,
    rotY,
    rotZ: 0,
    opacity: 1,
    zIndex: 520,
  };
}

export function computeLineupCardPose(
  slot: number,
  l: number,
  viewportW: number,
  viewportH: number,
): { pose: CardDomPose; u: number } {
  const isDesktop = viewportW >= 720;
  const scale = isDesktop
    ? clamp((viewportH * 0.44) / CARD_HEIGHT, 0.70, 0.94)
    : clamp((viewportH * 0.34) / CARD_HEIGHT, 0.54, 0.74);

  const u = slot - easeInOutCubic(l) * 2;
  const xBase = lerp(-viewportW * 0.36, viewportW * 1.48, u / 13);
  const x = xBase + Math.min(0, u) * viewportW * 0.30;
  const y = isDesktop ? clamp(viewportH * 0.11, 56, 108) : clamp(viewportH * 0.08, 36, 76);
  const z = 110 - u * 72;
  const rotY = -16 + Math.sin(0.8 * u + 2.5 * l) * 5;
  const leftFade = u < -0.7 ? clamp(1 + (u + 0.7) / 0.8, 0, 1) : 1;
  const rightFade = u > 11.5 ? clamp(1 - (u - 11.5) / 2.5, 0, 1) : 1;

  return {
    u,
    pose: {
      x,
      y,
      z,
      scale,
      rotY,
      rotZ: 0,
      opacity: clamp(leftFade * rightFade, 0, 1),
      zIndex: Math.round(450 - u * 20),
    },
  };
}
