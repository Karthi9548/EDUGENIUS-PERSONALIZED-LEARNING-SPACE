import React from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Zap, Target, BookOpen, ChevronRight, Sparkles, LayoutDashboard, Globe } from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';

interface LandingPageProps {
  onStart: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
  return (
    <div className="relative overflow-hidden">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 pt-32 pb-20 relative z-10">
        <div className="text-center space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full font-bold text-sm tracking-tight"
          >
            <Sparkles className="w-4 h-4" />
            The Future of Personalized Education
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-black text-slate-900 tracking-tighter leading-[0.9]"
          >
            SMARTER LEARNING <br/>
            <span className="text-emerald-600">THROUGH AI.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 text-lg md:text-xl max-w-3xl mx-auto font-medium"
          >
            EduGenius uses Gemini AI to analyze your knowledge gaps, generate adaptive 
            quizzes, and create an immortal study cycle tailored specifically for you.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <button
              onClick={onStart}
              className="btn-primary h-14 px-10 text-base flex items-center gap-3 w-full sm:w-auto"
            >
              Get Started for Free
              <ChevronRight className="w-5 h-5" />
            </button>
            <button className="btn-secondary h-14 px-10 text-base w-full sm:w-auto">
              How it works
            </button>
          </motion.div>
        </div>

        {/* Feature Grid */}
        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: BrainCircuit,
              title: "Gemini Integration",
              desc: "Native integration with Google's most capable models for deep subject understanding."
            },
            {
              icon: Target,
              title: "Adaptive Quizzes",
              desc: "Dynamic difficulty adjustment based on real-time mistake analysis and confidence levels."
            },
            {
              icon: LayoutDashboard,
              title: "Mastery Insights",
              desc: "Beautiful data visualizations mapping your journey from novice to subject matter expert."
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + (i * 0.1) }}
            >
              <GlassCard className="h-full hover:border-emerald-200 transition-colors group">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">{feature.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{feature.desc}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="glass rounded-[40px] p-12 card-shadow overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full -mr-32 -mt-32"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center relative z-10">
            <div>
              <p className="text-4xl font-black text-emerald-600">10k+</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Users</p>
            </div>
            <div>
              <p className="text-4xl font-black text-emerald-600">98%</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Retention</p>
            </div>
            <div>
              <p className="text-4xl font-black text-emerald-600">1M+</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Quizzes</p>
            </div>
            <div>
              <p className="text-4xl font-black text-emerald-600">24/7</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">AI Support</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
