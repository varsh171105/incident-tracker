import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import EditIncidentPage from './pages/EditIncidentPage.jsx';
import IncidentDetailPage from './pages/IncidentDetailPage.jsx';
import IncidentsPage from './pages/IncidentsPage.jsx';
import NewIncidentPage from './pages/NewIncidentPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="incidents/new" element={<NewIncidentPage />} />
        <Route path="incidents/:id" element={<IncidentDetailPage />} />
        <Route path="incidents/:id/edit" element={<EditIncidentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
