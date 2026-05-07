import React from 'react';
import { Target, Info } from 'lucide-react';
import { GlassCard } from '../common/GlassCard';

interface AUCScoreCardProps {
  score: number;
}

export const AUCScoreCard: React.FC<AUCScoreCardProps> = ({ score }) => {
  const getStatus = (auc: number) => {
    if (auc >= 0.9) return { label: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-50' };
    if (auc >= 0.8) return { label: 'Good', color: 'text-blue-600', bg: 'bg-blue-50' };
    if (auc >= 0.7) return { label: 'Fair', color: 'text-amber-600', bg: 'bg-amber-50' };
    return { label: 'Poor', color: 'text-rose-600', bg: 'bg-rose-50' };
  };

  const status = getStatus(score);

  return (
    <GlassCard className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
          <Target className="w-5 h-5 text-white" />
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${status.bg} ${status.color}`}>
          {status.label}
        </div>
      </div>
      
      <div className="flex-1">
        <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Knowledge Tracing AUC</h3>
        <div className="text-3xl font-black text-slate-800 tracking-tighter">
          {score.toFixed(3)}
        </div>
        <p className="text-slate-400 text-[10px] mt-2 leading-relaxed">
          The Area Under the Curve (AUC) measures how well Gemini predicts your performance based on history.
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2">
        <Info className="w-3 h-3 text-slate-300 mt-0.5" />
        <span className="text-[9px] text-slate-400 italic">
          Higher scores indicate more accurate personalized difficulty adjustment.
        </span>
      </div>
    </GlassCard>
  );
};
