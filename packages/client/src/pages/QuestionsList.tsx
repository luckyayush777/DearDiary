import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import Badge from '../components/ui/Badge.js';
import QuestionForm from '../components/dsa/QuestionForm.js';
import ReviewModal from '../components/dsa/ReviewModal.js';
import type { Question } from '../lib/types.js';

function fmtDate(ts: number | null | undefined) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

export default function QuestionsList() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [diffFilter, setDiffFilter] = useState('');
  const [editing, setEditing] = useState<Question | null | 'new'>(null);
  const [reviewing, setReviewing] = useState<Question | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: questions = [], isLoading } = useQuery({
    queryKey: ['questions', search, topicFilter, diffFilter],
    queryFn: () => api.dsa.questions({ search: search || undefined, topic: topicFilter || undefined, difficulty: diffFilter || undefined }),
  });

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: api.dsa.topics });

  const { data: visualisations = [] } = useQuery({
    queryKey: ['visualiser'],
    queryFn: () => api.visualiser.list(),
    staleTime: 30_000,
  });
  const visualisedQuestionIds = new Set(visualisations.map(v => v.question_id).filter(Boolean));

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.dsa.deleteQuestion(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['questions'] });
      qc.invalidateQueries({ queryKey: ['overview'] });
      setDeleteId(null);
    },
  });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Questions</h1>
          <p className="text-sm text-gray-500 mt-1">{questions.length} questions</p>
        </div>
        <button
          onClick={() => setEditing('new')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
        >
          + Add Question
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Topics</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading...</div>
        ) : questions.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            No questions found. <button onClick={() => setEditing('new')} className="text-indigo-600 underline">Add one.</button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Title', 'Topic', 'Difficulty', 'Last Reviewed', 'Last Outcome', 'Reviews', '', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">
                    {q.url ? (
                      <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">{q.title}</a>
                    ) : q.title}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{q.topic}</td>
                  <td className="px-4 py-3"><Badge label={q.difficulty} variant="difficulty" /></td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(q.last_reviewed_at)}</td>
                  <td className="px-4 py-3">
                    {q.last_outcome ? <Badge label={q.last_outcome} variant="outcome" /> : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{q.total_reviews ?? 0}</td>
                  <td className="px-4 py-3">
                    {visualisedQuestionIds.has(q.id) && (
                      <span title="Has visualisation" className="text-green-600 text-xs font-medium">🌳</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => setReviewing(q)} className="text-xs text-indigo-600 hover:underline">Review</button>
                      <button
                        onClick={() => navigate(`/visualiser?question=${q.id}`)}
                        className="text-xs text-emerald-600 hover:underline"
                        title="Open DP Visualiser for this question"
                      >
                        Visualise
                      </button>
                      <button onClick={() => setEditing(q)} className="text-xs text-gray-500 hover:underline">Edit</button>
                      <button onClick={() => setDeleteId(q.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Confirm delete dialog */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-80 space-y-4">
            <p className="text-sm text-gray-700">Remove this question? (It won't be deleted from the DB, just hidden.)</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
              <button onClick={() => deleteMutation.mutate(deleteId)} className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600">
                {deleteMutation.isPending ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <QuestionForm
          question={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}

      {reviewing && <ReviewModal question={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
}
