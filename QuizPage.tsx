import React, { useState, useEffect } from 'react';
import { Question, QuizAttempt, Difficulty, MasteryLevel } from '../types';
import { QuestionCard } from '../components/quiz/QuestionCard';
import { PredictionBadge } from '../components/quiz/PredictionBadge';
import { geminiService } from '../services/geminiService';
import { storageService } from '../services/storageService';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, ChevronRight, LayoutDashboard, CalendarRange, Loader2 } from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { cn } from '../lib/utils';

interface QuizPageProps {
  initialQuestions: Question[];
  onFinish: () => void;
  setPage: (page: string) => void;
}

export const QuizPage: React.FC<QuizPageProps> = ({ initialQuestions, onFinish, setPage }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [currentPrediction, setCurrentPrediction] = useState<{ probability: number; attemptId: string | null } | null>(null);
  const [lastResult, setLastResult] = useState<{ isCorrect: boolean; analysis: string; mistakeType?: string } | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [sessionScore, setSessionScore] = useState(0);

  // Reset state when new questions arrive
  useEffect(() => {
    setCurrentIndex(0);
    setLastResult(null);
    setIsFinished(false);
    setSessionScore(0);
    setCurrentPrediction(null);
    fetchPrediction(0);
  }, [initialQuestions]);

  const currentQuestion = initialQuestions[currentIndex];

  const fetchPrediction = async (index: number) => {
    const question = initialQuestions[index];
    if (!question) return;

    setIsPredicting(true);
    try {
      // Get history for prediction
      const session = await storageService.getSession();
      const relevantHistory = session.history
        .filter(h => h.skill === question.skill)
        .slice(-5);
      
      const historySummary = relevantHistory.length > 0 
        ? relevantHistory.map(h => `Skill: ${h.skill}, Correct: ${h.isCorrect}, Type: ${h.mistakeType}`).join('\n')
        : "No previous attempts for this skill.";

      const { probability } = await geminiService.getPrediction(historySummary);
      
      // Save prediction to Firestore
      const attemptId = await storageService.addPredictionAttempt({
        questionId: question.id,
        skill: question.skill,
        predictedProbability: probability,
        actualResult: null,
        userId: session.currentUser?.id || ''
      });

      setCurrentPrediction({ probability, attemptId });
    } catch (err) {
      console.error("Prediction error:", err);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleAnswer = async (answer: string, confidence: 'Low' | 'Medium' | 'High') => {
    if (!currentQuestion) return;
    setIsAnalyzing(true);
    const isCorrect = answer === currentQuestion.correctAnswer;
    
    let analysis = currentQuestion.explanation;
    let mistakeType: any = 'none';

    if (!isCorrect) {
      const gResult = await geminiService.analyzeMistake(currentQuestion, answer);
      analysis = gResult.analysis;
      mistakeType = gResult.mistakeType;
    }

    const attempt: QuizAttempt = {
      questionId: currentQuestion.id,
      skill: currentQuestion.skill,
      isCorrect,
      userAnswer: answer,
      confidence,
      timestamp: Date.now(),
      mistakeType,
      analysis
    };

    // Store actual result in Firestore for prediction tracking
    if (currentPrediction?.attemptId) {
      await storageService.updatePredictionResult(currentPrediction.attemptId, isCorrect ? 1 : 0);
    }

    await storageService.addAttempt(attempt);
    setLastResult({ isCorrect, analysis, mistakeType });
    if (isCorrect) setSessionScore(s => s + 1);
    setIsAnalyzing(false);
  };

  const handleNext = () => {
    if (currentIndex < initialQuestions.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setLastResult(null);
      setCurrentPrediction(null);
      fetchPrediction(nextIndex);
    } else {
      setIsFinished(true);
    }
  };

  if (initialQuestions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto pt-32 px-4 pb-20 text-center text-white">
        <GlassCard>
           <h2 className="text-xl font-bold text-slate-800">No questions generated.</h2>
           <p className="text-slate-500 mt-2">Gemini was unable to produce questions for this topic. Try a different subject.</p>
           <button onClick={() => setPage('home')} className="mt-4 btn-primary">Go Back</button>
        </GlassCard>
      </div>
    );
  }

  if (isFinished || !currentQuestion) {
    return (
      <div className="max-w-2xl mx-auto pt-32 px-4 pb-20 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="space-y-8"
        >
          <div className="inline-flex items-center justify-center w-24 h-24 bg-yellow-400 rounded-3xl shadow-xl shadow-yellow-200 mb-4">
            <Trophy className="w-12 h-12 text-white" />
          </div>
          
          <div className="space-y-4">
            <h1 className="text-4xl font-extrabold text-slate-800">Focus Session Complete!</h1>
            <p className="text-slate-500 text-lg">
              You correctly identified {sessionScore} out of {initialQuestions.length} concepts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-8">
            <button
              onClick={() => setPage('dashboard')}
              className="btn-secondary flex items-center justify-center gap-2 h-14"
            >
              <LayoutDashboard className="w-5 h-5" />
              View Dashboard
            </button>
            <button
              onClick={() => setPage('plan')}
              className="btn-primary flex items-center justify-center gap-2 h-14"
            >
              <CalendarRange className="w-5 h-5" />
              Get Study Plan
            </button>
          </div>
          
          <button 
            onClick={() => window.location.reload()}
            className="text-white/60 hover:text-white transition-colors text-sm font-medium pt-8"
          >
            Start a new session
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pt-32 px-4 pb-20">
      <div className="mb-8 flex justify-between items-center px-4">
        <div className="space-y-1">
          <h2 className="text-slate-800 font-bold text-xl">Practice Session</h2>
          <div className="flex gap-1">
            {initialQuestions.map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "w-8 h-1.5 rounded-full transition-all duration-500",
                  i === currentIndex ? "bg-emerald-600" : i < currentIndex ? "bg-emerald-200" : "bg-slate-200"
                )}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
           <div className="text-slate-500 font-mono text-sm bg-white px-3 py-1.5 rounded-lg border border-slate-100 card-shadow">
            Question {currentIndex + 1} / {initialQuestions.length}
          </div>
          {isPredicting && (
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-500 animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              AI is projecting performance...
            </div>
          )}
          {!isPredicting && currentPrediction && !lastResult && (
            <PredictionBadge probability={currentPrediction.probability} />
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <QuestionCard 
            question={currentQuestion}
            onAnswer={handleAnswer}
            isAnalyzing={isAnalyzing}
            result={lastResult || undefined}
          />
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex justify-end px-4">
        <AnimatePresence>
          {lastResult && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={handleNext}
              className="btn-primary flex items-center justify-center gap-2 group h-14 min-w-[200px]"
            >
              {currentIndex < initialQuestions.length - 1 ? "Next Question" : "Finish Session"}
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
