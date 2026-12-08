import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      <header className="header">
        <NavLink to="/" className="logo">TeamFinder</NavLink>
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
              <NavLink to="/inbox">Заявки</NavLink>
              <NavLink to="/profile">{user.full_name}</NavLink>
              <button type="button" className="btn btn-light" onClick={handleLogout}>Выйти</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Войти</NavLink>
              <NavLink to="/register">Регистрация</NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <footer className="footer">TeamFinder · дипломный проект</footer>
    </>
  );
}
