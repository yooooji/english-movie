import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { ExpressionItem } from '../types';
import { DEFAULT_EXPRESSIONS, validateExpressions } from '../utils/expressions';

interface InputScreenProps {
  expressions: ExpressionItem[];
  onChange: (items: ExpressionItem[]) => void;
  onNext: () => void;
}

export const InputScreen: React.FC<InputScreenProps> = ({
  expressions,
  onChange,
  onNext,
}) => {
  const validation = validateExpressions(expressions);

  const handleUpdate = (id: string, field: keyof ExpressionItem, value: string) => {
    onChange(
      expressions.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAdd = () => {
    onChange([
      ...expressions,
      {
        id: `exp-${Date.now()}`,
        expression: '',
        koreanMeaning: '',
        movie: '',
      },
    ]);
  };

  const handleRemove = (id: string) => {
    if (expressions.length <= 1) return;
    onChange(expressions.filter((item) => item.id !== id));
  };

  const handleLoadSample = () => {
    onChange(DEFAULT_EXPRESSIONS.map((item) => ({ ...item })));
  };

  return (
    <section className="space-y-8" aria-labelledby="input-heading">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6E3DC] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#2D6A5B]">Step 1 of 5 · Expression Notebook</p>
          <h1 id="input-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2421]">
            Collect 5 or more expressions from movies
          </h1>
          <p className="text-base sm:text-lg text-[#545E58] leading-relaxed">
            Enter each English phrase exactly as you want it spoken in your 30-second film, along with its Korean meaning and source movie.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-medium hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Load Sample 5
        </button>
      </div>

      {/* Validation Status Banner (Warning if <5 expressions or <=1 movie) */}
      {!validation.isValid ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] p-5 flex items-start gap-4 text-[#92400E]"
        >
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-[#D97706]" />
          <div className="space-y-1">
            <p className="text-base font-semibold">Please complete the requirements before continuing</p>
            <ul className="list-disc list-inside text-base space-y-1">
              {validation.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#C6DEC9] bg-[#EEF5EF] p-5 flex items-center gap-3 text-[#215144]">
          <CheckCircle2 className="w-6 h-6 shrink-0 text-[#2D6A5B]" />
          <p className="text-base font-medium">
            <span className="font-mono-num font-semibold">{validation.validItems.length}</span> expressions from{' '}
            <span className="font-mono-num font-semibold">{validation.uniqueMovies.length}</span> different movies — ready for Scene Setup.
          </p>
        </div>
      )}

      {/* Expression Rows */}
      <div className="space-y-4">
        {expressions.map((item, idx) => (
          <div
            key={item.id}
            className="bg-white border border-[#E6E3DC] rounded-2xl p-5 sm:p-6 transition-colors"
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-sm font-semibold text-[#545E58] font-mono-num">
                Expression {String(idx + 1).padStart(2, '0')}
              </span>
              {expressions.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove expression ${idx + 1}`}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-xl text-[#6E5D58] hover:text-[#991B1B] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#1E2421] block">
                  English Expression
                </span>
                <input
                  type="text"
                  value={item.expression}
                  onChange={(e) => handleUpdate(item.id, 'expression', e.target.value)}
                  placeholder="e.g. I’ve got butterflies"
                  className="w-full min-h-[48px] px-4 py-3 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] placeholder:text-[#8E958F] focus:bg-white focus:border-[#2D6A5B] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#1E2421] block">
                  Korean Meaning (한국어 뜻)
                </span>
                <input
                  type="text"
                  value={item.koreanMeaning}
                  onChange={(e) => handleUpdate(item.id, 'koreanMeaning', e.target.value)}
                  placeholder="e.g. 긴장돼 / 떨려"
                  className="w-full min-h-[48px] px-4 py-3 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] placeholder:text-[#8E958F] focus:bg-white focus:border-[#2D6A5B] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#1E2421] block">
                  Source Movie
                </span>
                <input
                  type="text"
                  value={item.movie}
                  onChange={(e) => handleUpdate(item.id, 'movie', e.target.value)}
                  placeholder="e.g. Inside Out 2"
                  className="w-full min-h-[48px] px-4 py-3 text-base rounded-xl border border-[#D8D4CA] bg-[#FAF9F6] text-[#1E2421] placeholder:text-[#8E958F] focus:bg-white focus:border-[#2D6A5B] focus:outline-none"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Action Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border border-[#2D6A5B] bg-white text-[#2D6A5B] text-base font-semibold hover:bg-[#EEF5EF] transition-colors cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          Add Another Expression
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!validation.isValid}
          className="inline-flex items-center justify-center gap-2 min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-white text-lg font-semibold hover:bg-[#235448] disabled:bg-[#C7CEC9] disabled:text-[#68716B] disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next: Scene & Style
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
