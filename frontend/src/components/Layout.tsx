import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { LogoutIcon, MenuIcon, TicketIcon, XIcon } from './Icons';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${className}`}>
      <span className="grid size-8 -rotate-6 place-items-center rounded-lg bg-coral text-white shadow-[0_2px_0_var(--color-coral-dark)]">
        <TicketIcon className="size-5" />
      </span>
      <span>
        front<span className="text-coral">row</span>
      </span>
    </span>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'}`;

/** App shell for signed-in pages: top navigation + routed content. */
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
        My bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
          Manage events
        </NavLink>
      )}
    </>
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <NavLink to="/" aria-label="Front Row home">
            <Logo />
          </NavLink>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-ink-soft">{isAdmin ? 'Administrator' : user?.email}</p>
            </div>
            <button type="button" onClick={logout} className="btn btn-ghost px-3" aria-label="Log out" title="Log out">
              <LogoutIcon />
            </button>
          </div>
          <button type="button" className="btn btn-ghost px-3 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <XIcon /> : <MenuIcon />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-ink/10 px-4 py-3 md:hidden" aria-label="Mobile">
            {links}
            <button type="button" onClick={logout} className="btn btn-ghost mt-2 justify-start">
              <LogoutIcon /> Log out ({user?.name})
            </button>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
