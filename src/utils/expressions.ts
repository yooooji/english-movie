import type { BeatItem, CharacterConfig, ExpressionItem, SceneConfig, VisualStyle } from '../types';

export const STYLE_OPTIONS: Array<{
  id: VisualStyle;
  title: string;
  subtitle: string;
  description: string;
  imagePath: string;
}> = [
  {
    id: '2d',
    title: '2D Animation',
    subtitle: 'Cel-shaded campus look',
    description: 'Clean ink outlines, soft cel shadows, and warm afternoon light.',
    imagePath: '/src/assets/images/style_2d_animation_1795969618346.jpg',
  },
  {
    id: 'clay',
    title: 'Clay',
    subtitle: 'Stop-motion diorama',
    description: 'Tactile clay figures, rounded edges, and gentle studio depth.',
    imagePath: '/src/assets/images/style_clay_1795969619277.jpg',
  },
  {
    id: 'watercolor',
    title: 'Watercolor',
    subtitle: 'Storybook ink & wash',
    description: 'Soft translucent brush washes over textured cold-press paper.',
    imagePath: '/src/assets/images/style_watercolor_1795969619343.jpg',
  },
  {
    id: 'live-action',
    title: 'Live-Action Style',
    subtitle: 'Indie 35mm campus film',
    description: 'Natural film grain, soft lens bokeh, and grounded warm grading.',
    imagePath: '/src/assets/images/style_live_action_1795969620810.jpg',
  },
];

export const DEFAULT_EXPRESSIONS: ExpressionItem[] = [
  {
    id: 'exp-1',
    expression: 'I’ve got butterflies',
    koreanMeaning: '긴장돼 / 떨려',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-2',
    expression: 'screw up',
    koreanMeaning: '망치다 / 실수하다',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-3',
    expression: 'keep it together',
    koreanMeaning: '침착함을 유지하다 / 정신 차리다',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-4',
    expression: 'sort it out',
    koreanMeaning: '해결하다 / 정리하다',
    movie: 'Notting Hill',
  },
  {
    id: 'exp-5',
    expression: 'was going to ~, but',
    koreanMeaning: '~하려고 했는데, ~했다',
    movie: 'Notting Hill',
  },
];

export const OUTFIT_PALETTES = [
  { label: 'Sage & Cream', top: '#4A7C6B', bottom: '#E9E4D8' },
  { label: 'Warm Terracotta', top: '#C26D53', bottom: '#435058' },
  { label: 'Slate Navy', top: '#3B526B', bottom: '#D8CEBC' },
  { label: 'Soft Lavender', top: '#7A6C9D', bottom: '#373D42' },
  { label: 'Oatmeal Knit', top: '#C7A97F', bottom: '#3E4C46' },
];

export const DEFAULT_CHAR1: CharacterConfig = {
  id: 'char1',
  name: 'Sujin',
  topColor: '#4A7C6B',
  bottomColor: '#E9E4D8',
  hairColor: '#2B2523',
  skinColor: '#F3D2BD',
  hairStyle: 'shoulder',
  voice: 'Kore',
};

export const DEFAULT_CHAR2: CharacterConfig = {
  id: 'char2',
  name: 'Hyunwoo',
  topColor: '#3B526B',
  bottomColor: '#D8CEBC',
  hairColor: '#242120',
  skinColor: '#EDC8B0',
  hairStyle: 'short',
  voice: 'Puck',
};

export const DEFAULT_SCENE: SceneConfig = {
  place: 'Hallway outside a university classroom',
  situation: 'Group presentation right before class starts — laptop forgotten at home, only a small tablet available.',
  style: '2d',
  char1: DEFAULT_CHAR1,
  char2: DEFAULT_CHAR2,
  authorName: 'Yoo Jihyun',
};

export const PLACE_PRESETS = [
  'Hallway outside a university classroom',
  'Quiet campus library study lounge',
  'Sunny campus courtyard bench',
  'Student union café table',
];

export const SITUATION_PRESETS = [
  'Group presentation right before class starts — laptop forgotten at home, only a small tablet available.',
  'Preparing together 5 minutes before an English club interview.',
  'Reviewing final exam notes when the printer runs out of paper.',
];

export function normalizeText(text: string): string {
  return text
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateExpressions(items: ExpressionItem[]): {
  validItems: ExpressionItem[];
  uniqueMovies: string[];
  hasEnoughExpressions: boolean;
  hasEnoughMovies: boolean;
  isValid: boolean;
  warnings: string[];
} {
  const validItems = items.filter(
    (item) => item.expression.trim().length > 0 && item.movie.trim().length > 0
  );

  const movieSet = new Set<string>();
  for (const item of validItems) {
    const normalizedMovie = item.movie.trim().toLowerCase().replace(/\s+/g, '');
    if (normalizedMovie) {
      movieSet.add(normalizedMovie);
    }
  }

  const uniqueMovies = Array.from(movieSet);
  const hasEnoughExpressions = validItems.length >= 5;
  const hasEnoughMovies = uniqueMovies.length >= 2;

  const warnings: string[] = [];
  if (!hasEnoughExpressions) {
    warnings.push(
      `Add at least 5 expressions with movie titles (currently ${validItems.length} of 5).`
    );
  }
  if (!hasEnoughMovies) {
    warnings.push(
      `Include expressions from at least 2 different movies (currently ${uniqueMovies.length} movie).`
    );
  }

  return {
    validItems,
    uniqueMovies,
    hasEnoughExpressions,
    hasEnoughMovies,
    isValid: hasEnoughExpressions && hasEnoughMovies,
    warnings,
  };
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function getTotalWordCount(beats: BeatItem[]): number {
  return beats.reduce((sum, b) => sum + countWords(b.englishLines), 0);
}

/**
 * Builds a regex matching an expression (handling curly quotes and `~` placeholders like `was going to ~, but`).
 */
export function buildExpressionRegex(expr: string): RegExp | null {
  const clean = normalizeText(expr);
  if (!clean) return null;

  const parts = clean.split('~').map((part) => {
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match straight or curly apostrophes flexibly
    return escaped.replace(/'/g, "['’]");
  });

  if (parts.length > 1) {
    // Allow 1 to 5 words where `~` appears
    const pattern = parts.join('[\\s\\S]{1,40}?');
    return new RegExp(`(${pattern})`, 'gi');
  }

  return new RegExp(`(${parts[0]})`, 'gi');
}

export function expressionAppearsInText(expr: string, text: string): boolean {
  const regex = buildExpressionRegex(expr);
  if (!regex) return false;
  return regex.test(text);
}

export function findMissingExpressions(
  expressions: ExpressionItem[],
  beats: BeatItem[]
): ExpressionItem[] {
  const combinedText = beats.map((b) => `${b.englishLines} ${b.subtitles}`).join('\n');
  return expressions.filter(
    (item) => item.expression.trim() && !expressionAppearsInText(item.expression, combinedText)
  );
}

export function splitHighlightSegments(
  text: string,
  expressions: ExpressionItem[]
): Array<{ text: string; highlighted: boolean }> {
  if (!text) return [];
  const patterns: RegExp[] = [];
  for (const item of expressions) {
    const r = buildExpressionRegex(item.expression);
    if (r) patterns.push(r);
  }
  if (patterns.length === 0) return [{ text, highlighted: false }];

  // Find all match ranges
  const ranges: Array<{ start: number; end: number }> = [];
  for (const regex of patterns) {
    const r = new RegExp(regex.source, 'gi');
    let match: RegExpExecArray | null;
    while ((match = r.exec(text)) !== null) {
      if (match[0].length === 0) break;
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }
  }

  if (ranges.length === 0) return [{ text, highlighted: false }];

  // Merge overlapping ranges
  ranges.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr.start <= prev.end) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push(curr);
    }
  }

  const segments: Array<{ text: string; highlighted: boolean }> = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) {
      segments.push({ text: text.slice(cursor, r.start), highlighted: false });
    }
    segments.push({ text: text.slice(r.start, r.end), highlighted: true });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }
  return segments;
}

/**
 * Formats text into at most 2 balanced lines for burned-in bottom subtitles.
 */
export function formatTwoLineSubtitle(text: string, maxCharsPerLine = 42): [string, string] | [string] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  if (clean.length <= maxCharsPerLine) return [clean];

  const words = clean.split(' ');
  const totalLen = clean.length;
  const targetMid = Math.ceil(totalLen / 2);

  let bestIdx = 1;
  let bestDiff = Infinity;
  let running = 0;
  for (let i = 0; i < words.length - 1; i++) {
    running += words[i].length + (i > 0 ? 1 : 0);
    const diff = Math.abs(running - targetMid);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }

  const line1 = words.slice(0, bestIdx).join(' ');
  const line2 = words.slice(bestIdx).join(' ');
  return line2 ? [line1, line2] : [line1];
}

/**
 * Splits a beat's subtitle text into timed chunks (each chunk <= 2 lines)
 * so long beats display cleanly word-for-word without overflowing 2 lines.
 */
export function buildSubtitleChunks(
  subtitleText: string,
  durationSec: number
): Array<{ lines: string[]; startTime: number; endTime: number; words: string[] }> {
  const clean = subtitleText.replace(/\s+/g, ' ').trim();
  if (!clean) {
    return [{ lines: [''], startTime: 0, endTime: durationSec, words: [] }];
  }

  const words = clean.split(' ');
  // Keep up to ~12 words per subtitle card so it ALWAYS fits comfortably in max 2 lines
  const maxWordsPerChunk = 12;
  const rawChunks: string[][] = [];
  for (let i = 0; i < words.length; i += maxWordsPerChunk) {
    rawChunks.push(words.slice(i, i + maxWordsPerChunk));
  }

  const totalWords = words.length;
  let elapsed = 0;
  return rawChunks.map((chunkWords) => {
    const share = (chunkWords.length / totalWords) * durationSec;
    const startTime = elapsed;
    const endTime = elapsed + share;
    elapsed = endTime;
    const chunkStr = chunkWords.join(' ');
    const lines = formatTwoLineSubtitle(chunkStr, 44);
    return {
      lines,
      startTime,
      endTime,
      words: chunkWords,
    };
  });
}
