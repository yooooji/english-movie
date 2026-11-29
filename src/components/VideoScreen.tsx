import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import type { BeatAudioData, BeatItem, SceneConfig } from '../types';
import { STYLE_OPTIONS } from '../utils/expressions';
import { CinemaPlayer } from './CinemaPlayer';

interface VideoScreenProps {
  beats: BeatItem[];
  scene: SceneConfig;
  audioMap: Record<string, BeatAudioData>;
  isGeneratingAudio: boolean;
  audioProgressLabel: string;
  audioError: string | null;
  onGenerateAllAudio: () => void;
  onOpenQuiz: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const VideoScreen: React.FC<VideoScreenProps> = ({
  beats,
  scene,
  audioMap,
  isGeneratingAudio,
  audioProgressLabel,
  audioError,
  onGenerateAllAudio,
  onOpenQuiz,
  onBack,
  onNext,
}) => {
  const [selectedBeatIndex, setSelectedBeatIndex] = useState<number | null>(null);
  const [activePlayingBeat, setActivePlayingBeat] = useState<number>(0);

  const activeStyle = STYLE_OPTIONS.find((s) => s.id === scene.style);
  const allVoicesReady = beats.every((b) => Boolean(audioMap[b.id]?.audioBase64));

  return (
    <section className="space-y-8" aria-labelledby="video-heading">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6E3DC] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#2D6A5B]">
            Step 4 of 5 · 30-Second Video Preview
          </p>
          <h1 id="video-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2421]">
            Watch your 4 animated beats in {activeStyle?.title ?? 'selected'} style
          </h1>
          <p className="text-base sm:text-lg text-[#545E58] leading-relaxed">
            Preview each beat individually or play all four beats together with natural English voice and burned-in subtitles.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateAllAudio}
          disabled={isGeneratingAudio}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-medium hover:bg-[#F2EFE8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isGeneratingAudio ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#2D6A5B]" />
          ) : (
            <RefreshCw className="w-4 h-4 text-[#2D6A5B]" />
          )}
          {isGeneratingAudio ? 'Synthesizing...' : 'Regenerate Voices'}
        </button>
      </div>

      {/* Audio Generation Status */}
      {isGeneratingAudio && (
        <div className="rounded-2xl border border-[#C6DEC9] bg-[#EEF5EF] p-5 flex items-center gap-3 text-[#215144]">
          <Loader2 className="w-5 h-5 animate-spin shrink-0 text-[#2D6A5B]" />
          <p className="text-base font-medium">{audioProgressLabel}</p>
        </div>
      )}

      {audioError && (
        <div role="alert" className="rounded-2xl border border-[#DC2626] bg-[#FEF2F2] p-5 text-[#991B1B] text-base">
          {audioError}
        </div>
      )}

      {/* Main Layout: Cinema Player + 4 Beat Clips List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <CinemaPlayer
            beats={beats}
            scene={scene}
            audioMap={audioMap}
            selectedBeatIndex={selectedBeatIndex}
            onActiveBeatChange={setActivePlayingBeat}
            onEnded={onOpenQuiz}
            onOpenQuiz={onOpenQuiz}
          />
        </div>

        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-bold text-[#1E2421]">Beat Clips</h2>
            <button
              type="button"
              onClick={() => setSelectedBeatIndex(null)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                selectedBeatIndex === null
                  ? 'bg-[#2D6A5B] text-white'
                  : 'bg-white border border-[#D8D4CA] text-[#1E2421] hover:bg-[#F2EFE8]'
              }`}
            >
              All 4 Beats (30s)
            </button>
          </div>

          <div className="space-y-3">
            {beats.map((beat, idx) => {
              const hasAudio = Boolean(audioMap[beat.id]?.audioBase64);
              const isSelected =
                selectedBeatIndex === idx ||
                (selectedBeatIndex === null && activePlayingBeat === idx);

              return (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => setSelectedBeatIndex(idx)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer bg-white space-y-1.5 ${
                    isSelected
                      ? 'border-[#2D6A5B] bg-[#F4F8F5]'
                      : 'border-[#E6E3DC] hover:border-[#C5CCC6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1E2421]">
                      <span className="font-mono-num text-[#2D6A5B]">{beat.timeRange}</span>
                      {' · '}
                      {beat.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#545E58]">
                      {hasAudio ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A5B]" />
                          Voice ready
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-[#8E958F]" />
                          Pending
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-sm text-[#545E58] line-clamp-2">{beat.englishLines}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Storyboard
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!allVoicesReady && isGeneratingAudio}
          className="inline-flex items-center justify-center gap-2 min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-white text-lg font-semibold hover:bg-[#235448] disabled:bg-[#9FB7AF] transition-colors cursor-pointer"
        >
          Finish &amp; Export Final Cut
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
