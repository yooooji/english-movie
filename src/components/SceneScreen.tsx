import React from 'react';
import { ArrowLeft, Check, Film, Loader2, Sparkles } from 'lucide-react';
import type { CharacterConfig, SceneConfig, VisualStyle, VoiceName } from '../types';
import {
  OUTFIT_PALETTES,
  PLACE_PRESETS,
  SITUATION_PRESETS,
  STYLE_OPTIONS,
} from '../utils/expressions';
import { CharacterPreview } from './CharacterPreview';

interface SceneScreenProps {
  scene: SceneConfig;
  onChange: (next: SceneConfig) => void;
  onBack: () => void;
  onGenerateStoryboard: () => void;
  isGenerating: boolean;
  errorMessage: string | null;
}

const VOICES: VoiceName[] = ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'];

export const SceneScreen: React.FC<SceneScreenProps> = ({
  scene,
  onChange,
  onBack,
  onGenerateStoryboard,
  isGenerating,
  errorMessage,
}) => {
  const updateChar = (key: 'char1' | 'char2', patch: Partial<CharacterConfig>) => {
    onChange({
      ...scene,
      [key]: { ...scene[key], ...patch },
    });
  };

  return (
    <section className="space-y-8" aria-labelledby="scene-heading">
      <div className="space-y-2 border-b border-[#E6E3DC] pb-6">
        <p className="text-sm font-medium text-[#2D6A5B]">Step 2 of 5 · Scene & Visual Style</p>
        <h1 id="scene-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2421]">
          Set the place, characters, and animation style
        </h1>
        <p className="text-base sm:text-lg text-[#545E58] leading-relaxed">
          Your characters keep the exact same outfits and colors across all 4 beats of the film.
        </p>
      </div>

      {/* Two-column desktop layout: Place/Situation + Characters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Place & Situation */}
        <div className="lg:col-span-6 space-y-6 bg-white border border-[#E6E3DC] rounded-2xl p-6">
          <div className="space-y-3">
            <label className="block space-y-2">
              <span className="text-base font-bold text-[#1E2421] block">Place</span>
              <input
                type="text"
                value={scene.place}
                onChange={(e) => onChange({ ...scene, place: e.target.value })}
                placeholder="Where does your 30-second scene happen?"
                className="w-full min-h-[48px] px-4 py-3 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] focus:bg-white focus:border-[#2D6A5B] focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {PLACE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange({ ...scene, place: preset })}
                  className={`min-h-[40px] px-3.5 py-2 text-sm rounded-lg border transition-colors cursor-pointer ${
                    scene.place === preset
                      ? 'bg-[#2D6A5B] text-white border-[#2D6A5B]'
                      : 'bg-[#FAF9F6] text-[#545E58] border-[#E2DFD7] hover:text-[#1E2421]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-[#ECEAE2]" />

          <div className="space-y-3">
            <label className="block space-y-2">
              <span className="text-base font-bold text-[#1E2421] block">Situation</span>
              <textarea
                rows={3}
                value={scene.situation}
                onChange={(e) => onChange({ ...scene, situation: e.target.value })}
                placeholder="Describe the 30-second conflict and turn..."
                className="w-full px-4 py-3 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] focus:bg-white focus:border-[#2D6A5B] focus:outline-none leading-relaxed"
              />
            </label>
            <div className="flex flex-col gap-2">
              {SITUATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange({ ...scene, situation: preset })}
                  className={`min-h-[44px] px-3.5 py-2.5 text-left text-sm rounded-lg border transition-colors cursor-pointer ${
                    scene.situation === preset
                      ? 'bg-[#EEF5EF] text-[#1E2421] border-[#2D6A5B] font-medium'
                      : 'bg-[#FAF9F6] text-[#545E58] border-[#E2DFD7] hover:text-[#1E2421]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Consistent Characters */}
        <div className="lg:col-span-6 space-y-5 bg-white border border-[#E6E3DC] rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1E2421]">Characters & Consistent Outfits</h2>
            <span className="text-sm text-[#545E58]">Locked across all 4 beats</span>
          </div>

          <CharacterPreview char1={scene.char1} char2={scene.char2} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
            {(['char1', 'char2'] as const).map((key, idx) => {
              const char = scene[key];
              return (
                <div key={key} className="space-y-3 p-4 rounded-xl bg-[#FAF9F6] border border-[#EAE7DF]">
                  <label className="block space-y-1">
                    <span className="text-sm font-semibold text-[#545E58]">
                      Character {idx + 1} Name
                    </span>
                    <input
                      type="text"
                      value={char.name}
                      onChange={(e) => updateChar(key, { name: e.target.value })}
                      className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-lg border border-[#D8D4CA] bg-white text-[#1E2421] focus:border-[#2D6A5B] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-sm font-semibold text-[#545E58]">English Voice</span>
                    <select
                      value={char.voice}
                      onChange={(e) => updateChar(key, { voice: e.target.value as VoiceName })}
                      className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-lg border border-[#D8D4CA] bg-white text-[#1E2421] focus:border-[#2D6A5B] focus:outline-none"
                    >
                      {VOICES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-sm font-semibold text-[#545E58] block">Outfit Palette</span>
                    <div className="flex flex-wrap gap-2">
                      {OUTFIT_PALETTES.map((pal) => {
                        const isSelected = char.topColor === pal.top;
                        return (
                          <button
                            key={pal.label}
                            type="button"
                            title={pal.label}
                            aria-label={`${char.name} outfit ${pal.label}`}
                            onClick={() =>
                              updateChar(key, { topColor: pal.top, bottomColor: pal.bottom })
                            }
                            className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-transform cursor-pointer ${
                              isSelected
                                ? 'border-[#1E2421] scale-105'
                                : 'border-transparent hover:scale-105'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${pal.top} 55%, ${pal.bottom} 55%)`,
                            }}
                          >
                            {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Visual Style Menu */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1E2421]">Choose Visual Style</h2>
          <span className="text-sm text-[#545E58]">Applied to every beat</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STYLE_OPTIONS.map((styleOpt) => {
            const active = scene.style === styleOpt.id;
            return (
              <button
                key={styleOpt.id}
                type="button"
                onClick={() => onChange({ ...scene, style: styleOpt.id as VisualStyle })}
                className={`text-left rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-white flex flex-col ${
                  active
                    ? 'border-[#2D6A5B] ring-2 ring-[#2D6A5B]/20'
                    : 'border-[#E6E3DC] hover:border-[#BFC6BE]'
                }`}
              >
                <div className="aspect-video w-full bg-[#E8EBE6] relative overflow-hidden">
                  <img
                    src={styleOpt.imagePath}
                    alt={`${styleOpt.title} style preview`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {active && (
                    <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#2D6A5B] text-white flex items-center justify-center shadow">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#1E2421]">{styleOpt.title}</h3>
                  </div>
                  <p className="text-sm font-medium text-[#2D6A5B]">{styleOpt.subtitle}</p>
                  <p className="text-sm text-[#545E58] leading-snug pt-1">{styleOpt.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] p-4 text-[#991B1B] text-base">
          {errorMessage}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Expressions
        </button>

        <button
          type="button"
          onClick={onGenerateStoryboard}
          disabled={isGenerating || !scene.place.trim() || !scene.situation.trim()}
          className="inline-flex items-center justify-center gap-2.5 min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-white text-lg font-semibold hover:bg-[#235448] disabled:bg-[#9FB7AF] transition-colors cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Writing 30s Storyboard...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Generate 4-Beat Storyboard
            </>
          )}
        </button>
      </div>
    </section>
  );
};
