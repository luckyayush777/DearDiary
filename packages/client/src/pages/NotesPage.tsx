import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import MarkdownViewer from '../components/ui/MarkdownViewer.js';
import type { Note } from '../lib/types.js';

function fmtDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

export default function NotesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');
  const [preview, setPreview] = useState(true);

  const { data: notes = [] } = useQuery({
    queryKey: ['notes', search, tagFilter],
    queryFn: () => api.notes.list({ search: search || undefined, tag: tagFilter || undefined }),
  });

  const selectedNote = notes.find((n) => n.id === selected) ?? null;

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return [...set].sort();
  }, [notes]);

  const saveNote = useMutation({
    mutationFn: () => {
      const tags = editTags.split(',').map((t) => t.trim()).filter(Boolean);
      if (selected) {
        return api.notes.update(selected, { title: editTitle, content: editContent, tags });
      } else {
        return api.notes.create({ title: editTitle, content: editContent, tags });
      }
    },
    onSuccess: (note) => {
      qc.invalidateQueries({ queryKey: ['notes'] });
      setSelected(note.id);
      setEditing(false);
    },
  });

  const deleteNote = useMutation({
    mutationFn: (id: number) => api.notes.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes'] });
      setSelected(null);
    },
  });

  const startEdit = (note?: Note) => {
    if (note) {
      setEditTitle(note.title);
      setEditContent(note.content);
      setEditTags(note.tags.join(', '));
      setSelected(note.id);
    } else {
      setEditTitle('');
      setEditContent('');
      setEditTags('');
      setSelected(null);
    }
    setEditing(true);
    setPreview(false);
  };

  return (
    <div className="flex h-full">
      {/* Left panel */}
      <div className="w-64 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-100 space-y-2">
          <div className="flex items-center justify-between">
            <h1 className="font-semibold text-gray-900">Notes</h1>
            <button onClick={() => startEdit()} className="text-xs px-2 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">+ New</button>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setTagFilter('')}
                className={`text-xs px-1.5 py-0.5 rounded ${!tagFilter ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                All
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  onClick={() => setTagFilter(tagFilter === t ? '' : t)}
                  className={`text-xs px-1.5 py-0.5 rounded ${tagFilter === t ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {notes.map((n) => (
            <button
              key={n.id}
              onClick={() => { setSelected(n.id); setEditing(false); }}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 ${selected === n.id ? 'bg-indigo-50' : ''}`}
            >
              <p className="text-sm font-medium text-gray-800 truncate">{n.title}</p>
              <p className="text-xs text-gray-400 mt-0.5">{fmtDate(n.updated_at)}</p>
              {n.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {n.tags.map((t) => (
                    <span key={t} className="text-xs bg-gray-100 text-gray-600 px-1 rounded">{t}</span>
                  ))}
                </div>
              )}
            </button>
          ))}
          {notes.length === 0 && <p className="text-xs text-gray-400 px-4 py-3">No notes yet</p>}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {!selectedNote && !editing ? (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Select a note or create one
          </div>
        ) : editing ? (
          <div className="flex-1 flex flex-col p-5 gap-3 overflow-hidden">
            <div className="flex items-center gap-3">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Note title"
                className="flex-1 border-b border-gray-200 pb-1 text-lg font-semibold focus:outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                <button onClick={() => setPreview(!preview)} className={`text-xs px-2 py-1 rounded border ${preview ? 'border-indigo-500 text-indigo-600' : 'border-gray-200 text-gray-500'}`}>
                  Preview
                </button>
                <button onClick={() => setEditing(false)} className="text-xs px-2 py-1 rounded border border-gray-200 text-gray-500">Cancel</button>
                <button
                  onClick={() => saveNote.mutate()}
                  disabled={!editTitle.trim() || saveNote.isPending}
                  className="text-xs px-3 py-1 rounded bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saveNote.isPending ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
            <input
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              placeholder="Tags (comma separated)"
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-64"
            />
            <div className={`flex-1 overflow-hidden ${preview ? 'grid grid-cols-2 gap-4' : ''}`}>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Write in markdown..."
                className="h-full w-full border border-gray-200 rounded-lg p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
              {preview && (
                <div className="border border-gray-200 rounded-lg p-4 overflow-y-auto">
                  <MarkdownViewer content={editContent} />
                </div>
              )}
            </div>
          </div>
        ) : selectedNote ? (
          <div className="flex-1 overflow-y-auto">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{selectedNote.title}</h2>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-gray-400">{fmtDate(selectedNote.updated_at)}</span>
                  {selectedNote.tags.map((t) => (
                    <span key={t} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{t}</span>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startEdit(selectedNote)} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">Edit</button>
                <button onClick={() => { if (confirm('Delete this note?')) deleteNote.mutate(selectedNote.id); }} className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50">Delete</button>
              </div>
            </div>
            <div className="p-5">
              <MarkdownViewer content={selectedNote.content} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
