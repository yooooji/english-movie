import type { BeatItem, CharacterConfig, SceneConfig, VisualStyle } from '../types';
import { STYLE_OPTIONS } from '../utils/expressions';

const imageCache = new Map<string, HTMLImageElement>();

export function preloadStyleImages(): Promise<void> {
  const promises = STYLE_OPTIONS.map(
    (opt) =>
      new Promise<void>((resolve) => {
        if (imageCache.has(opt.imagePath)) {
          resolve();
          return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          imageCache.set(opt.imagePath, img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = opt.imagePath;
      })
  );
  return Promise.all(promises).then(() => undefined);
}

function getStyleImage(style: VisualStyle): HTMLImageElement | null {
  const opt = STYLE_OPTIONS.find((s) => s.id === style) ?? STYLE_OPTIONS[0];
  const cached = imageCache.get(opt.imagePath);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!cached) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = opt.imagePath;
    imageCache.set(opt.imagePath, img);
  }
  return null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  options: {
    x: number;
    y: number;
    scale: number;
    facing: 1 | -1;
    style: VisualStyle;
    emotion: 'nervous' | 'rushed' | 'hopeful' | 'happy';
    isSpeaking: boolean;
    time: number;
    prop: 'cards' | 'tablet' | 'none';
    armPose: 'idle' | 'hold' | 'point' | 'cheer';
    walkPhase: number;
  }
) {
  const { x, y, scale, facing, style, emotion, isSpeaking, time, prop, armPose, walkPhase } = options;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const bob = Math.sin(time * 3.5 + walkPhase) * 2.5;
  const strokeWidth = style === '2d' ? 3 : style === 'watercolor' ? 2 : style === 'clay' ? 0 : 1.5;
  const strokeColor =
    style === '2d'
      ? '#1E2421'
      : style === 'watercolor'
        ? 'rgba(54, 48, 42, 0.72)'
        : 'rgba(30, 36, 33, 0.35)';

  // Ground shadow
  ctx.save();
  ctx.fillStyle = style === 'clay' ? 'rgba(40, 32, 24, 0.24)' : 'rgba(20, 26, 22, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 148, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(0, bob);

  // Legs (walking swing if walkPhase moving)
  const legSwing = Math.sin(walkPhase) * 10;
  ctx.fillStyle = char.bottomColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;

  // Back leg
  ctx.save();
  ctx.translate(-12, 82);
  ctx.rotate((-legSwing * Math.PI) / 180);
  drawRoundedRect(ctx, -10, 0, 20, 58, 9);
  ctx.fill();
  if (strokeWidth > 0) ctx.stroke();
  // Shoe
  ctx.fillStyle = '#333936';
  drawRoundedRect(ctx, -12, 52, 26, 13, 6);
  ctx.fill();
  ctx.restore();

  // Front leg
  ctx.save();
  ctx.translate(12, 82);
  ctx.rotate((legSwing * Math.PI) / 180);
  ctx.fillStyle = char.bottomColor;
  drawRoundedRect(ctx, -10, 0, 20, 58, 9);
  ctx.fill();
  if (strokeWidth > 0) ctx.stroke();
  ctx.fillStyle = '#333936';
  drawRoundedRect(ctx, -11, 52, 26, 13, 6);
  ctx.fill();
  ctx.restore();

  // Torso / Outfit Top
  ctx.save();
  if (style === 'clay') {
    const grad = ctx.createRadialGradient(-10, 20, 6, 0, 42, 58);
    grad.addColorStop(0, char.topColor);
    grad.addColorStop(1, '#1E242144');
    ctx.fillStyle = char.topColor;
    drawRoundedRect(ctx, -32, 8, 64, 82, 22);
    ctx.fill();
    // Soft clay highlight
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    drawRoundedRect(ctx, -24, 14, 24, 52, 12);
    ctx.fill();
  } else {
    ctx.fillStyle = char.topColor;
    drawRoundedRect(ctx, -30, 8, 60, 82, 18);
    ctx.fill();
    if (style === '2d') {
      // Cel shade strip
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      drawRoundedRect(ctx, 4, 10, 24, 78, 12);
      ctx.fill();
    }
    if (strokeWidth > 0) ctx.stroke();
  }

  // Collar detail
  ctx.fillStyle = '#F7F6F2';
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(0, 20);
  ctx.lineTo(12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Back Hair (for shoulder-length hairstyle)
  if (char.hairStyle === 'shoulder') {
    ctx.save();
    ctx.fillStyle = char.hairColor;
    drawRoundedRect(ctx, -36, -62, 72, 82, 28);
    ctx.fill();
    if (strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Neck
  ctx.fillStyle = char.skinColor;
  drawRoundedRect(ctx, -9, -6, 18, 18, 6);
  ctx.fill();

  // Head
  ctx.save();
  ctx.fillStyle = char.skinColor;
  ctx.beginPath();
  ctx.ellipse(0, -34, 33, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  if (style === 'clay') {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-10, -45, 14, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }

  // Soft cheek blush
  ctx.fillStyle = emotion === 'nervous' || emotion === 'rushed' ? 'rgba(235, 120, 110, 0.34)' : 'rgba(235, 140, 125, 0.25)';
  ctx.beginPath();
  ctx.ellipse(-16, -24, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(16, -24, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (with periodic blink)
  const blinkCycle = (time * 0.7 + (char.id === 'char1' ? 0 : 1.3)) % 3.6;
  const isBlinking = blinkCycle > 3.45;

  ctx.fillStyle = '#1E2421';
  ctx.strokeStyle = '#1E2421';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';

  for (const eyeX of [-11, 11]) {
    if (isBlinking || emotion === 'happy') {
      ctx.beginPath();
      if (emotion === 'happy') {
        ctx.arc(eyeX, -34, 5, Math.PI * 1.1, Math.PI * 1.9);
      } else {
        ctx.moveTo(eyeX - 5, -34);
        ctx.lineTo(eyeX + 5, -34);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(eyeX, -35, 4.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Eye catchlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(eyeX + 1.5, -36.8, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E2421';
    }
  }

  // Eyebrows based on emotion
  ctx.strokeStyle = char.hairColor;
  ctx.lineWidth = 2.6;
  if (emotion === 'nervous' || emotion === 'rushed') {
    ctx.beginPath();
    ctx.moveTo(-17, -43);
    ctx.lineTo(-6, -46);
    ctx.moveTo(6, -46);
    ctx.lineTo(17, -43);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-16, -46);
    ctx.lineTo(-6, -47);
    ctx.moveTo(6, -47);
    ctx.lineTo(16, -46);
    ctx.stroke();
  }

  // Mouth (animated lip-sync if speaking)
  const mouthOpen = isSpeaking ? 2.5 + Math.abs(Math.sin(time * 14)) * 5.5 : 0;
  ctx.fillStyle = '#A64B4B';
  ctx.strokeStyle = '#6E3232';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (mouthOpen > 1.5) {
    ctx.ellipse(2, -19, 6, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'happy' || emotion === 'hopeful') {
    ctx.arc(2, -21, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (emotion === 'nervous' || emotion === 'rushed') {
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(0, -21, 6, -17);
    ctx.stroke();
  } else {
    ctx.moveTo(-4, -19);
    ctx.lineTo(6, -19);
    ctx.stroke();
  }

  // Front Hair Bangs
  ctx.fillStyle = char.hairColor;
  ctx.beginPath();
  if (char.hairStyle === 'shoulder') {
    ctx.moveTo(-34, -36);
    ctx.quadraticCurveTo(-33, -72, 0, -72);
    ctx.quadraticCurveTo(33, -72, 34, -36);
    ctx.quadraticCurveTo(18, -50, 2, -46);
    ctx.quadraticCurveTo(-16, -52, -34, -36);
  } else {
    ctx.moveTo(-33, -38);
    ctx.quadraticCurveTo(-30, -74, 2, -73);
    ctx.quadraticCurveTo(35, -72, 33, -38);
    ctx.lineTo(22, -52);
    ctx.lineTo(6, -48);
    ctx.lineTo(-8, -53);
    ctx.lineTo(-22, -48);
  }
  ctx.closePath();
  ctx.fill();
  if (strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
  ctx.restore();

  // Arms + Props
  ctx.save();
  ctx.fillStyle = char.topColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;

  let armAngle = 0.25;
  if (armPose === 'hold') armAngle = -0.35;
  if (armPose === 'point') armAngle = -0.85;
  if (armPose === 'cheer') armAngle = -1.65 + Math.sin(time * 6) * 0.12;

  // Front Arm
  ctx.save();
  ctx.translate(22, 22);
  ctx.rotate(armAngle);
  drawRoundedRect(ctx, -8, 0, 16, 46, 8);
  ctx.fill();
  if (strokeWidth > 0) ctx.stroke();
  // Hand
  ctx.fillStyle = char.skinColor;
  ctx.beginPath();
  ctx.arc(0, 48, 8.5, 0, Math.PI * 2);
  ctx.fill();
  if (strokeWidth > 0) ctx.stroke();

  // Props in hand
  if (prop === 'cards') {
    ctx.save();
    ctx.translate(6, 42);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -10, -14, 24, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-6, -9, 14, 2);
    ctx.fillRect(-6, -4, 10, 2);
    ctx.restore();
  } else if (prop === 'tablet') {
    ctx.save();
    ctx.translate(8, 40);
    ctx.rotate(0.15);
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, -12, -18, 26, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    drawRoundedRect(ctx, -9, -15, 20, 27, 2);
    ctx.fill();
    // Presentation slide bars on tablet
    ctx.fillStyle = '#2D6A5B';
    ctx.fillRect(-6, -11, 14, 4);
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(-6, -4, 14, 9);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();

  // Emotion visual accent (sweat drop when nervous/rushed, warm sparkle when hopeful/happy)
  if (emotion === 'nervous' || emotion === 'rushed') {
    const dropY = -58 + ((time * 18) % 10);
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(36, dropY);
    ctx.quadraticCurveTo(42, dropY + 10, 36, dropY + 13);
    ctx.quadraticCurveTo(30, dropY + 10, 36, dropY);
    ctx.fill();
  } else if (emotion === 'hopeful') {
    const pulse = 0.8 + Math.sin(time * 5) * 0.2;
    ctx.save();
    ctx.translate(0, -96);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
      ctx.lineTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle character name label above feet? No—keep cinema clean without floating labels!
  ctx.restore();
}

function drawStyleAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: VisualStyle,
  time: number
) {
  if (style === '2d') {
    // Soft diagonal afternoon sunbeams
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, w * 0.7, h);
    grad.addColorStop(0, 'rgba(255, 248, 220, 0.14)');
    grad.addColorStop(0.5, 'rgba(255, 248, 220, 0.03)');
    grad.addColorStop(1, 'rgba(255, 248, 220, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.45, 0);
    ctx.lineTo(w * 0.85, h);
    ctx.lineTo(w * 0.25, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (style === 'clay') {
    // Warm stop-motion studio vignette
    ctx.save();
    const rad = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.72);
    rad.addColorStop(0, 'rgba(255, 248, 235, 0.0)');
    rad.addColorStop(1, 'rgba(40, 28, 18, 0.28)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (style === 'watercolor') {
    // Soft cream watercolor paper border wash
    ctx.save();
    const rad = ctx.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.75);
    rad.addColorStop(0, 'rgba(252, 249, 242, 0)');
    rad.addColorStop(1, 'rgba(247, 243, 234, 0.42)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (style === 'live-action') {
    // Subtle bokeh dust particles + warm film vignette
    ctx.save();
    ctx.fillStyle = 'rgba(255, 245, 225, 0.22)';
    for (let i = 0; i < 8; i++) {
      const px = ((i * 193 + time * 12) % (w - 80)) + 40;
      const py = ((i * 97 + Math.sin(time + i) * 18) % (h * 0.7)) + 40;
      ctx.beginPath();
      ctx.arc(px, py, 3 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const rad = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
    rad.addColorStop(0, 'rgba(0,0,0,0)');
    rad.addColorStop(1, 'rgba(18, 16, 14, 0.35)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}

/**
 * Draws bottom contrast scrim and optionally burned-in wrapped subtitles on canvas
 * (no truncation or ellipsis; wraps full text within 90% width).
 */
function drawBurnedInSubtitles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  subtitleText: string,
  koreanText: string,
  reserveKoreanSpace: boolean,
  renderEnglishOnCanvas: boolean,
  renderKoreanOnCanvas: boolean
) {
  // Dark bottom contrast scrim so subtitles always pass WCAG contrast
  const scrimStart = reserveKoreanSpace ? 0.58 : 0.65;
  const scrim = ctx.createLinearGradient(0, h * scrimStart, 0, h);
  scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
  scrim.addColorStop(0.45, 'rgba(0, 0, 0, 0.5)');
  scrim.addColorStop(1, 'rgba(0, 0, 0, 0.84)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * scrimStart, w, h * (1 - scrimStart));

  if (!renderEnglishOnCanvas && !renderKoreanOnCanvas) {
    return;
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxWidth = w * 0.9;

  // Measure Korean lines first so English always stacks cleanly above them
  let koLines: string[] = [];
  const koFontSize = Math.round(w * 0.02);
  const koLineHeight = Math.round(koFontSize * 1.32);
  if (renderKoreanOnCanvas && koreanText.trim()) {
    ctx.font = `600 ${koFontSize}px "Noto Sans KR", "DM Sans", sans-serif`;
    koLines = wrapCanvasText(ctx, koreanText, maxWidth);
  }

  const koBlockHeight = koLines.length > 0 ? koLines.length * koLineHeight + Math.round(h * 0.015) : 0;
  const bottomPad = Math.round(h * 0.055);

  if (renderEnglishOnCanvas && subtitleText.trim()) {
    const enFontSize = Math.round(w * 0.026);
    const enLineHeight = Math.round(enFontSize * 1.3);
    ctx.font = `700 ${enFontSize}px "DM Sans", "Plus Jakarta Sans", sans-serif`;
    const enLines = wrapCanvasText(ctx, subtitleText, maxWidth);

    const enBottomY = h - bottomPad - koBlockHeight;
    const enStartY = enBottomY - (enLines.length - 1) * enLineHeight;

    enLines.forEach((line, idx) => {
      const ly = enStartY + idx * enLineHeight;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, Math.round(enFontSize * 0.16));
      ctx.strokeStyle = 'rgba(15, 20, 18, 0.92)';
      ctx.strokeText(line, w / 2, ly);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, w / 2, ly);
    });
  }

  if (koLines.length > 0) {
    ctx.font = `600 ${koFontSize}px "Noto Sans KR", "DM Sans", sans-serif`;
    const koStartY = h - bottomPad - (koLines.length - 1) * koLineHeight;
    koLines.forEach((line, idx) => {
      const ly = koStartY + idx * koLineHeight;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, Math.round(koFontSize * 0.16));
      ctx.strokeStyle = 'rgba(15, 20, 18, 0.92)';
      ctx.strokeText(line, w / 2, ly);

      ctx.fillStyle = '#FDE68A';
      ctx.fillText(line, w / 2, ly);
    });
  }

  ctx.restore();
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scene: SceneConfig;
  beat: BeatItem;
  beatIndex: number;
  elapsedInBeat: number;
  beatDuration: number;
  isSpeaking: boolean;
  showEndCredit?: boolean;
  reserveKoreanSpace?: boolean;
  renderEnglishOnCanvas?: boolean;
  renderKoreanOnCanvas?: boolean;
}

export function renderSceneFrame({
  ctx,
  width,
  height,
  scene,
  beat,
  beatIndex,
  elapsedInBeat,
  beatDuration,
  isSpeaking,
  showEndCredit = false,
  reserveKoreanSpace = false,
  renderEnglishOnCanvas = true,
  renderKoreanOnCanvas = false,
}: RenderFrameParams) {
  ctx.clearRect(0, 0, width, height);

  const progress = Math.min(1, Math.max(0, elapsedInBeat / Math.max(beatDuration, 0.1)));
  const bgImg = getStyleImage(scene.style);

  // 1. Background plate with subtle camera motion
  ctx.save();
  if (bgImg) {
    const zoom = 1.04 + progress * 0.05;
    const panX = (beatIndex % 2 === 0 ? -1 : 1) * (progress - 0.5) * 18;
    const drawW = width * zoom;
    const drawH = height * zoom;
    const dx = (width - drawW) / 2 + panX;
    const dy = (height - drawH) / 2;
    ctx.drawImage(bgImg, dx, dy, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(0, 0, 0, height);
    fallbackGrad.addColorStop(0, '#DCE5DA');
    fallbackGrad.addColorStop(1, '#E7DDD0');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  // Soft wash so characters stand out clearly against detailed backgrounds
  ctx.fillStyle = 'rgba(247, 246, 242, 0.12)';
  ctx.fillRect(0, 0, width, height);

  const baseScale = height / 480;
  const floorY = height * 0.62;
  const globalTime = beat.startSec + elapsedInBeat;

  // 2. Consistent characters with beat-specific choreography
  if (beatIndex === 0) {
    // 0-7s Hook: char1 pacing outside classroom holding cue cards
    const paceX = width * 0.48 + Math.sin(elapsedInBeat * 1.8) * (width * 0.08);
    const facing: 1 | -1 = Math.cos(elapsedInBeat * 1.8) >= 0 ? 1 : -1;
    drawCharacter(ctx, scene.char1, {
      x: paceX,
      y: floorY,
      scale: baseScale * 1.05,
      facing,
      style: scene.style,
      emotion: beat.emotion,
      isSpeaking,
      time: globalTime,
      prop: 'cards',
      armPose: 'hold',
      walkPhase: elapsedInBeat * 5.2,
    });
  } else if (beatIndex === 1) {
    // 7-15s Problem: char2 rushes in from right holding tablet; char1 reacts on left
    const enterProgress = Math.min(1, elapsedInBeat / 1.5);
    const easedEnter = 1 - Math.pow(1 - enterProgress, 3);
    const char2X = width * 0.88 - easedEnter * (width * 0.25);

    drawCharacter(ctx, scene.char1, {
      x: width * 0.35,
      y: floorY,
      scale: baseScale * 1.02,
      facing: 1,
      style: scene.style,
      emotion: 'nervous',
      isSpeaking: isSpeaking && beat.speakerId === 'char1',
      time: globalTime,
      prop: 'cards',
      armPose: 'hold',
      walkPhase: 0,
    });

    drawCharacter(ctx, scene.char2, {
      x: char2X,
      y: floorY,
      scale: baseScale * 1.04,
      facing: -1,
      style: scene.style,
      emotion: beat.emotion,
      isSpeaking: isSpeaking && (beat.speakerId === 'char2' || beat.speakerId === 'both'),
      time: globalTime,
      prop: 'tablet',
      armPose: 'hold',
      walkPhase: enterProgress < 1 ? elapsedInBeat * 11 : 0,
    });
  } else if (beatIndex === 2) {
    // 15-23s Turn: char1 has bright idea, points at tablet; char2 leans in hopeful
    drawCharacter(ctx, scene.char1, {
      x: width * 0.39,
      y: floorY,
      scale: baseScale * 1.04,
      facing: 1,
      style: scene.style,
      emotion: 'hopeful',
      isSpeaking: isSpeaking && (beat.speakerId === 'char1' || beat.speakerId === 'both'),
      time: globalTime,
      prop: 'none',
      armPose: 'point',
      walkPhase: 0,
    });

    drawCharacter(ctx, scene.char2, {
      x: width * 0.61,
      y: floorY,
      scale: baseScale * 1.04,
      facing: -1,
      style: scene.style,
      emotion: 'hopeful',
      isSpeaking: isSpeaking && beat.speakerId === 'char2',
      time: globalTime,
      prop: 'tablet',
      armPose: 'hold',
      walkPhase: 0,
    });
  } else {
    // 23-30s Close: Both smile brightly in hallway celebration
    drawCharacter(ctx, scene.char1, {
      x: width * 0.41,
      y: floorY,
      scale: baseScale * 1.05,
      facing: 1,
      style: scene.style,
      emotion: 'happy',
      isSpeaking: isSpeaking && (beat.speakerId === 'char1' || beat.speakerId === 'both'),
      time: globalTime,
      prop: 'cards',
      armPose: 'cheer',
      walkPhase: 0,
    });

    drawCharacter(ctx, scene.char2, {
      x: width * 0.59,
      y: floorY,
      scale: baseScale * 1.05,
      facing: -1,
      style: scene.style,
      emotion: 'happy',
      isSpeaking: isSpeaking && (beat.speakerId === 'char2' || beat.speakerId === 'both'),
      time: globalTime,
      prop: 'tablet',
      armPose: 'cheer',
      walkPhase: 0,
    });
  }

  // 3. Style-specific atmospheric pass
  drawStyleAtmosphere(ctx, width, height, scene.style, globalTime);

  // 4. Bottom contrast scrim + optional burned-in subtitles on canvas
  drawBurnedInSubtitles(
    ctx,
    width,
    height,
    beat.subtitles || beat.englishLines,
    beat.koreanSubtitles || '',
    reserveKoreanSpace,
    renderEnglishOnCanvas,
    renderKoreanOnCanvas
  );

  // 5. Optional end credit fade at very end of final beat
  if (showEndCredit && beatIndex === 3 && progress > 0.72) {
    const fadeAlpha = Math.min(1, (progress - 0.72) / 0.22);
    ctx.save();
    ctx.fillStyle = `rgba(22, 28, 25, ${fadeAlpha * 0.82})`;
    ctx.fillRect(0, 0, width, height);

    ctx.globalAlpha = fadeAlpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(width * 0.036)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('My30sCut', width / 2, height * 0.44);

    ctx.fillStyle = '#D5E2DA';
    ctx.font = `500 ${Math.round(width * 0.022)}px "DM Sans", sans-serif`;
    const author = scene.authorName.trim() || 'Yoo Jihyun';
    ctx.fillText(`Made with Google AI Studio · Script by ${author}`, width / 2, height * 0.55);
    ctx.restore();
  }
}
