import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { QuizQuestion } from '../types';

interface QuizModalProps {
  isOpen: boolean;
  questions: QuizQuestion[];
  isLoading: boolean;
  error: string | null;
  onRetryFetch: () => void;
  onClose: () => void;
}

function highlightExpressionInSentence(sentence: string, expression: string): React.ReactNode {
  if (!sentence || !expression) return sentence;
  const escaped = expression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = sentence.split(regex);
  if (parts.length <= 1) return sentence;

  return parts.map((part, idx) =>
    regex.test(part) ? (
      <mark
        key={idx}
        className="bg-[#FEF3C7] text-[#92400E] font-bold px-1.5 py-0.5 rounded underline decoration-[#D97706] decoration-2 underline-offset-4"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export const QuizModal: React.FC<QuizModalProps> = ({
  isOpen,
  questions,
  isLoading,
  error,
  onRetryFetch,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<{ questionId: string; isCorrect: boolean }>>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  // Reset quiz progress whenever modal opens freshly
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setSelectedOption(null);
      setAnswers([]);
      setIsCompleted(false);
    }
  }, [isOpen]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentQuestion = questions[currentIndex];
  const hasAnsweredCurrent = selectedOption !== null;
  const correctCount = answers.filter((a) => a.isCorrect).length;

  const handleSelectOption = (optionIdx: number) => {
    if (hasAnsweredCurrent || !currentQuestion) return;
    setSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    setAnswers((prev) => [
      ...prev,
      { questionId: currentQuestion.id, isCorrect },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setIsCompleted(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    }
  };

  const handleRetryQuiz = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setIsCompleted(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white border border-[#E6E3DC] rounded-3xl shadow-xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#ECEAE2] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 id="quiz-modal-title" className="text-lg sm:text-xl font-bold text-[#1E2421]">
              표현 복습 퀴즈
            </h2>
            {!isLoading && !error && questions.length > 0 && !isCompleted && (
              <span className="font-mono-num text-sm font-semibold text-[#2D6A5B]">
                · {currentIndex + 1} / {questions.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-[#545E58] hover:text-[#1E2421] hover:bg-[#ECEAE2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-7">
          {isLoading ? (
            <div className="py-12 text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-[#2D6A5B] mx-auto" />
              <p className="text-base sm:text-lg font-medium text-[#1E2421]">
                영상 대본에서 핵심 표현 퀴즈를 만들고 있어요...
              </p>
            </div>
          ) : error ? (
            <div className="py-6 space-y-5 text-center">
              <p className="text-base text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4">
                {error}
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                  type="button"
                  onClick={onRetryFetch}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#2D6A5B] text-white font-semibold hover:bg-[#235448] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  다시 불러오기
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
                >
                  닫기 (Close)
                </button>
              </div>
            </div>
          ) : isCompleted ? (
            <div className="space-y-6">
              <div className="text-center space-y-2 py-2">
                <div className="w-14 h-14 rounded-2xl bg-[#EEF5EF] text-[#2D6A5B] flex items-center justify-center mx-auto">
                  <Award className="w-8 h-8" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#1E2421] font-mono-num">
                  {questions.length}문제 중 {correctCount}문제 정답!
                </p>
                <p className="text-base text-[#545E58]">
                  {correctCount === questions.length
                    ? '완벽해요! 영상 속 영화 표현을 모두 정확히 이해했어요.'
                    : correctCount >= 2
                      ? '잘했어요! 틀린 표현만 한 번 더 확인해 볼까요?'
                      : '영상을 다시 한 번 보면서 표현의 뉘앙스를 익혀보세요!'}
                </p>
              </div>

              {/* Compact Summary of 3 Questions */}
              <ul className="divide-y divide-[#ECEAE2] border border-[#E6E3DC] rounded-2xl px-4 bg-[#FAF9F6]">
                {questions.map((q, idx) => {
                  const ans = answers[idx];
                  const ok = ans?.isCorrect;
                  return (
                    <li key={q.id} className="py-3.5 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-base font-bold text-[#1E2421]">{q.expression}</p>
                        <p className="text-sm text-[#545E58]">{q.options[q.correctIndex]}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-sm font-semibold shrink-0 ${
                          ok ? 'text-[#059669]' : 'text-[#DC2626]'
                        }`}
                      >
                        {ok ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            정답
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            오답
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRetryQuiz}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-[#2D6A5B] text-white text-base font-semibold hover:bg-[#235448] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                  다시 풀기 (Retry Quiz)
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 inline-flex items-center justify-center min-h-[52px] px-6 py-3 rounded-xl border border-[#D8D4CA] bg-white text-[#1E2421] text-base font-semibold hover:bg-[#F2EFE8] transition-colors cursor-pointer"
                >
                  닫기 (Close)
                </button>
              </div>
            </div>
          ) : currentQuestion ? (
            <div className="space-y-5">
              {/* Target Expression & Sentence from Video */}
              <div className="rounded-2xl bg-[#F7F6F2] border border-[#E6E3DC] p-4 sm:p-5 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2D6A5B]">
                  다음 문장에서 &ldquo;{currentQuestion.expression}&rdquo;의 뜻은?
                </p>
                <p className="text-lg sm:text-xl font-semibold text-[#1E2421] leading-relaxed">
                  &ldquo;
                  {highlightExpressionInSentence(
                    currentQuestion.sentenceFromVideo,
                    currentQuestion.expression
                  )}
                  &rdquo;
                </p>
              </div>

              {/* 4 Korean Meaning Options */}
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isCorrectOption = oIdx === currentQuestion.correctIndex;
                  const isSelected = selectedOption === oIdx;

                  let buttonStyle =
                    'border-[#D8D4CA] bg-white text-[#1E2421] hover:bg-[#FAF9F6] hover:border-[#2D6A5B]';
                  if (hasAnsweredCurrent) {
                    if (isCorrectOption) {
                      buttonStyle =
                        'border-[#10B981] bg-[#ECFDF5] text-[#065F46] font-semibold';
                    } else if (isSelected && !isCorrectOption) {
                      buttonStyle =
                        'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B] font-semibold';
                    } else {
                      buttonStyle = 'border-[#E6E3DC] bg-[#FAF9F6] text-[#78827B] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={hasAnsweredCurrent}
                      onClick={() => handleSelectOption(oIdx)}
                      className={`w-full min-h-[52px] px-4 py-3 rounded-xl border-2 text-left text-base flex items-center justify-between gap-3 transition-colors ${
                        hasAnsweredCurrent ? 'cursor-default' : 'cursor-pointer'
                      } ${buttonStyle}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono-num text-sm font-bold opacity-75">
                          {oIdx + 1}.
                        </span>
                        <span>{opt}</span>
                      </span>

                      {hasAnsweredCurrent && isCorrectOption && (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#059669] shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                          정답
                        </span>
                      )}
                      {hasAnsweredCurrent && isSelected && !isCorrectOption && (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#DC2626] shrink-0">
                          <XCircle className="w-5 h-5" />
                          오답
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Brief Korean Explanation after selection */}
              {hasAnsweredCurrent && (
                <div className="space-y-4 pt-1">
                  <div
                    className={`rounded-xl border p-4 text-sm sm:text-base leading-relaxed ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'bg-[#EEF5EF] border-[#C6DEC9] text-[#1E3A2F]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                    }`}
                  >
                    <p className="font-bold mb-1">
                      {selectedOption === currentQuestion.correctIndex
                        ? '정답입니다!'
                        : '아쉬워요! 정답을 확인해 보세요.'}
                    </p>
                    <p>{currentQuestion.explanationKo}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-[#2D6A5B] text-white text-base font-semibold hover:bg-[#235448] transition-colors cursor-pointer"
                  >
                    {currentIndex + 1 >= questions.length
                      ? '결과 확인하기'
                      : '다음 문제 (Next)'}
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
