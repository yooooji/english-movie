import type { BeatAudioData, BeatItem, SceneConfig } from '../types';
import { preloadStyleImages, renderSceneFrame } from '../canvas/sceneRenderer';

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioBase64(
  ctx: AudioContext,
  base64: string
): Promise<AudioBuffer> {
  const bytes = base64ToUint8Array(base64);
  const copy = bytes.slice().buffer;
  return ctx.decodeAudioData(copy);
}

/**
 * Exports the full 30-second animated short film with natural Gemini English voice,
 * burned-in white bold 2-line subtitles, and final credit to a downloadable .webm video.
 */
export async function exportCutToWebm(params: {
  beats: BeatItem[];
  scene: SceneConfig;
  audioMap: Record<string, BeatAudioData>;
  includeKoreanSubtitles?: boolean;
  onProgress?: (percent: number, label: string) => void;
}): Promise<Blob> {
  const { beats, scene, audioMap, includeKoreanSubtitles = true, onProgress } = params;

  await preloadStyleImages();
  onProgress?.(5, 'Preparing 1280×720 cinema canvas...');

  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D rendering context.');
  }

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const dest = audioCtx.createMediaStreamDestination();

  // Decode all beat audio buffers first
  const beatDurations: number[] = [];
  const decodedBuffers: Array<AudioBuffer | null> = [];

  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    const nominalDuration = beat.endSec - beat.startSec;
    const audioData = audioMap[beat.id];
    if (audioData?.audioBase64) {
      const buf = await decodeAudioBase64(audioCtx, audioData.audioBase64);
      decodedBuffers.push(buf);
      beatDurations.push(Math.max(nominalDuration, buf.duration + 0.35));
    } else {
      decodedBuffers.push(null);
      beatDurations.push(nominalDuration);
    }
  }

  const totalDuration = beatDurations.reduce((a, b) => a + b, 0);

  // Combine canvas video stream + Web Audio stream
  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('Video recording failed.'));
    };
  });

  // Schedule all 4 beat voice clips onto the MediaStreamDestination
  const startAudioTime = audioCtx.currentTime + 0.15;
  let offsetAcc = 0;
  const audioWindows: Array<{ start: number; end: number }> = [];

  for (let i = 0; i < beats.length; i++) {
    const buf = decodedBuffers[i];
    const dur = beatDurations[i];
    if (buf) {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(dest);
      src.start(startAudioTime + offsetAcc);
      audioWindows.push({ start: offsetAcc, end: offsetAcc + buf.duration });
    } else {
      audioWindows.push({ start: offsetAcc, end: offsetAcc + dur * 0.8 });
    }
    offsetAcc += dur;
  }

  recorder.start(250);
  const startWallTime = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsedSec = (performance.now() - startWallTime) / 1000;
      if (elapsedSec >= totalDuration) {
        resolve();
        return;
      }

      // Find active beat
      let acc = 0;
      let activeIdx = beats.length - 1;
      let elapsedInBeat = 0;
      for (let i = 0; i < beats.length; i++) {
        if (elapsedSec < acc + beatDurations[i]) {
          activeIdx = i;
          elapsedInBeat = elapsedSec - acc;
          break;
        }
        acc += beatDurations[i];
      }

      const win = audioWindows[activeIdx];
      const isSpeaking = elapsedSec >= win.start && elapsedSec <= win.end;

      renderSceneFrame({
        ctx,
        width,
        height,
        scene,
        beat: beats[activeIdx],
        beatIndex: activeIdx,
        elapsedInBeat,
        beatDuration: beatDurations[activeIdx],
        isSpeaking,
        showEndCredit: true,
        reserveKoreanSpace: includeKoreanSubtitles,
        renderKoreanOnCanvas: includeKoreanSubtitles,
      });

      const pct = Math.min(98, Math.round((elapsedSec / totalDuration) * 90) + 8);
      onProgress?.(pct, `Rendering Beat ${activeIdx + 1} of 4 (${Math.round(elapsedSec)}s / ${Math.round(totalDuration)}s)`);

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });

  recorder.stop();
  const blob = await recordingFinished;
  await audioCtx.close();
  onProgress?.(100, 'Video ready to save');
  return blob;
}
