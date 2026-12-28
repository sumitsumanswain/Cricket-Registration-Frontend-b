import { lazy, Suspense } from 'react';
import HomePage from './Components/Home-Page/Homepage.jsx';
import Header from './Components/Header/Header.jsx';
import Footer from './Components/Footer/Footer.jsx';
import AnnouncementPopup from './Components/Home-Page/AnnouncementPopup.jsx';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';

const Admin = lazy(() => import('./Components/Admin-Page/Admin.jsx'));

function AdminLoadingFallback() {
  return (
    <main className="route-loader" role="status" aria-live="polite">
      <div className="route-loader-spinner" aria-hidden="true" />
      <p>Loading Admin Panel…</p>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Header />
      <AnnouncementPopup />
      <Suspense fallback={<AdminLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/add-new" element={<HomePage />} />
          <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/setup" element={<Admin />} />
          <Route path="/admin/dashboard" element={<Admin />} />
        </Routes>
      </Suspense>
      <Footer />
    </BrowserRouter>
  );
}
export default App;
