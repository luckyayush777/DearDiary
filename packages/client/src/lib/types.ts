export interface Question {
  id: number;
  title: string;
  url: string | null;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  notes: string | null;
  added_at: number;
  is_active: number;
  last_reviewed_at?: number | null;
  last_outcome?: 'solved' | 'struggled' | 'failed' | null;
  total_reviews?: number;
}

export interface Review {
  id: number;
  question_id: number;
  reviewed_at: number;
  outcome: 'solved' | 'struggled' | 'failed';
  time_taken: number | null;
  notes: string | null;
}

export interface TopicStat {
  topic: string;
  solve_rate: number | null;
  total_questions: number;
  reviews_in_window: number;
  is_weak: boolean;
}

export interface OverviewStat {
  total_questions: number;
  reviewed_today: number;
  solve_rate_30d: number;
  streak_days: number;
}

export interface NotificationPreviewQuestion {
  id: number;
  title: string;
  url: string | null;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  last_outcome: 'solved' | 'struggled' | 'failed' | null;
}

export interface NotificationPreview {
  questions: NotificationPreviewQuestion[];
  weak_topics: Array<{ topic: string; solve_rate: number | null }>;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  repo_url: string | null;
  status: 'active' | 'paused' | 'completed';
  created_at: number;
  color: string;
  entry_count?: number;
  last_logged_at?: number | null;
}

export interface ProjectEntry {
  id: number;
  project_id: number;
  logged_at: number;
  summary: string;
  time_spent: number | null;
  mood: 'great' | 'okay' | 'blocked' | null;
}

export interface Note {
  id: number;
  title: string;
  content: string;
  tags: string[];
  created_at: number;
  updated_at: number;
}

export interface NotificationLog {
  id: number;
  sent_at: number;
  topics_sent: string[];
  question_ids: number[];
  status: 'success' | 'failed';
  error_msg: string | null;
}

export type Config = Record<string, string>;

export interface Visualisation {
  id: number;
  title: string;
  tree_json: string;
  question_id: number | null;
  created_at: number;
  updated_at: number;
}
