import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="top-nav">
        <NavLink to="/" className="brand">
          GRE Vocabulary
        </NavLink>
        <nav className="nav-links">
          {user ? (
            <>
              <NavLink to="/memorize">Memorize</NavLink>
              <NavLink to="/search">Search</NavLink>
              <span className="nav-user">Hi, {user.username}</span>
              <button type="button" className="btn btn-ghost" onClick={() => logout()}>
                Logout
              </button>
            </>
          ) : (
            <NavLink to="/login">Login</NavLink>
          )}
        </nav>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
