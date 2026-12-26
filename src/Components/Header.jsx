import "./Header.css";
import { NavLink } from "react-router-dom";

function Header() {
  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="BPL - Bentapada Premier League home">
        <span className="brand-logo">BPL- Session(2)</span>
        <span className="brand-name">Bentapada Premier League</span>
      </NavLink>
      <nav className="header-nav" aria-label="Main navigation">
        <NavLink className={({ isActive }) => `nav-button${isActive ? " active" : ""}`} to="/" end>
          HOME
        </NavLink>
        <a
          className="nav-button"
          href="https://my-portfolio-eiomtcv8y-sumitdev.vercel.app/#home"
          target="_blank"
          rel="noopener noreferrer"
        >
          PORTFOLIO
        </a>
        <NavLink className={({ isActive }) => `nav-button${isActive ? " active" : ""}`} to="/admin">
          ADMIN
        </NavLink>
      </nav>
    </header>
  );
}
export default Header;
