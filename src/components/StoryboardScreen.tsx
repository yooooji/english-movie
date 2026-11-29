import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  RefreshCw,
  Save,
} from 'lucide-react';
import type { BeatItem, ExpressionItem, SceneConfig } from '../types';
import {
  expressionAppearsInText,
  findMissingExpressions,
  formatTwoLineSubtitle,
  getTotalWordCount,
  splitHighlightSegments,
} from '../utils/expressions';

interface StoryboardScreenProps {
  beats: BeatItem[];
  expressions: ExpressionItem[];
  scene: SceneConfig;
  onUpdateBeat: (index: number, updated: BeatItem) => void;
  onRegenerateBeat: (index: number) => Promise<void>;
  regeneratingIndex: number | null;
  onBack: () => void;
  onNext: () => void;
  errorMessage: string | null;
}

export const StoryboardScreen: React.FC<StoryboardScreenProps> = ({
  beats,
  expressions,
  scene,
  onUpdateBeat,
  onRegenerateBeat,
  regeneratingIndex,
  onBack,
  onNext,
  errorMessage,
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftBeat, setDraftBeat] = useState<BeatItem | null>(null);

  const totalWords = getTotalWordCount(beats);
  const wordCountOk = totalWords >= 60 && totalWords <= 70;
  const missingExpressions = findMissingExpressions(expressions, beats);
  const combinedText = beats.map((b) => `${b.englishLines} ${b.subtitles}`).join(' ');

  const startEdit = (idx: number) => {
    setEditingIndex(idx);
    setDraftBeat({ ...beats[idx] });
  };

  const saveEdit = (idx: number) => {
    if (draftBeat) {
      const cleanedLine = draftBeat.englishLines.trim();
      const cleanedSub = draftBeat.subtitles.trim() || cleanedLine;
      onUpdateBeat(idx, {
        ...draftBeat,
        englishLines: cleanedLine,
        subtitles: cleanedSub,
      });
    }
    setEditingIndex(null);
    setDraftBeat(null);
  };

  return (
    <section className="space-y-8" aria-labelledby="storyboard-heading">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6E3DC] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#2D6A5B]">Step 3 of 5 · 4-Beat Storyboard</p>
          <h1 id="storyboard-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2421]">
            Review or edit your 30-second script
          </h1>
          <p className="text-base sm:text-lg text-[#545E58] leading-relaxed">
            Every movie expression is highlighted below. Edit any beat directly or regenerate one beat at a time.
          </p>
        </div>
      </div>

      {/* Script Metrics & Expression Checklist */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {wordCountOk ? (
              <CheckCircle2 className="w-5 h-5 text-[#2D6A5B] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
            )}
            <p className="text-base font-semibold text-[#1E2421]">
              Total Spoken Script:{' '}
              <span className="font-mono-num">
                {totalWords} words
              </span>{' '}
              <span className="text-[#545E58] font-normal">(Target: 60–70 words)</span>
            </p>
          </div>

          <p className="text-base font-medium text-[#545E58]">
            Expressions included:{' '}
            <span className="font-mono-num font-semibold text-[#1E2421]">
              {expressions.length - missingExpressions.length} / {expressions.length}
            </span>
          </p>
        </div>

        <div className="h-px bg-[#ECEAE2]" />

        {/* Unboxed clean expression coverage list */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {expressions.map((exp) => {
            const used = expressionAppearsInText(exp.expression, combinedText);
            return (
              <span
                key={exp.id}
                className={`inline-flex items-center gap-1.5 font-medium ${
                  used ? 'text-[#215144]' : 'text-[#B45309]'
                }`}
              >
                {used ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A5B]" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                )}
                <span>{exp.expression}</span>
                <span className="text-[#78827B]">({exp.movie})</span>
              </span>
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] p-4 text-[#991B1B] text-base">
          {errorMessage}
        </div>
      )}

      {/* 4 Beat Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {beats.map((beat, idx) => {
          const isEditing = editingIndex === idx && draftBeat !== null;
          const isRegenerating = regeneratingIndex === idx;
          const segments = splitHighlightSegments(beat.englishLines, expressions);
          const subPreviewLines = formatTwoLineSubtitle(beat.subtitles || beat.englishLines, 42);

          return (
            <article
              key={beat.id}
              className="bg-white border border-[#E6E3DC] rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                {/* Beat Header (clean unboxed metadata with · separators) */}
                <div className="flex items-center justify-between gap-3 border-b border-[#ECEAE2] pb-3.5">
                  <div className="flex items-center gap-2 text-base font-bold text-[#1E2421]">
                    <span className="font-mono-num text-[#2D6A5B]">{beat.timeRange}</span>
                    <span aria-hidden="true" className="text-[#B6BEB8]">·</span>
                    <span>{beat.label}</span>
                    <span aria-hidden="true" className="text-[#B6BEB8]">·</span>
                    <span className="text-[#545E58] font-medium">{beat.speaker}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => saveEdit(idx)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#2D6A5B] text-white text-sm font-semibold hover:bg-[#235448] transition-colors cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Save
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(idx)}
                          disabled={isRegenerating}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] text-sm font-medium hover:bg-[#F2EFE8] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegenerateBeat(idx)}
                          disabled={regeneratingIndex !== null}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8D4CA] bg-white text-[#2D6A5B] text-sm font-semibold hover:bg-[#EEF5EF] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {isRegenerating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <RefreshCw className="w-4 h-4" />
                          )}
                          Regenerate
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing && draftBeat ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-sm font-semibold text-[#545E58]">Speaker</span>
                        <select
                          value={draftBeat.speakerId}
                          onChange={(e) => {
                            const sid = e.target.value as 'char1' | 'char2' | 'both';
                            const sname =
                              sid === 'char2'
                                ? scene.char2.name
                                : sid === 'both'
                                  ? `${scene.char1.name} & ${scene.char2.name}`
                                  : scene.char1.name;
                            setDraftBeat({ ...draftBeat, speakerId: sid, speaker: sname });
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6]"
                        >
                          <option value="char1">{scene.char1.name}</option>
                          <option value="char2">{scene.char2.name}</option>
                          <option value="both">
                            {scene.char1.name} &amp; {scene.char2.name}
                          </option>
                        </select>
                      </label>

                      <label className="block space-y-1">
                        <span className="text-sm font-semibold text-[#545E58]">Mood / Action</span>
                        <select
                          value={draftBeat.emotion}
                          onChange={(e) =>
                            setDraftBeat({
                              ...draftBeat,
                              emotion: e.target.value as BeatItem['emotion'],
                            })
                          }
                          className="w-full min-h-[44px] px-3 py-2 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6]"
                        >
                          <option value="nervous">Nervous / Anxious</option>
                          <option value="rushed">Rushed / Apologetic</option>
                          <option value="hopeful">Calm / Bright Idea</option>
                          <option value="happy">Happy / Relieved</option>
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-sm font-semibold text-[#545E58]">Scene Description</span>
                      <textarea
                        rows={2}
                        value={draftBeat.sceneDescription}
                        onChange={(e) =>
                          setDraftBeat({ ...draftBeat, sceneDescription: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-sm font-semibold text-[#545E58]">
                        English Voice Line (also used for word-for-word subtitles)
                      </span>
                      <textarea
                        rows={2}
                        value={draftBeat.englishLines}
                        onChange={(e) =>
                          setDraftBeat({
                            ...draftBeat,
                            englishLines: e.target.value,
                            subtitles: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-sm font-semibold text-[#545E58]">
                        Korean Translation (한국어 해석 자막)
                      </span>
                      <input
                        type="text"
                        value={draftBeat.koreanSubtitles ?? ''}
                        onChange={(e) =>
                          setDraftBeat({
                            ...draftBeat,
                            koreanSubtitles: e.target.value,
                          })
                        }
                        placeholder="자연스러운 한국어 해석을 입력하세요"
                        className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6]"
                      />
                    </label>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#6E7771]">
                        Scene
                      </p>
                      <p className="text-base text-[#3D4540] leading-relaxed">
                        {beat.sceneDescription}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#6E7771]">
                        English Line
                      </p>
                      <p className="text-lg font-medium text-[#1E2421] leading-relaxed">
                        &ldquo;
                        {segments.map((seg, sIdx) =>
                          seg.highlighted ? (
                            <mark
                              key={sIdx}
                              className="bg-[#FEF3C7] text-[#92400E] font-bold px-1 rounded underline decoration-[#D97706] decoration-2 underline-offset-4"
                            >
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={sIdx}>{seg.text}</span>
                          )
                        )}
                        &rdquo;
                      </p>
                    </div>

                    {/* Subtitle Preview Strip */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#6E7771]">
                        Subtitle Preview (English + 한국어 해석)
                      </p>
                      <div className="rounded-xl bg-[#202623] px-4 py-3 text-center space-y-1">
                        {subPreviewLines.map((line, lIdx) => (
                          <p
                            key={lIdx}
                            className="text-sm sm:text-base font-bold text-white leading-snug"
                          >
                            {line}
                          </p>
                        ))}
                        {beat.koreanSubtitles && (
                          <p className="text-xs sm:text-sm font-medium text-[#FDE68A] leading-snug">
                            {beat.koreanSubtitles}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Footer source movie attribution */}
              <div className="text-sm text-[#545E58] pt-2 border-t border-[#F0EDE5] flex items-center justify-between gap-2">
                <span>
                  {beat.sourceMovies.length > 0
                    ? `Movies: ${beat.sourceMovies.join(' / ')}`
                    : 'Natural transition'}
                </span>
                <span className="font-mono-num text-xs text-[#78827B]">
                  {beat.englishLines.trim().split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Scene &amp; Style
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center justify-center gap-2 min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-white text-lg font-semibold hover:bg-[#235448] transition-colors cursor-pointer"
        >
          Create Voice &amp; 30s Video
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
