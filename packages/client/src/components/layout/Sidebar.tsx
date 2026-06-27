import { NavLink } from 'react-router-dom';

const links = [
  { to: '/dsa', label: 'DSA Dashboard', icon: '🧠' },
  { to: '/dsa/questions', label: 'Questions', icon: '📋' },
  { to: '/visualiser', label: 'DP Visualiser', icon: '🌳' },
  { to: '/projects', label: 'Projects', icon: '🛠️' },
  { to: '/notes', label: 'Notes', icon: '📝' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 bg-gray-900 flex flex-col">
      <div className="px-5 py-5 border-b border-gray-700">
        <span className="text-white font-bold text-lg tracking-tight">DearDiary</span>
      </div>
      <nav className="flex-1 py-4 space-y-1 px-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/dsa'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span>{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
