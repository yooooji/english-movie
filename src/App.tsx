import React, { useState, useCallback } from 'react';
import type {
  AppStep,
  BeatAudioData,
  BeatItem,
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
} from './types';
import {
  DEFAULT_EXPRESSIONS,
  DEFAULT_SCENE,
  validateExpressions,
} from './utils/expressions';
import { decodeAudioBase64 } from './utils/videoExporter';
import { InputScreen } from './components/InputScreen';
import { SceneScreen } from './components/SceneScreen';
import { StoryboardScreen } from './components/StoryboardScreen';
import { VideoScreen } from './components/VideoScreen';
import { FinalScreen } from './components/FinalScreen';
import { QuizModal } from './components/QuizModal';

const STEPS: Array<{ id: AppStep; label: string; shortLabel: string }> = [
  { id: 'input', label: '1. Expressions', shortLabel: '1. Words' },
  { id: 'scene', label: '2. Scene', shortLabel: '2. Scene' },
  { id: 'storyboard', label: '3. Storyboard', shortLabel: '3. Script' },
  { id: 'video', label: '4. Video', shortLabel: '4. Video' },
  { id: 'final', label: '5. Final', shortLabel: '5. Final' },
];

export default function App() {
  const [step, setStep] = useState<AppStep>('input');
  const [expressions, setExpressions] = useState<ExpressionItem[]>(() =>
    DEFAULT_EXPRESSIONS.map((item) => ({ ...item }))
  );
  const [scene, setScene] = useState<SceneConfig>(() => ({
    ...DEFAULT_SCENE,
    char1: { ...DEFAULT_SCENE.char1 },
    char2: { ...DEFAULT_SCENE.char2 },
  }));
  const [beats, setBeats] = useState<BeatItem[]>([]);
  const [audioMap, setAudioMap] = useState<Record<string, BeatAudioData>>({});

  const [isGeneratingStoryboard, setIsGeneratingStoryboard] = useState(false);
  const [storyboardError, setStoryboardError] = useState<string | null>(null);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);

  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioProgressLabel, setAudioProgressLabel] = useState('');
  const [audioError, setAudioError] = useState<string | null>(null);

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [isQuizOpen, setIsQuizOpen] = useState(false);

  const validExprs = validateExpressions(expressions).validItems;

  const generateQuiz = useCallback(
    async (targetBeats: BeatItem[], targetExpressions: ExpressionItem[]) => {
      if (targetBeats.length === 0) return;
      setIsLoadingQuiz(true);
      setQuizError(null);
      try {
        const resp = await fetch('/api/quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            beats: targetBeats,
            expressions: targetExpressions,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || '퀴즈를 생성하지 못했습니다.');
        }
        setQuizQuestions(data.questions ?? []);
      } catch (err) {
        setQuizError(
          err instanceof Error ? err.message : '퀴즈를 불러오는 중 오류가 발생했습니다.'
        );
      } finally {
        setIsLoadingQuiz(false);
      }
    },
    []
  );

  const handleOpenQuiz = useCallback(() => {
    setIsQuizOpen(true);
    if (quizQuestions.length === 0 && !isLoadingQuiz) {
      generateQuiz(beats, validExprs);
    }
  }, [quizQuestions.length, isLoadingQuiz, generateQuiz, beats, validExprs]);

  const handleGenerateStoryboard = async () => {
    setIsGeneratingStoryboard(true);
    setStoryboardError(null);
    try {
      const resp = await fetch('/api/storyboard/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expressions: validExprs, scene }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate storyboard');
      }
      setBeats(data.beats);
      setAudioMap({}); // Clear stale audio on new script
      setQuizQuestions([]); // Clear stale quiz on new script
      setStep('storyboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStoryboardError(
        err instanceof Error ? err.message : 'Could not generate storyboard.'
      );
    } finally {
      setIsGeneratingStoryboard(false);
    }
  };

  const handleRegenerateBeat = async (index: number) => {
    setRegeneratingIndex(index);
    setStoryboardError(null);
    try {
      const resp = await fetch('/api/storyboard/regenerate-beat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beatIndex: index,
          beats,
          expressions: validExprs,
          scene,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to regenerate beat');
      }
      const nextBeats = beats.map((b, i) => (i === index ? data.beat : b));
      setBeats(nextBeats);
      setQuizQuestions([]);
      setAudioMap((prev) => {
        const copy = { ...prev };
        if (nextBeats[index]) delete copy[nextBeats[index].id];
        return copy;
      });
    } catch (err) {
      setStoryboardError(
        err instanceof Error ? err.message : 'Could not regenerate beat.'
      );
    } finally {
      setRegeneratingIndex(null);
    }
  };

  const handleUpdateBeat = (index: number, updated: BeatItem) => {
    setBeats((prev) => prev.map((b, i) => (i === index ? updated : b)));
    setQuizQuestions([]);
    setAudioMap((prev) => {
      const copy = { ...prev };
      delete copy[updated.id];
      return copy;
    });
  };

  const generateAudioForBeats = useCallback(
    async (targetBeats: BeatItem[], forceRegenerate = false) => {
      if (targetBeats.length === 0) return;
      setIsGeneratingAudio(true);
      setAudioError(null);

      const tempAudioCtx = new AudioContext();
      try {
        const nextMap: Record<string, BeatAudioData> = forceRegenerate ? {} : { ...audioMap };

        for (let i = 0; i < targetBeats.length; i++) {
          const beat = targetBeats[i];
          if (!forceRegenerate && nextMap[beat.id]?.audioBase64) {
            continue;
          }

          setAudioProgressLabel(
            `Recording English voice for Beat ${i + 1} of ${targetBeats.length} (${beat.speaker})...`
          );

          const voiceName =
            beat.speakerId === 'char2' ? scene.char2.voice : scene.char1.voice;

          const resp = await fetch('/api/tts/beat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: beat.englishLines,
              voiceName,
              emotion: beat.emotion,
            }),
          });

          const data = await resp.json();
          if (!resp.ok) {
            throw new Error(data.error || `Failed to generate voice for Beat ${i + 1}`);
          }

          const decoded = await decodeAudioBase64(tempAudioCtx, data.audioBase64);
          nextMap[beat.id] = {
            beatId: beat.id,
            audioBase64: data.audioBase64,
            mimeType: data.mimeType || 'audio/wav',
            durationSec: decoded.duration,
          };

          setAudioMap({ ...nextMap });
        }
      } catch (err) {
        setAudioError(
          err instanceof Error ? err.message : 'Failed to synthesize English voiceover.'
        );
      } finally {
        await tempAudioCtx.close().catch(() => undefined);
        setIsGeneratingAudio(false);
        setAudioProgressLabel('');
      }
    },
    [audioMap, scene.char1.voice, scene.char2.voice]
  );

  const handleGoToVideo = () => {
    setStep('video');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const missingAny = beats.some((b) => !audioMap[b.id]?.audioBase64);
    if (missingAny) {
      generateAudioForBeats(beats, false);
    }
    // Prefetch 3-question quiz in the background so it opens immediately when video ends
    if (quizQuestions.length === 0 && !isLoadingQuiz) {
      generateQuiz(beats, validExprs);
    }
  };

  const handleStartOver = () => {
    setExpressions(DEFAULT_EXPRESSIONS.map((item) => ({ ...item })));
    setScene({
      ...DEFAULT_SCENE,
      char1: { ...DEFAULT_SCENE.char1 },
      char2: { ...DEFAULT_SCENE.char2 },
    });
    setBeats([]);
    setAudioMap({});
    setQuizQuestions([]);
    setIsQuizOpen(false);
    setStoryboardError(null);
    setAudioError(null);
    setQuizError(null);
    setStep('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const canJumpTo = (target: AppStep): boolean => {
    if (target === 'input') return true;
    if (target === 'scene') return validateExpressions(expressions).isValid;
    if (target === 'storyboard') return beats.length === 4;
    if (target === 'video') return beats.length === 4;
    if (target === 'final') return beats.length === 4 && Object.keys(audioMap).length > 0;
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#1E2421] flex flex-col">
      {/* Top Bar: Clean 3-zone layout, <= 56px mobile height */}
      <header className="sticky top-0 z-30 bg-[#F7F6F2]/92 backdrop-blur-md border-b border-[#E6E3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStep('input');
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#1E2421] whitespace-nowrap shrink-0"
          >
            My30sCut
          </a>

          <nav aria-label="Film creation steps" className="hidden md:flex items-center gap-6">
            {STEPS.map((s) => {
              const active = step === s.id;
              const enabled = canJumpTo(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!enabled}
                  onClick={() => {
                    if (s.id === 'video') {
                      handleGoToVideo();
                    } else {
                      setStep(s.id);
                    }
                  }}
                  className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#2D6A5B] text-[#2D6A5B]'
                      : enabled
                        ? 'border-transparent text-[#545E58] hover:text-[#1E2421] cursor-pointer'
                        : 'border-transparent text-[#B4BBB5] cursor-not-allowed'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleStartOver}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#D8D4CA] bg-white text-sm font-semibold text-[#1E2421] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>
        </div>

        {/* Mobile horizontal step bar */}
        <div className="md:hidden border-t border-[#EAE7DF] px-3 py-1.5 flex items-center justify-between gap-1 overflow-x-auto">
          {STEPS.map((s) => {
            const active = step === s.id;
            const enabled = canJumpTo(s.id);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!enabled}
                onClick={() => (s.id === 'video' ? handleGoToVideo() : setStep(s.id))}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2D6A5B] text-white'
                    : enabled
                      ? 'text-[#545E58]'
                      : 'text-[#B4BBB5]'
                }`}
              >
                {s.shortLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {step === 'input' && (
          <InputScreen
            expressions={expressions}
            onChange={setExpressions}
            onNext={() => {
              setStep('scene');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'scene' && (
          <SceneScreen
            scene={scene}
            onChange={setScene}
            onBack={() => setStep('input')}
            onGenerateStoryboard={handleGenerateStoryboard}
            isGenerating={isGeneratingStoryboard}
            errorMessage={storyboardError}
          />
        )}

        {step === 'storyboard' && (
          <StoryboardScreen
            beats={beats}
            expressions={validExprs}
            scene={scene}
            onUpdateBeat={handleUpdateBeat}
            onRegenerateBeat={handleRegenerateBeat}
            regeneratingIndex={regeneratingIndex}
            onBack={() => setStep('scene')}
            onNext={handleGoToVideo}
            errorMessage={storyboardError}
          />
        )}

        {step === 'video' && (
          <VideoScreen
            beats={beats}
            scene={scene}
            audioMap={audioMap}
            isGeneratingAudio={isGeneratingAudio}
            audioProgressLabel={audioProgressLabel}
            audioError={audioError}
            onGenerateAllAudio={() => generateAudioForBeats(beats, true)}
            onOpenQuiz={handleOpenQuiz}
            onBack={() => setStep('storyboard')}
            onNext={() => {
              setStep('final');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'final' && (
          <FinalScreen
            beats={beats}
            expressions={validExprs}
            scene={scene}
            audioMap={audioMap}
            onUpdateAuthor={(authorName) => setScene((prev) => ({ ...prev, authorName }))}
            onOpenQuiz={handleOpenQuiz}
            onBack={() => setStep('video')}
            onStartOver={handleStartOver}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E3DC] py-6 text-center text-sm text-[#6E7771] px-4">
        My30sCut · Made with Google AI Studio · Script by {scene.authorName.trim() || 'Yoo Jihyun'}
      </footer>

      <QuizModal
        isOpen={isQuizOpen}
        questions={quizQuestions}
        isLoading={isLoadingQuiz}
        error={quizError}
        onRetryFetch={() => generateQuiz(beats, validExprs)}
        onClose={() => setIsQuizOpen(false)}
      />
    </div>
  );
}
