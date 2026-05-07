import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Area } from 'recharts';

interface Point {
  fpr: number;
  tpr: number;
}

interface ROCChartProps {
  points: Point[];
}

export const ROCChart: React.FC<ROCChartProps> = ({ points }) => {
  // Add 0,0 and 1,1 if not present and sort
  const data = [...points].sort((a, b) => a.fpr - b.fpr);
  
  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="fpr" 
            type="number" 
            domain={[0, 1]} 
            label={{ value: 'False Positive Rate', position: 'bottom', offset: 10, style: { fontSize: '10px', fontWeight: 600 } }}
            tick={{ fontSize: 10 }}
          />
          <YAxis 
            dataKey="tpr" 
            type="number" 
            domain={[0, 1]} 
            label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: '10px', fontWeight: 600 } }}
            tick={{ fontSize: 10 }}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-white p-2 border border-slate-100 rounded-lg shadow-xl text-[10px] font-bold">
                    <p className="text-slate-500">FPR: {payload[0].value?.toFixed(2)}</p>
                    <p className="text-indigo-600">TPR: {payload[1].value?.toFixed(2)}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Line 
            type="monotone" 
            dataKey="fpr" 
            stroke="transparent" 
            dot={false}
            activeDot={false}
          />
          <Line 
            type="monotone" 
            dataKey="tpr" 
            stroke="#4f46e5" 
            strokeWidth={3}
            dot={{ r: 4, fill: '#4f46e5', strokeWidth: 0 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
          <Line 
            data={[{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]}
            dataKey="tpr"
            stroke="#cbd5e1"
            strokeDasharray="5 5"
            dot={false}
            activeDot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
