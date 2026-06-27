interface BadgeProps {
  label: string;
  variant: 'difficulty' | 'outcome' | 'status' | 'mood';
}

const difficultyColors: Record<string, string> = {
  Easy: 'bg-green-100 text-green-800',
  Medium: 'bg-yellow-100 text-yellow-800',
  Hard: 'bg-red-100 text-red-800',
};

const outcomeColors: Record<string, string> = {
  solved: 'bg-green-100 text-green-800',
  struggled: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
};

const statusColors: Record<string, string> = {
  active: 'bg-indigo-100 text-indigo-800',
  paused: 'bg-gray-100 text-gray-600',
  completed: 'bg-green-100 text-green-800',
};

const moodColors: Record<string, string> = {
  great: 'bg-green-100 text-green-800',
  okay: 'bg-yellow-100 text-yellow-800',
  blocked: 'bg-red-100 text-red-800',
};

export default function Badge({ label, variant }: BadgeProps) {
  const map = { difficulty: difficultyColors, outcome: outcomeColors, status: statusColors, mood: moodColors }[variant];
  const cls = map[label] ?? 'bg-gray-100 text-gray-600';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}
