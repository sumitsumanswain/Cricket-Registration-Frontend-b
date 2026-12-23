import { lazy, Suspense } from 'react';
import HomePage from './Components/Homepage.jsx';
import Header from './Components/Header.jsx';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './App.css';

const Admin = lazy(() => import('./Components/Admin.jsx'));

function AdminRouteFallback() {
  return (
    <main className="route-loader" role="status" aria-live="polite">
      <div className="route-loader-spinner" aria-hidden="true" />
      <p>Loading admin tools…</p>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Suspense fallback={<AdminRouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/setup" element={<Admin />} />
          <Route path="/admin/dashboard" element={<Admin />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;
