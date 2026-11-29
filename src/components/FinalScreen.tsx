import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Film,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { BeatAudioData, BeatItem, ExpressionItem, SceneConfig } from '../types';
import { exportCutToWebm } from '../utils/videoExporter';
import { CinemaPlayer } from './CinemaPlayer';

interface FinalScreenProps {
  beats: BeatItem[];
  expressions: ExpressionItem[];
  scene: SceneConfig;
  audioMap: Record<string, BeatAudioData>;
  onUpdateAuthor: (name: string) => void;
  onOpenQuiz: () => void;
  onBack: () => void;
  onStartOver: () => void;
}

export const FinalScreen: React.FC<FinalScreenProps> = ({
  beats,
  expressions,
  scene,
  audioMap,
  onUpdateAuthor,
  onOpenQuiz,
  onBack,
  onStartOver,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportPercent, setExportPercent] = useState(0);
  const [exportLabel, setExportLabel] = useState('');
  const [downloadReadyUrl, setDownloadReadyUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [showKorean, setShowKorean] = useState(true);

  const author = scene.authorName.trim() || 'Yoo Jihyun';
  const creditText = `Made with Google AI Studio · Script by ${author}`;

  const handleDownloadVideo = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportPercent(2);
    setExportLabel('Preparing 30-second video export...');

    try {
      const blob = await exportCutToWebm({
        beats,
        scene,
        audioMap,
        includeKoreanSubtitles: showKorean,
        onProgress: (pct, label) => {
          setExportPercent(pct);
          setExportLabel(label);
        },
      });

      if (downloadReadyUrl) {
        URL.revokeObjectURL(downloadReadyUrl);
      }
      const url = URL.createObjectURL(blob);
      setDownloadReadyUrl(url);

      const a = document.createElement('a');
      a.href = url;
      a.download = `My30sCut-${author.replace(/\s+/g, '_')}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to export video.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadScript = () => {
    const lines = [
      'My30sCut — 30-Second English Short Film Script',
      `Place: ${scene.place}`,
      `Characters: ${scene.char1.name} & ${scene.char2.name}`,
      `Style: ${scene.style}`,
      '',
      '--- LEARNED EXPRESSIONS ---',
      ...expressions.map(
        (e, i) => `${i + 1}. ${e.expression} — ${e.koreanMeaning} (${e.movie})`
      ),
      '',
      '--- 4-BEAT STORYBOARD ---',
      ...beats.map(
        (b) =>
          `[${b.timeRange} ${b.label}] (${b.speaker})\nScene: ${b.sceneDescription}\nLine: "${b.englishLines}"\n`
      ),
      creditText,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `My30sCut-Script-${author.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-8" aria-labelledby="final-heading">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6E3DC] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#2D6A5B]">Step 5 of 5 · Final 30s Cut</p>
          <h1 id="final-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2421]">
            Your 30-second English film is ready
          </h1>
          <p className="text-base sm:text-lg text-[#545E58] leading-relaxed">
            Play your finished short film, download the video with English voice and subtitles, and review your movie expressions.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-medium hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          New Short Film
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Final Player + Credit */}
        <div className="lg:col-span-8 space-y-5">
          <CinemaPlayer
            beats={beats}
            scene={scene}
            audioMap={audioMap}
            selectedBeatIndex={null}
            showEndCredit={true}
            showKorean={showKorean}
            onToggleKorean={() => setShowKorean((prev) => !prev)}
            onEnded={onOpenQuiz}
            onOpenQuiz={onOpenQuiz}
          />

          {/* Official Credit Card */}
          <div className="bg-[#EEF2EC] border border-[#D4DFD1] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Film className="w-6 h-6 text-[#2D6A5B] shrink-0" />
              <p className="text-base sm:text-lg font-semibold text-[#1E2421]">{creditText}</p>
            </div>
            <label className="flex items-center gap-2 shrink-0">
              <span className="text-sm font-medium text-[#545E58]">Script by</span>
              <input
                type="text"
                value={scene.authorName}
                onChange={(e) => onUpdateAuthor(e.target.value)}
                placeholder="Yoo Jihyun"
                className="w-40 min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-lg border border-[#C6D1C3] bg-white text-[#1E2421] focus:border-[#2D6A5B] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Download & Vocabulary Review Panel */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1E2421]">Download &amp; Save</h2>

            <button
              type="button"
              onClick={handleDownloadVideo}
              disabled={isExporting}
              className="w-full inline-flex items-center justify-center gap-2.5 min-h-[54px] px-6 py-3.5 rounded-xl bg-[#2D6A5B] text-white text-lg font-semibold hover:bg-[#235448] disabled:bg-[#9FB7AF] transition-colors cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Rendering {exportPercent}%
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  Download 30s Video
                </>
              )}
            </button>

            {isExporting && (
              <div className="space-y-2">
                <div className="w-full h-2.5 rounded-full bg-[#ECEAE2] overflow-hidden">
                  <div
                    className="h-full bg-[#2D6A5B] transition-all"
                    style={{ width: `${exportPercent}%` }}
                  />
                </div>
                <p className="text-sm text-[#545E58]">{exportLabel}</p>
              </div>
            )}

            {downloadReadyUrl && !isExporting && (
              <div className="rounded-xl bg-[#EEF5EF] border border-[#C6DEC9] p-3.5 flex items-center justify-between gap-2 text-sm text-[#215144]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A5B]" />
                  Video file saved
                </span>
                <a
                  href={downloadReadyUrl}
                  download={`My30sCut-${author.replace(/\s+/g, '_')}.webm`}
                  className="font-semibold underline hover:text-[#1E2421]"
                >
                  Save again
                </a>
              </div>
            )}

            {exportError && (
              <p role="alert" className="text-sm text-[#991B1B] bg-[#FEF2F2] p-3 rounded-lg">
                {exportError}
              </p>
            )}

            <button
              type="button"
              onClick={handleDownloadScript}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[#545E58]" />
              Download Script &amp; Notes (.txt)
            </button>
          </div>

          {/* Learned Expressions Study Summary */}
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#1E2421]">Movie Expressions Used</h2>
            <ul className="divide-y divide-[#ECEAE2]">
              {expressions.map((exp) => (
                <li key={exp.id} className="py-3 first:pt-1 last:pb-1 space-y-0.5">
                  <p className="text-base font-bold text-[#1E2421]">{exp.expression}</p>
                  <p className="text-sm text-[#545E58]">
                    {exp.koreanMeaning}
                    <span aria-hidden="true"> · </span>
                    <span className="text-[#2D6A5B] font-medium">{exp.movie}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Back Navigation */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Video Studio
        </button>
      </div>
    </section>
  );
};
