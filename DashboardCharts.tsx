import React from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { QuizAttempt, MasteryLevel } from '../../types';
import { GlassCard } from '../common/GlassCard';

interface DashboardChartsProps {
  history: QuizAttempt[];
  mastery: MasteryLevel[];
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({ history, mastery }) => {
  // Accuracy over time
  const timelineData = history.slice(-10).map((attempt, index) => ({
    name: `Q${index + 1}`,
    accuracy: attempt.isCorrect ? 100 : 0
  }));

  // Moving average accuracy
  const movingAverageData = history.map((_, index) => {
    const slice = history.slice(0, index + 1);
    const accuracy = (slice.filter(a => a.isCorrect).length / slice.length) * 100;
    return {
      time: new Date(history[index].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      accuracy: Math.round(accuracy)
    };
  }).slice(-15);

  const COLORS = ['#10b981', '#059669', '#f59e0b', '#dc2626', '#047857'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Accuracy Timeline */}
      <GlassCard className="h-[400px] flex flex-col">
        <h3 className="text-lg font-bold text-slate-800 mb-6">Learning Accuracy Trend (%)</h3>
        <div className="flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={movingAverageData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
              <Line 
                type="monotone" 
                dataKey="accuracy" 
                stroke="#10b981" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Skill Mastery */}
      <GlassCard className="h-[400px] flex flex-col">
        <h3 className="text-lg font-bold text-slate-800 mb-6">Skill Mastery Breakdown</h3>
        <div className="flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mastery}>
              <XAxis dataKey="skill" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="level" radius={[8, 8, 0, 0]} barSize={40}>
                {mastery.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
};
