import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HelpCircle, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { BeatAudioData, BeatItem, SceneConfig } from '../types';
import { preloadStyleImages, renderSceneFrame } from '../canvas/sceneRenderer';
import { decodeAudioBase64 } from '../utils/videoExporter';

interface CinemaPlayerProps {
  beats: BeatItem[];
  scene: SceneConfig;
  audioMap: Record<string, BeatAudioData>;
  selectedBeatIndex: number | null; // null = play full 30s sequence
  showEndCredit?: boolean;
  onActiveBeatChange?: (beatIndex: number) => void;
  showKorean?: boolean;
  onToggleKorean?: () => void;
  onEnded?: () => void;
  onOpenQuiz?: () => void;
}

export const CinemaPlayer: React.FC<CinemaPlayerProps> = ({
  beats,
  scene,
  audioMap,
  selectedBeatIndex,
  showEndCredit = false,
  onActiveBeatChange,
  showKorean: controlledShowKorean,
  onToggleKorean,
  onEnded,
  onOpenQuiz,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentBeatIdx, setCurrentBeatIdx] = useState(selectedBeatIndex ?? 0);
  const [imagesReady, setImagesReady] = useState(false);
  const [internalShowKorean, setInternalShowKorean] = useState(true);

  const isKoreanVisible = controlledShowKorean ?? internalShowKorean;
  const showKoreanRef = useRef(isKoreanVisible);
  showKoreanRef.current = isKoreanVisible;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  const handleToggleKorean = () => {
    if (onToggleKorean) {
      onToggleKorean();
    } else {
      setInternalShowKorean((prev) => !prev);
    }
  };

  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef<number>(0);
  const playOffsetRef = useRef<number>(0);
  const lastSpokenBeatRef = useRef<number>(-1);
  const decodedCacheRef = useRef<Map<string, AudioBuffer>>(new Map());

  // Compute beat durations (never clip TTS audio)
  const beatDurations = beats.map((b) => {
    const nominal = b.endSec - b.startSec;
    const audio = audioMap[b.id];
    if (audio && audio.durationSec > 0) {
      return Math.max(nominal, audio.durationSec + 0.35);
    }
    return nominal;
  });

  const activeSequenceIndices =
    selectedBeatIndex !== null ? [selectedBeatIndex] : [0, 1, 2, 3];

  const totalSequenceDuration = activeSequenceIndices.reduce(
    (sum, idx) => sum + (beatDurations[idx] ?? 7.5),
    0
  );

  useEffect(() => {
    preloadStyleImages().then(() => setImagesReady(true));
  }, []);

  const stopAudio = useCallback(() => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // Ignore already stopped
      }
      activeSourceRef.current = null;
    }
    lastSpokenBeatRef.current = -1;
  }, []);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopAudio();
    setIsPlaying(false);
  }, [stopAudio]);

  // Reset when beat filter changes
  useEffect(() => {
    stopPlayback();
    setCurrentTime(0);
    playOffsetRef.current = 0;
    setCurrentBeatIdx(selectedBeatIndex ?? 0);
  }, [selectedBeatIndex, stopPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, [stopPlayback]);

  const getBeatAtTime = useCallback(
    (t: number): { beatIdx: number; elapsedInBeat: number; beatDuration: number } => {
      let acc = 0;
      for (const idx of activeSequenceIndices) {
        const dur = beatDurations[idx] ?? 7.5;
        if (t <= acc + dur || idx === activeSequenceIndices[activeSequenceIndices.length - 1]) {
          return {
            beatIdx: idx,
            elapsedInBeat: Math.max(0, Math.min(dur, t - acc)),
            beatDuration: dur,
          };
        }
        acc += dur;
      }
      const fallbackIdx = activeSequenceIndices[0] ?? 0;
      return {
        beatIdx: fallbackIdx,
        elapsedInBeat: 0,
        beatDuration: beatDurations[fallbackIdx] ?? 7.5,
      };
    },
    [activeSequenceIndices, beatDurations]
  );

  // Render static/idle frame whenever paused or Korean toggle changes
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { beatIdx, elapsedInBeat, beatDuration } = getBeatAtTime(currentTime);
    const beat = beats[beatIdx] ?? beats[0];
    if (!beat) return;

    renderSceneFrame({
      ctx,
      width: canvas.width,
      height: canvas.height,
      scene,
      beat,
      beatIndex: beatIdx,
      elapsedInBeat,
      beatDuration,
      isSpeaking: false,
      showEndCredit,
      reserveKoreanSpace: isKoreanVisible,
      renderEnglishOnCanvas: false,
      renderKoreanOnCanvas: false,
    });
  }, [
    isPlaying,
    currentTime,
    beats,
    scene,
    imagesReady,
    getBeatAtTime,
    showEndCredit,
    isKoreanVisible,
  ]);

  const playBeatAudio = useCallback(
    async (beatIdx: number, offsetSec: number) => {
      const beat = beats[beatIdx];
      if (!beat) return;
      const audioData = audioMap[beat.id];
      if (!audioData?.audioBase64) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      stopAudio();
      lastSpokenBeatRef.current = beatIdx;

      const cacheKey = `${beat.id}:${audioData.audioBase64.slice(0, 32)}`;
      let buffer = decodedCacheRef.current.get(cacheKey);
      if (!buffer) {
        buffer = await decodeAudioBase64(ctx, audioData.audioBase64);
        decodedCacheRef.current.set(cacheKey, buffer);
      }

      if (offsetSec >= buffer.duration) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0, offsetSec);
      activeSourceRef.current = source;
    },
    [audioMap, beats, stopAudio]
  );

  const startPlayback = async (fromTime = currentTime) => {
    const startFrom = fromTime >= totalSequenceDuration - 0.08 ? 0 : fromTime;
    playOffsetRef.current = startFrom;
    playStartWallRef.current = performance.now();
    lastSpokenBeatRef.current = -1;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    setIsPlaying(true);

    const { beatIdx, elapsedInBeat } = getBeatAtTime(startFrom);
    setCurrentBeatIdx(beatIdx);
    onActiveBeatChange?.(beatIdx);
    playBeatAudio(beatIdx, elapsedInBeat);

    const tick = () => {
      const elapsed = playOffsetRef.current + (performance.now() - playStartWallRef.current) / 1000;
      if (elapsed >= totalSequenceDuration) {
        setCurrentTime(totalSequenceDuration);
        stopPlayback();
        if (selectedBeatIndex === null) {
          onEndedRef.current?.();
        }
        return;
      }

      setCurrentTime(elapsed);
      const { beatIdx: activeIdx, elapsedInBeat: beatElapsed, beatDuration } = getBeatAtTime(elapsed);

      if (activeIdx !== lastSpokenBeatRef.current) {
        setCurrentBeatIdx(activeIdx);
        onActiveBeatChange?.(activeIdx);
        playBeatAudio(activeIdx, beatElapsed);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const beat = beats[activeIdx];
      if (canvas && ctx && beat) {
        const audioData = audioMap[beat.id];
        const voiceDur = audioData?.durationSec ? audioData.durationSec : beatDuration * 0.85;
        const isSpeaking = beatElapsed <= voiceDur;

        renderSceneFrame({
          ctx,
          width: canvas.width,
          height: canvas.height,
          scene,
          beat,
          beatIndex: activeIdx,
          elapsedInBeat: beatElapsed,
          beatDuration,
          isSpeaking,
          showEndCredit,
          reserveKoreanSpace: showKoreanRef.current,
          renderEnglishOnCanvas: false,
          renderKoreanOnCanvas: false,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      playOffsetRef.current = currentTime;
      stopPlayback();
    } else {
      startPlayback(currentTime);
    }
  };

  const handleRestart = () => {
    stopPlayback();
    setCurrentTime(0);
    playOffsetRef.current = 0;
    startPlayback(0);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    const wasPlaying = isPlaying;
    stopPlayback();
    setCurrentTime(nextTime);
    playOffsetRef.current = nextTime;
    const { beatIdx } = getBeatAtTime(nextTime);
    setCurrentBeatIdx(beatIdx);
    onActiveBeatChange?.(beatIdx);
    if (wasPlaying) {
      startPlayback(nextTime);
    }
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.round(sec));
    return `0:${String(s).padStart(2, '0')}`;
  };

  const activeBeat = beats[currentBeatIdx] ?? beats[0];
  const { elapsedInBeat: curBeatElapsed, beatDuration: curBeatDuration } = getBeatAtTime(currentTime);
  const showingEndCreditOverlay =
    showEndCredit &&
    currentBeatIdx === 3 &&
    curBeatElapsed / Math.max(curBeatDuration, 0.1) > 0.72;

  const englishText = (activeBeat?.subtitles || activeBeat?.englishLines || '').trim();
  const koreanText = (activeBeat?.koreanSubtitles || '').trim();

  return (
    <div className="space-y-4">
      <div className="relative rounded-2xl overflow-hidden bg-[#1E2421] border border-[#D8D4CA] shadow-sm">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="w-full aspect-video block"
        />

        {/* Subtle Top-Left Beat Indicator */}
        {activeBeat && (
          <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/55 backdrop-blur-sm text-white text-xs sm:text-sm font-medium flex items-center gap-2 pointer-events-none">
            <span className="font-mono-num font-semibold">{activeBeat.timeRange}</span>
            <span aria-hidden="true">·</span>
            <span>{activeBeat.label}</span>
          </div>
        )}

        {/* Unified English + Korean Bottom Subtitle Box (100% visible, multi-line wrap, never clipped) */}
        {!showingEndCreditOverlay && (englishText || koreanText) && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-x-0 bottom-2 sm:bottom-4 flex justify-center"
          >
            <div className="max-w-[90%] w-auto h-auto mx-auto flex flex-col items-center gap-1 text-center">
              {englishText && (
                <p
                  className="w-auto max-w-full h-auto whitespace-normal break-words [overflow-wrap:break-word] font-bold text-white leading-snug px-3 py-1 rounded-lg bg-black/50 backdrop-blur-[2px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                  style={{ fontSize: 'clamp(14px, 2.2vw, 24px)' }}
                >
                  {englishText}
                </p>
              )}
              {koreanText && (
                <p
                  className={`w-auto max-w-full h-auto whitespace-normal break-words [overflow-wrap:break-word] font-medium text-[#FDE68A] leading-snug px-2.5 py-0.5 sm:py-1 rounded-lg bg-black/60 backdrop-blur-[2px] drop-shadow-sm transition-opacity duration-200 ${
                    isKoreanVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ fontSize: 'clamp(12px, 1.75vw, 19px)' }}
                >
                  {koreanText}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Player Controls */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <span className="font-mono-num text-sm font-semibold text-[#1E2421] w-11">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={totalSequenceDuration}
            step={0.05}
            value={Math.min(currentTime, totalSequenceDuration)}
            onChange={handleScrub}
            aria-label="Video playback timeline"
            className="flex-1 h-2.5 accent-[#2D6A5B] cursor-pointer"
          />
          <span className="font-mono-num text-sm text-[#545E58] w-11 text-right">
            {formatTime(totalSequenceDuration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 sm:px-6 py-2.5 rounded-xl bg-[#2D6A5B] text-white text-base font-semibold hover:bg-[#235448] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-5 h-5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  {selectedBeatIndex !== null
                    ? `Play Beat ${selectedBeatIndex + 1}`
                    : 'Play Full 30s Cut'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] text-base font-medium hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restart
            </button>

            {/* Clean Pill-Shaped Korean Translation Toggle Button */}
            <button
              type="button"
              role="switch"
              aria-checked={isKoreanVisible}
              onClick={handleToggleKorean}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isKoreanVisible
                  ? 'bg-[#2D6A5B] text-white border-[#2D6A5B]'
                  : 'bg-[#FAF9F6] text-[#545E58] border-[#D8D4CA] hover:text-[#1E2421]'
              }`}
            >
              <span>한국어 해석</span>
              <span className="font-mono-num text-xs opacity-90">
                {isKoreanVisible ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onOpenQuiz && (
              <button
                type="button"
                onClick={onOpenQuiz}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#2D6A5B] bg-[#EEF5EF] text-[#215144] text-sm sm:text-base font-semibold hover:bg-[#DFECE1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#2D6A5B]" />
                퀴즈 풀기 (Take Quiz)
              </button>
            )}

            <div className="flex items-center gap-2 text-sm text-[#545E58]">
              <Volume2 className="w-4 h-4 text-[#2D6A5B] shrink-0" />
              <span>
                {Object.keys(audioMap).length === beats.length
                  ? 'English voice & subtitles synced'
                  : 'Generating English voice...'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
