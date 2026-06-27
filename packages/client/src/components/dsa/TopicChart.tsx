import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';
import type { TopicStat } from '../../lib/types.js';

interface TopicChartProps {
  data: TopicStat[];
  threshold?: number;
}

export default function TopicChart({ data, threshold = 0.5 }: TopicChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
        No topics yet — add some questions to see your performance
      </div>
    );
  }

  const chartData = data.map((t) => ({
    topic: t.topic,
    rate: t.solve_rate === null ? 0 : Math.round(t.solve_rate * 100),
    is_weak: t.is_weak,
    unreviewed: t.solve_rate === null,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
        <Tooltip
          formatter={(value, name, props) => [
            props.payload.unreviewed ? 'Unreviewed' : `${value}%`,
            'Solve rate',
          ]}
        />
        <ReferenceLine y={threshold * 100} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Threshold', fontSize: 10, fill: '#f59e0b' }} />
        <Bar dataKey="rate" radius={[3, 3, 0, 0]}>
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.is_weak ? '#ef4444' : '#22c55e'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
