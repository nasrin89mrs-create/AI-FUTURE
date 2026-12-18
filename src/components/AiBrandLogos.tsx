import React from 'react';

import geminiColor from '@lobehub/icons-static-svg/icons/gemini-color.svg';
import openaiMono from '@lobehub/icons-static-svg/icons/openai.svg';
import claudeColor from '@lobehub/icons-static-svg/icons/claude-color.svg';
import midjourneyMono from '@lobehub/icons-static-svg/icons/midjourney.svg';
import perplexityColor from '@lobehub/icons-static-svg/icons/perplexity-color.svg';
import soraColor from '@lobehub/icons-static-svg/icons/sora-color.svg';
import grokMono from '@lobehub/icons-static-svg/icons/grok.svg';
import deepseekColor from '@lobehub/icons-static-svg/icons/deepseek-color.svg';
import runwayMono from '@lobehub/icons-static-svg/icons/runway.svg';
import sunoMono from '@lobehub/icons-static-svg/icons/suno.svg';
import elevenlabsMono from '@lobehub/icons-static-svg/icons/elevenlabs.svg';
import cursorMono from '@lobehub/icons-static-svg/icons/cursor.svg';
import githubcopilotMono from '@lobehub/icons-static-svg/icons/githubcopilot.svg';
import deepmindColor from '@lobehub/icons-static-svg/icons/deepmind-color.svg';
import huggingfaceColor from '@lobehub/icons-static-svg/icons/huggingface-color.svg';
import mistralColor from '@lobehub/icons-static-svg/icons/mistral-color.svg';

import metaaiColor from '@lobehub/icons-static-svg/icons/metaai-color.svg';
import qwenColor from '@lobehub/icons-static-svg/icons/qwen-color.svg';
import poeColor from '@lobehub/icons-static-svg/icons/poe-color.svg';
import notebooklmMono from '@lobehub/icons-static-svg/icons/notebooklm.svg';
import ideogramMono from '@lobehub/icons-static-svg/icons/ideogram.svg';
import fluxMono from '@lobehub/icons-static-svg/icons/flux.svg';
import adobefireflyColor from '@lobehub/icons-static-svg/icons/adobefirefly-color.svg';
import klingColor from '@lobehub/icons-static-svg/icons/kling-color.svg';
import lumaColor from '@lobehub/icons-static-svg/icons/luma-color.svg';
import pikaMono from '@lobehub/icons-static-svg/icons/pika.svg';
import udioColor from '@lobehub/icons-static-svg/icons/udio-color.svg';
import v0Mono from '@lobehub/icons-static-svg/icons/v0.svg';
import replitColor from '@lobehub/icons-static-svg/icons/replit-color.svg';
import lovableColor from '@lobehub/icons-static-svg/icons/lovable-color.svg';
import windsurfMono from '@lobehub/icons-static-svg/icons/windsurf.svg';
import cohereColor from '@lobehub/icons-static-svg/icons/cohere-color.svg';
import stabilityColor from '@lobehub/icons-static-svg/icons/stability-color.svg';
import ollamaMono from '@lobehub/icons-static-svg/icons/ollama.svg';
import groqMono from '@lobehub/icons-static-svg/icons/groq.svg';
import nvidiaColor from '@lobehub/icons-static-svg/icons/nvidia-color.svg';
import langchainColor from '@lobehub/icons-static-svg/icons/langchain-color.svg';
import difyColor from '@lobehub/icons-static-svg/icons/dify-color.svg';
import crewaiColor from '@lobehub/icons-static-svg/icons/crewai-color.svg';
import togetherColor from '@lobehub/icons-static-svg/icons/together-color.svg';
import fireworksColor from '@lobehub/icons-static-svg/icons/fireworks-color.svg';
import replicateMono from '@lobehub/icons-static-svg/icons/replicate.svg';
import minimaxColor from '@lobehub/icons-static-svg/icons/minimax-color.svg';
import hailuoColor from '@lobehub/icons-static-svg/icons/hailuo-color.svg';
import kreaMono from '@lobehub/icons-static-svg/icons/krea.svg';
import figmaColor from '@lobehub/icons-static-svg/icons/figma-color.svg';
import notionMono from '@lobehub/icons-static-svg/icons/notion.svg';
import fishaudioMono from '@lobehub/icons-static-svg/icons/fishaudio.svg';
import devinColor from '@lobehub/icons-static-svg/icons/devin-color.svg';
import aistudioMono from '@lobehub/icons-static-svg/icons/aistudio.svg';
import phindMono from '@lobehub/icons-static-svg/icons/phind.svg';
import kagiMono from '@lobehub/icons-static-svg/icons/kagi.svg';

interface AiBrandLogoProps {
  id: string;
  size?: number;
}

type LogoSpec =
  | { kind: 'color'; src: string }
  | { kind: 'mono'; src: string; tint: string };

const LOGO_MAP: Record<string, LogoSpec> = {
  gemini: { kind: 'color', src: geminiColor },
  chatgpt: { kind: 'mono', src: openaiMono, tint: '#10A37F' },
  claude: { kind: 'color', src: claudeColor },
  midjourney: { kind: 'mono', src: midjourneyMono, tint: '#F8FAFC' },
  perplexity: { kind: 'color', src: perplexityColor },
  sora: { kind: 'color', src: soraColor },
  grok: { kind: 'mono', src: grokMono, tint: '#FFFFFF' },
  deepseek: { kind: 'color', src: deepseekColor },
  runway: { kind: 'mono', src: runwayMono, tint: '#FFFFFF' },
  suno: { kind: 'mono', src: sunoMono, tint: '#FBBF24' },
  elevenlabs: { kind: 'mono', src: elevenlabsMono, tint: '#FFFFFF' },
  cursor: { kind: 'mono', src: cursorMono, tint: '#FFFFFF' },
  copilot: { kind: 'mono', src: githubcopilotMono, tint: '#93C5FD' },
  veo: { kind: 'color', src: deepmindColor },
  huggingface: { kind: 'color', src: huggingfaceColor },
  mistral: { kind: 'color', src: mistralColor },

  'meta-ai': { kind: 'color', src: metaaiColor },
  qwen: { kind: 'color', src: qwenColor },
  poe: { kind: 'color', src: poeColor },
  notebooklm: { kind: 'mono', src: notebooklmMono, tint: '#60A5FA' },
  ideogram: { kind: 'mono', src: ideogramMono, tint: '#F472B6' },
  flux: { kind: 'mono', src: fluxMono, tint: '#F8FAFC' },
  'adobe-firefly': { kind: 'color', src: adobefireflyColor },
  kling: { kind: 'color', src: klingColor },
  luma: { kind: 'color', src: lumaColor },
  pika: { kind: 'mono', src: pikaMono, tint: '#EC4899' },
  udio: { kind: 'color', src: udioColor },
  v0: { kind: 'mono', src: v0Mono, tint: '#FFFFFF' },
  replit: { kind: 'color', src: replitColor },
  lovable: { kind: 'color', src: lovableColor },
  windsurf: { kind: 'mono', src: windsurfMono, tint: '#2DD4BF' },
  cohere: { kind: 'color', src: cohereColor },
  stability: { kind: 'color', src: stabilityColor },
  ollama: { kind: 'mono', src: ollamaMono, tint: '#FFFFFF' },
  groq: { kind: 'mono', src: groqMono, tint: '#F97316' },
  nvidia: { kind: 'color', src: nvidiaColor },
  langchain: { kind: 'color', src: langchainColor },
  dify: { kind: 'color', src: difyColor },
  crewai: { kind: 'color', src: crewaiColor },
  together: { kind: 'color', src: togetherColor },
  fireworks: { kind: 'color', src: fireworksColor },
  replicate: { kind: 'mono', src: replicateMono, tint: '#FFFFFF' },
  minimax: { kind: 'color', src: minimaxColor },
  hailuo: { kind: 'color', src: hailuoColor },
  krea: { kind: 'mono', src: kreaMono, tint: '#38BDF8' },
  figma: { kind: 'color', src: figmaColor },
  notion: { kind: 'mono', src: notionMono, tint: '#FFFFFF' },
  fishaudio: { kind: 'mono', src: fishaudioMono, tint: '#38BDF8' },
  devin: { kind: 'color', src: devinColor },
  'google-ai-studio': { kind: 'mono', src: aistudioMono, tint: '#60A5FA' },
  phind: { kind: 'mono', src: phindMono, tint: '#38BDF8' },
  kagi: { kind: 'mono', src: kagiMono, tint: '#FBBF24' },
};

export const AiBrandLogo: React.FC<AiBrandLogoProps> = ({ id, size = 44 }) => {
  const spec = LOGO_MAP[id] ?? { kind: 'color', src: huggingfaceColor };

  if (spec.kind === 'color') {
    return (
      <img
        src={spec.src}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        draggable={false}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          display: 'block',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: 'inline-block',
        backgroundColor: spec.tint,
        WebkitMaskImage: `url("${spec.src}")`,
        maskImage: `url("${spec.src}")`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
      }}
    />
  );
};
