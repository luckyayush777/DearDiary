import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import type { NotificationLog } from '../lib/types.js';

function fmtDate(ts: number) {
  return new Date(ts * 1000).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function SettingsPage() {
  const qc = useQueryClient();
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [form, setForm] = useState({
    ntfy_topic: '',
    notification_time: '08:00',
    questions_per_day: '5',
    weak_topic_window_days: '14',
    weak_topic_threshold: '50',
  });

  const { data: config } = useQuery({ queryKey: ['config'], queryFn: api.config.get });
  const { data: history = [] } = useQuery({ queryKey: ['notif-history'], queryFn: api.notifications.history });

  useEffect(() => {
    if (config) {
      setForm({
        ntfy_topic: config.ntfy_topic ?? '',
        notification_time: config.notification_time ?? '08:00',
        questions_per_day: config.questions_per_day ?? '5',
        weak_topic_window_days: config.weak_topic_window_days ?? '14',
        weak_topic_threshold: String(Math.round(parseFloat(config.weak_topic_threshold ?? '0.5') * 100)),
      });
    }
  }, [config]);

  const saveConfig = useMutation({
    mutationFn: () => api.config.update({
      ntfy_topic: form.ntfy_topic,
      notification_time: form.notification_time,
      questions_per_day: form.questions_per_day,
      weak_topic_window_days: form.weak_topic_window_days,
      weak_topic_threshold: String(parseInt(form.weak_topic_threshold) / 100),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['config'] });
      showToast('Settings saved', true);
    },
    onError: () => showToast('Failed to save', false),
  });

  const sendNow = useMutation({
    mutationFn: api.notifications.sendNow,
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['notif-history'] });
      showToast(r.ok ? 'Notification sent! Check your phone.' : `Failed: ${r.error}`, r.ok);
    },
    onError: () => showToast('Request failed', false),
  });

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  }

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 px-4 py-3 rounded-lg text-sm font-medium shadow-lg z-50 ${toast.ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.msg}
        </div>
      )}

      {/* Notifications */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Push Notifications (ntfy.sh)</h2>

        <div className="bg-indigo-50 rounded-lg p-3 text-xs text-indigo-800 space-y-1">
          <p className="font-medium">Setup instructions:</p>
          <p>1. Install the <strong>ntfy</strong> app from <strong>ntfy.sh</strong> on your phone</p>
          <p>2. Subscribe to: <strong>{form.ntfy_topic || '(set a topic below)'}</strong></p>
          <p>3. You'll receive a notification every morning at {form.notification_time} IST</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ntfy.sh Topic</label>
          <div className="flex gap-2">
            <input {...field('ntfy_topic')} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            {form.ntfy_topic && (
              <a href={`https://ntfy.sh/${form.ntfy_topic}`} target="_blank" rel="noopener noreferrer"
                className="px-3 py-2 text-xs rounded-lg border border-gray-200 text-indigo-600 hover:bg-gray-50 whitespace-nowrap">
                Open topic
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notification Time</label>
            <input type="time" {...field('notification_time')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Questions per Day</label>
            <input type="number" min="1" max="10" {...field('questions_per_day')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>

        <button
          onClick={() => sendNow.mutate()}
          disabled={sendNow.isPending}
          className="w-full py-2 rounded-lg border-2 border-dashed border-indigo-300 text-indigo-600 text-sm font-medium hover:bg-indigo-50 disabled:opacity-50"
        >
          {sendNow.isPending ? 'Sending...' : 'Send Test Notification Now'}
        </button>
      </div>

      {/* Algorithm */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Algorithm Tuning</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Review Window (days)</label>
            <input type="number" min="1" max="60" {...field('weak_topic_window_days')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <p className="text-xs text-gray-400 mt-1">Only reviews within this window count</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Weak Topic Threshold: {form.weak_topic_threshold}%</label>
            <input type="range" min="10" max="90" step="5" {...field('weak_topic_threshold')} className="w-full accent-indigo-600" />
            <p className="text-xs text-gray-400 mt-1">Topics below this solve rate are "weak"</p>
          </div>
        </div>
      </div>

      <button
        onClick={() => saveConfig.mutate()}
        disabled={saveConfig.isPending}
        className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
      >
        {saveConfig.isPending ? 'Saving...' : 'Save Settings'}
      </button>

      {/* Notification history */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-3">Notification History</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-500 text-left">
                <th className="pb-2">Date</th>
                <th className="pb-2">Topics</th>
                <th className="pb-2">Questions</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {history.slice(0, 20).map((h: NotificationLog) => (
                <tr key={h.id}>
                  <td className="py-2 text-gray-600">{fmtDate(h.sent_at)}</td>
                  <td className="py-2 text-gray-600">{h.topics_sent.join(', ') || '—'}</td>
                  <td className="py-2 text-gray-500">{h.question_ids.length}</td>
                  <td className="py-2">
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${h.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {h.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
