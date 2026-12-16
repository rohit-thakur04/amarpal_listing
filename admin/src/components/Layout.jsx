import { NavLink, Navigate, Outlet, useLocation } from "react-router";
import { useLogout, useMe } from "../hooks/useAuth";
import { useSettings } from "../hooks/useSettings";
import Icon from "./Icon";
import { ErrorState, PageLoader } from "./ui";

const LINKS = [
  { to: "/", label: "Home", icon: "home", end: true },
  { to: "/projects", label: "Projects", icon: "folder" },
  { to: "/enquiries", label: "Enquiries", icon: "mail" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

function Logo() {
  return (
    <span className="flex items-center gap-3 text-lg font-bold">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber font-display text-base font-extrabold text-ink">AS</span>
      <span>
        Amarpal <em className="not-italic text-amber">Singh</em>
      </span>
    </span>
  );
}

export default function Layout() {
  const me = useMe();
  const location = useLocation();
  const logout = useLogout();
  const settings = useSettings({ enabled: me.isSuccess });

  if (me.isPending) return <PageLoader text="Opening your admin panel…" />;
  if (me.isError) {
    if (me.error?.response?.status === 401) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    return (
      <div className="mx-auto max-w-md p-6 pt-24">
        <ErrorState message="Cannot reach the server right now. It may be waking up, so please wait a moment." onRetry={() => me.refetch()} />
      </div>
    );
  }

  const site = settings.data?.websiteUrl;
  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-navy-2 p-5 md:flex">
        <Logo />
        <nav className="mt-10 flex flex-col gap-1">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-3 rounded-xl px-4 font-medium transition ${
                  isActive ? "bg-amber/10 text-amber" : "text-muted hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon name={l.icon} /> {l.label}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/projects/new" className="btn btn-primary mt-6">
          <Icon name="plus" /> Add project
        </NavLink>
        <div className="mt-auto space-y-1">
          {site && (
            <a href={site} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-muted hover:bg-white/5 hover:text-white">
              <Icon name="external" /> View website
            </a>
          )}
          <button onClick={() => logout.mutate()} className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-4 text-muted hover:bg-white/5 hover:text-white">
            <Icon name="logout" /> Log out
          </button>
          <p className="truncate px-4 pt-2 text-xs text-faint">{me.data.email}</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-navy/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
        {site && (
          <a href={site} target="_blank" rel="noreferrer" className="btn btn-ghost min-h-11 px-3 text-sm">
            Website <Icon name="external" size={16} />
          </a>
        )}
      </header>

      <main className="min-w-0 flex-1 px-4 pb-32 pt-6 md:px-10 md:pb-16 md:pt-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom navigation */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-navy-2/95 pt-1 backdrop-blur md:hidden">
        {LINKS.slice(0, 2).map((l) => (
          <BottomLink key={l.to} {...l} />
        ))}
        <NavLink to="/projects/new" className="flex flex-col items-center justify-center" aria-label="Add project">
          <span className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-amber text-ink shadow-[0_6px_20px_#f59e0b66]">
            <Icon name="plus" size={28} strokeWidth={2.4} />
          </span>
          <span className="mt-0.5 text-[11px] text-muted">Add</span>
        </NavLink>
        {LINKS.slice(2).map((l) => (
          <BottomLink key={l.to} {...l} />
        ))}
      </nav>
    </div>
  );
}

function BottomLink({ to, label, icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? "text-amber" : "text-muted"}`}
    >
      <Icon name={icon} size={22} />
      {label}
    </NavLink>
  );
}
