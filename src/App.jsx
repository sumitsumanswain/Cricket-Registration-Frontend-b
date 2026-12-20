import HomePage from './Components/Homepage.jsx';
import Admin from './Components/Admin.jsx';
import Header from './Components/Header.jsx';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './App.css';

function App() {
  return <BrowserRouter><Header /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/admin" element={<Admin />} />
    <Route path="/admin/setup" element={<Admin />} />
    <Route path="/admin/dashboard" element={<Admin />} />
  </Routes></BrowserRouter>;
}
export default App;
