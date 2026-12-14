import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePendingCount from "../hooks/usePendingCount";
import Avatar from "./Avatar";

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const pending = usePendingCount(user, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <NavLink to="/" className="logo">
            <span className="logo-mark" aria-hidden="true">TF</span> TeamFinder
          </NavLink>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen(!open)}
          >
            Меню
          </button>
          <nav id="main-nav" className={`nav ${open ? "nav-open" : ""}`} aria-label="Главное меню" onClick={() => setOpen(false)}>
            {user ? (
              <>
                <NavLink to="/teams">Команды</NavLink>
                <NavLink to="/students">Найти тиммейта</NavLink>
                <NavLink to="/teachers">Преподаватели</NavLink>
                <NavLink to="/inbox">
                  Заявки
                  {pending > 0 && <span className="nav-badge" aria-label={`ждут решения: ${pending}`}>{pending}</span>}
                </NavLink>
                <span className="nav-divider" aria-hidden="true" />
                <NavLink to="/profile" className="nav-user">
                  <Avatar name={user.full_name} size="sm" /> {user.full_name}
                </NavLink>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>Выйти</button>
              </>
            ) : (
              <>
                <NavLink to="/login">Войти</NavLink>
                <NavLink to="/register">Регистрация</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <footer className="footer">TeamFinder · поиск команды для диплома и хакатона</footer>
    </>
  );
}
