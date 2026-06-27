import type {
  Question, Review, TopicStat, OverviewStat, NotificationPreview,
  NotificationLog, Project, ProjectEntry, Note, Config, Visualisation,
} from './types.js';

const BASE = '/api';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body: unknown) => request<T>('POST', path, body);
const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body);
const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, body);
const del = <T>(path: string) => request<T>('DELETE', path);

export const api = {
  dsa: {
    questions: (params?: { topic?: string; difficulty?: string; search?: string }) => {
      const qs = params ? '?' + new URLSearchParams(Object.fromEntries(
        Object.entries(params).filter(([, v]) => v)
      )) : '';
      return get<Question[]>(`/dsa/questions${qs}`);
    },
    question: (id: number) => get<Question>(`/dsa/questions/${id}`),
    addQuestion: (body: Omit<Question, 'id' | 'added_at' | 'is_active'>) =>
      post<Question>('/dsa/questions', body),
    updateQuestion: (id: number, body: Partial<Omit<Question, 'id' | 'added_at' | 'is_active'>>) =>
      put<Question>(`/dsa/questions/${id}`, body),
    deleteQuestion: (id: number) => del<{ ok: boolean }>(`/dsa/questions/${id}`),
    reviews: (params?: { question_id?: number; limit?: number }) => {
      const qs = params ? '?' + new URLSearchParams(
        Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]))
      ) : '';
      return get<Review[]>(`/dsa/reviews${qs}`);
    },
    addReview: (body: { question_id: number; outcome: Review['outcome']; time_taken?: number | null; notes?: string | null }) =>
      post<Review>('/dsa/reviews', body),
    topics: () => get<string[]>('/dsa/topics'),
  },

  stats: {
    topics: () => get<TopicStat[]>('/stats/topics'),
    overview: () => get<OverviewStat>('/stats/overview'),
  },

  notifications: {
    preview: () => get<NotificationPreview>('/notifications/preview'),
    sendNow: () => post<{ ok: boolean; error?: string }>('/notifications/send-now', {}),
    history: () => get<NotificationLog[]>('/notifications/history'),
  },

  projects: {
    list: () => get<Project[]>('/projects'),
    create: (body: Omit<Project, 'id' | 'created_at' | 'entry_count' | 'last_logged_at'>) =>
      post<Project>('/projects', body),
    update: (id: number, body: Partial<Project>) => put<Project>(`/projects/${id}`, body),
    delete: (id: number) => del<{ ok: boolean }>(`/projects/${id}`),
    entries: (id: number) => get<ProjectEntry[]>(`/projects/${id}/entries`),
    addEntry: (id: number, body: Omit<ProjectEntry, 'id' | 'project_id' | 'logged_at'>) =>
      post<ProjectEntry>(`/projects/${id}/entries`, body),
    deleteEntry: (entryId: number) => del<{ ok: boolean }>(`/projects/entries/${entryId}`),
  },

  notes: {
    list: (params?: { search?: string; tag?: string }) => {
      const qs = params ? '?' + new URLSearchParams(Object.fromEntries(
        Object.entries(params).filter(([, v]) => v)
      )) : '';
      return get<Note[]>(`/notes${qs}`);
    },
    get: (id: number) => get<Note>(`/notes/${id}`),
    create: (body: { title: string; content: string; tags?: string[] }) =>
      post<Note>('/notes', body),
    update: (id: number, body: { title?: string; content?: string; tags?: string[] }) =>
      put<Note>(`/notes/${id}`, body),
    delete: (id: number) => del<{ ok: boolean }>(`/notes/${id}`),
  },

  config: {
    get: () => get<Config>('/config'),
    update: (body: Partial<Config>) => patch<Config>('/config', body),
  },

  visualiser: {
    list: (params?: { question_id?: number }) => {
      const qs = params ? '?' + new URLSearchParams(
        Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]))
      ) : '';
      return get<Visualisation[]>(`/visualiser${qs}`);
    },
    get: (id: number) => get<Visualisation>(`/visualiser/${id}`),
    create: (body: { title: string; tree_json: string; question_id?: number | null }) =>
      post<Visualisation>('/visualiser', body),
    update: (id: number, body: { title?: string; tree_json?: string; question_id?: number | null }) =>
      put<Visualisation>(`/visualiser/${id}`, body),
    delete: (id: number) => del<{ ok: boolean }>(`/visualiser/${id}`),
  },
};
