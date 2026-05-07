import React, { useState } from 'react';
import { QuizAttempt, MasteryLevel, StudyPlanDay } from '../types';
import { geminiService } from '../services/geminiService';
import { storageService } from '../services/storageService';
import { GlassCard } from '../components/common/GlassCard';
import { Calendar, Clock, BookOpen, Star, RefreshCw, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface StudyPlanPageProps {
  history: QuizAttempt[];
  mastery: MasteryLevel[];
  initialPlan?: StudyPlanDay[];
}

export const StudyPlanPage: React.FC<StudyPlanPageProps> = ({ history, mastery, initialPlan = [] }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [plan, setPlan] = useState<StudyPlanDay[]>(initialPlan);

  const generatePlan = async () => {
    if (history.length === 0) return;
    setIsLoading(true);
    try {
      const newPlan = await geminiService.generateStudyPlan(history, mastery);
      setPlan(newPlan);
      await storageService.saveStudyPlan(newPlan);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (history.length === 0) {
    return (
      <div className="max-w-4xl mx-auto pt-32 px-4 pb-20 text-center">
        <GlassCard className="py-20">
          <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-800">No Learning History Found</h2>
          <p className="text-slate-500 mt-2">Complete a quiz session so EduGenius can build a custom schedule for you.</p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pt-32 px-4 pb-20 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800">Your Adaptive Study Plan</h1>
          <p className="text-slate-500">AI-curated schedule based on your performance and mastery gaps.</p>
        </div>
        <button
          onClick={generatePlan}
          disabled={isLoading}
          className="btn-primary flex items-center gap-2 whitespace-nowrap"
        >
          {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
          {plan.length > 0 ? "Regenerate Plan" : "Generate Custom Plan"}
        </button>
      </div>

      {plan.length === 0 ? (
        <div className="py-20 text-center">
          <button 
            onClick={generatePlan}
            className="group flex flex-col items-center mx-auto"
          >
            <div className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
              <Zap className="w-10 h-10 text-white fill-amber-300 text-amber-300" />
            </div>
            <p className="mt-4 text-slate-800 font-bold">Launch AI Planner</p>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {plan.map((day, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <GlassCard className="overflow-hidden p-0 border-none">
                <div className="bg-emerald-600 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md">
                      <Star className="w-6 h-6 text-white fill-amber-300 text-amber-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-black text-xl uppercase tracking-tight">{day.day}</h3>
                      <div className="flex gap-2 flex-wrap mt-1">
                        {day.topics.map((t, i) => (
                          <span key={i} className="px-2 py-0.5 bg-emerald-500 text-emerald-50 text-[10px] font-bold rounded uppercase">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white/80">
                  {day.schedule.map((item, i) => (
                    <div key={i} className="flex gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-emerald-100 transition-all group">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                          <Clock className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.time}</span>
                        <p className="text-sm font-bold text-slate-700 leading-snug">{item.activity}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
