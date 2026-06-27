import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import type { NotificationPreviewQuestion, Question } from '../../lib/types.js';

type Outcome = 'solved' | 'struggled' | 'failed';

interface ReviewModalProps {
  question: NotificationPreviewQuestion | Question;
  onClose: () => void;
}

const outcomeConfig: Record<Outcome, { label: string; className: string }> = {
  solved: { label: 'Solved', className: 'bg-green-500 hover:bg-green-600 text-white' },
  struggled: { label: 'Struggled', className: 'bg-yellow-500 hover:bg-yellow-600 text-white' },
  failed: { label: 'Failed', className: 'bg-red-500 hover:bg-red-600 text-white' },
};

export default function ReviewModal({ question, onClose }: ReviewModalProps) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [timeTaken, setTimeTaken] = useState('');
  const [notes, setNotes] = useState('');
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      api.dsa.addReview({
        question_id: question.id,
        outcome: outcome!,
        time_taken: timeTaken ? parseInt(timeTaken) : null,
        notes: notes || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['overview'] });
      qc.invalidateQueries({ queryKey: ['preview'] });
      qc.invalidateQueries({ queryKey: ['questions'] });
      qc.invalidateQueries({ queryKey: ['topics'] });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{question.title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{question.topic} · {question.difficulty}</p>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">How did it go?</p>
            <div className="flex gap-2">
              {(Object.keys(outcomeConfig) as Outcome[]).map((o) => (
                <button
                  key={o}
                  onClick={() => setOutcome(o)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all border-2 ${
                    outcome === o
                      ? outcomeConfig[o].className + ' border-transparent'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {outcomeConfig[o].label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Time taken (minutes)</label>
            <input
              type="number"
              value={timeTaken}
              onChange={(e) => setTimeTaken(e.target.value)}
              placeholder="Optional"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        </div>
        <div className="p-5 pt-0 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!outcome || mutation.isPending}
            className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Saving...' : 'Save Review'}
          </button>
        </div>
      </div>
    </div>
  );
}
