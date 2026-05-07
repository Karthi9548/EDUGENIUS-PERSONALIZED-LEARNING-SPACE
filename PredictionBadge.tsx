import React from 'react';
import { Brain, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

interface PredictionBadgeProps {
  probability: number;
}

export const PredictionBadge: React.FC<PredictionBadgeProps> = ({ probability }) => {
  const percentage = Math.round(probability * 100);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-700 text-xs font-bold shadow-sm"
    >
      <Brain className="w-3.5 h-3.5" />
      <span>AI Prediction: <span className="text-indigo-900">{percentage}%</span> chance of success</span>
      <TrendingUp className="w-3.5 h-3.5 ml-1 opacity-50" />
    </motion.div>
  );
};
