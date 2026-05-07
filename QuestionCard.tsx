import React, { useState } from 'react';
import { Question } from '../../types';
import { GlassCard } from '../common/GlassCard';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, Info, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

interface QuestionCardProps {
  question: Question;
  onAnswer: (answer: string, confidence: 'Low' | 'Medium' | 'High') => void;
  isAnalyzing: boolean;
  result?: { isCorrect: boolean; analysis: string; mistakeType?: string };
}

export const QuestionCard: React.FC<QuestionCardProps> = ({ question, onAnswer, isAnalyzing, result }) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<'Low' | 'Medium' | 'High'>('Medium');

  const handleSubmit = () => {
    if (selectedOption) {
      onAnswer(selectedOption, confidence);
    }
  };

  return (
    <GlassCard className="max-w-2xl mx-auto w-full">
      <div className="space-y-6">
        <div className="flex justify-between items-start">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full uppercase tracking-wider">
            {question.skill}
          </span>
          <span className="text-slate-500 text-sm font-medium">
            {question.difficulty}
          </span>
        </div>

        <h2 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">
          {question.text}
        </h2>

        <div className="space-y-3">
          {question.options.map((option, idx) => {
            const isSelected = selectedOption === option;
            const isCorrect = result && option === question.correctAnswer;
            const isWrong = result && isSelected && !result.isCorrect;

            return (
              <button
                key={idx}
                disabled={!!result}
                onClick={() => setSelectedOption(option)}
                className={cn(
                  "w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 flex items-center justify-between group",
                  isSelected 
                    ? "border-emerald-500 bg-emerald-50/50" 
                    : "border-slate-100 hover:border-slate-200 bg-white/50",
                  isCorrect && "border-emerald-500 bg-emerald-50/50",
                  isWrong && "border-rose-500 bg-rose-50/50",
                  !result && "hover:shadow-md"
                )}
              >
                <div className="flex items-center gap-4">
                  <span className={cn(
                    "w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm",
                    isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200",
                    isCorrect && "bg-emerald-600 text-white",
                    isWrong && "bg-rose-600 text-white"
                  )}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="font-medium text-slate-700">{option}</span>
                </div>
                {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                {isWrong && <XCircle className="w-5 h-5 text-rose-600" />}
              </button>
            );
          })}
        </div>

        {!result ? (
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-600">Your Confidence Level:</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Low', 'Medium', 'High'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setConfidence(level)}
                    className={cn(
                      "py-2 rounded-xl text-sm font-medium transition-all",
                      confidence === level
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!selectedOption || isAnalyzing}
              className="w-full btn-primary flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Submit Answer
                </>
              )}
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "p-5 rounded-2xl space-y-3",
              result.isCorrect ? "bg-emerald-50 border border-emerald-100" : "bg-rose-50 border border-rose-100"
            )}
          >
            <div className="flex items-center gap-2 font-bold">
              <Info className={cn("w-5 h-5", result.isCorrect ? "text-emerald-700" : "text-rose-700")} />
              <span className={result.isCorrect ? "text-emerald-800" : "text-rose-800"}>
                {result.isCorrect ? "Spot on! Great job." : `Oops! The correct answer was "${question.correctAnswer}"`}
              </span>
            </div>
            
            {!result.isCorrect && result.mistakeType && (
              <div className="inline-block px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-bold rounded uppercase tracking-wider">
                Mistake Type: {result.mistakeType}
              </div>
            )}
            
            <p className="text-sm text-slate-700 leading-relaxed italic">
              "{result.analysis || question.explanation}"
            </p>
          </motion.div>
        )}
      </div>
    </GlassCard>
  );
};
