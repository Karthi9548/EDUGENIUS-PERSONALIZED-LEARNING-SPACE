import React, { useEffect, useState } from 'react';
import { QuizAttempt, MasteryLevel, PredictionAttempt } from '../types';
import { DashboardCharts } from '../components/dashboard/DashboardCharts';
import { GlassCard } from '../components/common/GlassCard';
import { ROCChart } from '../components/dashboard/ROCChart';
import { AUCScoreCard } from '../components/dashboard/AUCScoreCard';
import { storageService } from '../services/storageService';
import { Brain, Target, Zap, AlertCircle, CheckCircle2, TrendingUp, Info } from 'lucide-react';
import { cn } from '../lib/utils';

interface DashboardPageProps {
  mastery: MasteryLevel[];
  history: QuizAttempt[];
  setPage: (page: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ mastery, history, setPage }) => {
  const [predictionAttempts, setPredictionAttempts] = useState<PredictionAttempt[]>([]);
  const [auc, setAuc] = useState<number>(0);
  const [rocPoints, setRocPoints] = useState<{ fpr: number; tpr: number }[]>([]);

  useEffect(() => {
    const fetchPredictions = async () => {
      const data = await storageService.getPredictionAttempts();
      setPredictionAttempts(data);
      calculateMetrics(data);
    };

    fetchPredictions();
  }, []);

  const calculateMetrics = (attempts: PredictionAttempt[]) => {
    if (attempts.length < 2) return;

    // Filter valid attempts
    const validAttempts = attempts.filter(a => a.actualResult !== null);
    if (validAttempts.length === 0) return;

    // Sort by descending probability
    const sorted = [...validAttempts].sort((a, b) => b.predictedProbability - a.predictedProbability);
    
    const totalPositives = sorted.filter(a => a.actualResult === 1).length;
    const totalNegatives = sorted.filter(a => a.actualResult === 0).length;

    if (totalPositives === 0 || totalNegatives === 0) {
      setAuc(0.5);
      setRocPoints([{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]);
      return;
    }

    let tp = 0;
    let fp = 0;
    const points = [{ fpr: 0, tpr: 0 }];
    let area = 0;
    let prevFPR = 0;

    sorted.forEach((attempt) => {
      if (attempt.actualResult === 1) tp++;
      else fp++;

      const tpr = tp / totalPositives;
      const fpr = fp / totalNegatives;
      
      points.push({ fpr, tpr });

      // Trapezoidal rule for AUC
      area += (fpr - prevFPR) * tpr;
      prevFPR = fpr;
    });

    setRocPoints(points);
    setAuc(area);
  };

  if (history.length === 0) {
    return (
      <div className="max-w-4xl mx-auto pt-32 px-4 pb-20 text-center">
        <GlassCard className="py-20">
          <Brain className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-800">Your Knowledge Map is Empty</h2>
          <p className="text-slate-500 mt-2">Start a quiz to see your mastery analysis and accuracy trends.</p>
        </GlassCard>
      </div>
    );
  }

  const accuracy = Math.round((history.filter(h => h.isCorrect).length / history.length) * 100);
  const weakTopics = mastery.filter(m => m.level < 0.6);
  const strongTopics = mastery.filter(m => m.level >= 0.8);

  return (
    <div className="max-w-6xl mx-auto pt-32 px-4 pb-20 space-y-8">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="flex items-center gap-6 p-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center">
            <Target className="w-8 h-8 text-emerald-600" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Overall Accuracy</p>
            <p className="text-3xl font-black text-slate-800">{accuracy}%</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-6 p-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center">
            <Zap className="w-8 h-8 text-emerald-600" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Questions Answered</p>
            <p className="text-3xl font-black text-slate-800">{history.length}</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-6 p-4">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center">
            <TrendingUp className="w-8 h-8 text-amber-600" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Avg Mastery</p>
            <p className="text-3xl font-black text-slate-800">
              {mastery.length > 0 ? (mastery.reduce((acc, curr) => acc + curr.level, 0) / mastery.length * 100).toFixed(0) : 0}%
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Main Charts */}
      <DashboardCharts history={history} mastery={mastery} />

      {/* AI Evaluation Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-4">
          <AUCScoreCard score={auc || 0.5} />
        </div>
        
        <GlassCard className="md:col-span-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-slate-800">ROC Curve (Model Performance)</h3>
            </div>
            <div className="px-2 py-1 bg-slate-50 rounded text-[10px] font-bold text-slate-400 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Based on {predictionAttempts.length} valid predictions
            </div>
          </div>
          
          {predictionAttempts.length >= 2 ? (
            <ROCChart points={rocPoints} />
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
               <Brain className="w-10 h-10 text-slate-200 mb-2" />
               <p className="text-slate-500 text-sm font-medium">Need at least 2 sessions for ROC analysis.</p>
               <p className="text-slate-400 text-xs mt-1">Keep practicing to generate knowledge tracing data.</p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Topics Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <div className="flex items-center gap-2 mb-6">
            <AlertCircle className="w-5 h-5 text-rose-500" />
            <h3 className="text-lg font-bold text-slate-800">Weak Areas (Needs Focus)</h3>
          </div>
          <div className="space-y-4">
            {weakTopics.length > 0 ? weakTopics.map((m, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-700">{m.skill}</span>
                  <span className="text-rose-600 font-bold">{(m.level * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-rose-500 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${m.level * 100}%` }}
                  />
                </div>
              </div>
            )) : <p className="text-slate-500 italic text-sm">No weak areas identified yet. Great job!</p>}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 mb-6">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-bold text-slate-800">Strong Topics (High Mastery)</h3>
          </div>
          <div className="space-y-4">
            {strongTopics.length > 0 ? strongTopics.map((m, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-700">{m.skill}</span>
                  <span className="text-emerald-600 font-bold">{(m.level * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${m.level * 100}%` }}
                  />
                </div>
              </div>
            )) : <p className="text-slate-500 italic text-sm">Keep practicing to build high mastery in topics.</p>}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
