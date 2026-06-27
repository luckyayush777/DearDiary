import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar.js';
import DsaDashboard from './pages/DsaDashboard.js';
import QuestionsList from './pages/QuestionsList.js';
import ProjectsPage from './pages/ProjectsPage.js';
import NotesPage from './pages/NotesPage.js';
import SettingsPage from './pages/SettingsPage.js';
import VisualiserPage from './pages/VisualiserPage.js';

export default function App() {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/dsa" replace />} />
          <Route path="/dsa" element={<DsaDashboard />} />
          <Route path="/dsa/questions" element={<QuestionsList />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/visualiser" element={<VisualiserPage />} />
        </Routes>
      </main>
    </div>
  );
}
