import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import Badge from '../components/ui/Badge.js';
import MarkdownViewer from '../components/ui/MarkdownViewer.js';
import type { Project } from '../lib/types.js';

const moodEmoji: Record<string, string> = { great: '😊', okay: '😐', blocked: '😤' };

function fmtDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

function fmtTime(mins: number | null) {
  if (!mins) return null;
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function ProjectsPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newRepo, setNewRepo] = useState('');
  const [newColor, setNewColor] = useState('#6366f1');
  const [entrySummary, setEntrySummary] = useState('');
  const [entryTime, setEntryTime] = useState('');
  const [entryMood, setEntryMood] = useState<'great' | 'okay' | 'blocked' | ''>('');

  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: api.projects.list });
  const { data: entries = [] } = useQuery({
    queryKey: ['entries', selected],
    queryFn: () => api.projects.entries(selected!),
    enabled: selected !== null,
  });

  const selectedProject = projects.find((p) => p.id === selected);

  const createProject = useMutation({
    mutationFn: () => api.projects.create({ name: newName, description: newDesc || null, repo_url: newRepo || null, color: newColor, status: 'active' }),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      setSelected(p.id);
      setShowForm(false);
      setNewName(''); setNewDesc(''); setNewRepo(''); setNewColor('#6366f1');
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Project['status'] }) => api.projects.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });

  const addEntry = useMutation({
    mutationFn: () => api.projects.addEntry(selected!, {
      summary: entrySummary,
      time_spent: entryTime ? parseInt(entryTime) : null,
      mood: entryMood || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries', selected] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      setEntrySummary(''); setEntryTime(''); setEntryMood('');
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: number) => api.projects.deleteEntry(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['entries', selected] }),
  });

  return (
    <div className="flex h-full">
      {/* Left panel */}
      <div className="w-64 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h1 className="font-semibold text-gray-900">Projects</h1>
          <button onClick={() => setShowForm(true)} className="text-xs px-2 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">+ New</button>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              className={`w-full text-left px-4 py-3 flex items-start gap-2 hover:bg-gray-50 transition-colors ${selected === p.id ? 'bg-indigo-50' : ''}`}
            >
              <span className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{ backgroundColor: p.color }} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                <Badge label={p.status} variant="status" />
              </div>
            </button>
          ))}
          {projects.length === 0 && <p className="text-xs text-gray-400 px-4 py-3">No projects yet</p>}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 overflow-y-auto">
        {!selectedProject ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            Select a project to view details
          </div>
        ) : (
          <div className="p-6 max-w-3xl mx-auto space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedProject.color }} />
                  <h2 className="text-xl font-bold text-gray-900">{selectedProject.name}</h2>
                </div>
                {selectedProject.description && <p className="text-sm text-gray-500 mt-1">{selectedProject.description}</p>}
                {selectedProject.repo_url && (
                  <a href={selectedProject.repo_url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline mt-1 inline-block">
                    {selectedProject.repo_url}
                  </a>
                )}
              </div>
              <div className="flex gap-1">
                {(['active', 'paused', 'completed'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus.mutate({ id: selectedProject.id, status: s })}
                    className={`px-2 py-1 rounded text-xs font-medium ${selectedProject.status === s ? 'bg-indigo-600 text-white' : 'border border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Log entry form */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-700">Log Today's Progress</h3>
              <textarea
                value={entrySummary}
                onChange={(e) => setEntrySummary(e.target.value)}
                placeholder="What did you work on? (markdown supported)"
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono"
              />
              <div className="flex gap-3 items-center">
                <input
                  type="number"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  placeholder="Minutes spent"
                  className="w-36 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex gap-1">
                  {(['great', 'okay', 'blocked'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setEntryMood(entryMood === m ? '' : m)}
                      className={`px-2 py-1 rounded text-sm border ${entryMood === m ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'}`}
                      title={m}
                    >
                      {moodEmoji[m]}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => { if (entrySummary.trim()) addEntry.mutate(); }}
                  disabled={!entrySummary.trim() || addEntry.isPending}
                  className="ml-auto px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {addEntry.isPending ? 'Saving...' : 'Log'}
                </button>
              </div>
            </div>

            {/* Entries */}
            <div className="space-y-3">
              {entries.map((e) => (
                <div key={e.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{fmtDate(e.logged_at)}</span>
                      {e.time_spent && <span className="bg-gray-100 px-1.5 py-0.5 rounded">{fmtTime(e.time_spent)}</span>}
                      {e.mood && <span title={e.mood}>{moodEmoji[e.mood]}</span>}
                    </div>
                    <button onClick={() => deleteEntry.mutate(e.id)} className="text-xs text-red-400 hover:text-red-600">Delete</button>
                  </div>
                  <MarkdownViewer content={e.summary} />
                </div>
              ))}
              {entries.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No entries yet</p>}
            </div>
          </div>
        )}
      </div>

      {/* New project modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-sm p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">New Project</h2>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Project name *" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <input value={newRepo} onChange={(e) => setNewRepo(e.target.value)} placeholder="Repo URL" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Color</label>
              <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} className="w-10 h-8 rounded border border-gray-200 cursor-pointer" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
              <button onClick={() => { if (newName.trim()) createProject.mutate(); }} disabled={!newName.trim() || createProject.isPending} className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                {createProject.isPending ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
