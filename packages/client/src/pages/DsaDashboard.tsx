import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import StatCard from '../components/ui/StatCard.js';
import TopicChart from '../components/dsa/TopicChart.js';
import ReviewModal from '../components/dsa/ReviewModal.js';
import Badge from '../components/ui/Badge.js';
import type { NotificationPreviewQuestion } from '../lib/types.js';

export default function DsaDashboard() {
  const [reviewing, setReviewing] = useState<NotificationPreviewQuestion | null>(null);

  const { data: overview } = useQuery({ queryKey: ['overview'], queryFn: api.stats.overview });
  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: api.stats.topics });
  const { data: preview } = useQuery({ queryKey: ['preview'], queryFn: api.notifications.preview });

  const threshold = topics.length > 0 ? 0.5 : 0.5;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">DSA Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Track your revision progress</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Questions" value={overview?.total_questions ?? 0} />
        <StatCard
          label="Reviewed Today"
          value={overview?.reviewed_today ?? 0}
          sub={overview ? `${Math.round(overview.solve_rate_30d * 100)}% solve rate (30d)` : undefined}
        />
        <StatCard
          label="Streak"
          value={`${overview?.streak_days ?? 0}d`}
          sub="consecutive days reviewed"
        />
      </div>

      {/* Topic chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Topic Performance</h2>
        <TopicChart data={topics} threshold={threshold} />
        <div className="flex gap-4 mt-3">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Weak (&lt;50% solve)
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm bg-green-400 inline-block" /> Strong
          </span>
        </div>
      </div>

      {/* Today's suggestions */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-1">Today's Suggestions</h2>
        {preview?.weak_topics && preview.weak_topics.length > 0 && (
          <p className="text-xs text-gray-500 mb-4">
            Weak: {preview.weak_topics.slice(0, 3).map((t) =>
              `${t.topic} (${t.solve_rate === null ? 'unreviewed' : `${Math.round(t.solve_rate * 100)}%`})`
            ).join(', ')}
          </p>
        )}
        {!preview || preview.questions.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">
            No questions yet — add some in Questions to get suggestions.
          </p>
        ) : (
          <div className="space-y-2">
            {preview.questions.map((q) => (
              <div key={q.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:border-gray-200 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {q.url ? (
                      <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-indigo-600 hover:underline truncate">
                        {q.title}
                      </a>
                    ) : (
                      <span className="text-sm font-medium text-gray-800 truncate">{q.title}</span>
                    )}
                    <Badge label={q.difficulty} variant="difficulty" />
                    <span className="text-xs text-gray-400">{q.topic}</span>
                    {q.last_outcome && <Badge label={q.last_outcome} variant="outcome" />}
                  </div>
                </div>
                <button
                  onClick={() => setReviewing(q)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-medium hover:bg-indigo-100 transition-colors"
                >
                  Log Review
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {reviewing && <ReviewModal question={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
}
