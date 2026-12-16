import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import Icon from "../components/Icon";
import { ErrorState, PageLoader } from "../components/ui";
import { useSettings } from "../hooks/useSettings";
import { api, errorMessage } from "../lib/api";
import { ENQUIRY_STATUS, formatDateTime } from "../lib/format";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: async () => (await api.get("/admin/stats")).data });
  const settings = useSettings();

  if (stats.isPending) return <PageLoader />;
  if (stats.isError) return <ErrorState message={errorMessage(stats.error)} onRetry={() => stats.refetch()} />;
  const s = stats.data;

  const tiles = [
    { label: "Current", sub: "Selling now", value: s.current, to: "/projects?tab=current", color: "text-emerald-300" },
    { label: "Upcoming", sub: "Coming soon", value: s.upcoming, to: "/projects?tab=upcoming", color: "text-sky-300" },
    { label: "Past", sub: "Completed", value: s.past, to: "/projects?tab=past", color: "text-zinc-300" },
    { label: "Drafts", sub: "Not on website", value: s.drafts, to: "/projects?tab=drafts", color: "text-muted" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-muted">{greeting()},</p>
        <h1 className="font-display text-3xl font-bold md:text-4xl">Amarpal 👋</h1>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/projects/new" className="btn btn-primary min-h-14 text-lg">
          <Icon name="plus" /> Add a new project
        </Link>
        {settings.data?.websiteUrl ? (
          <a href={settings.data.websiteUrl} target="_blank" rel="noreferrer" className="btn btn-outline min-h-14 text-lg">
            View live website <Icon name="external" />
          </a>
        ) : (
          <Link to="/settings" className="btn btn-outline min-h-14">
            Add your website address in Settings
          </Link>
        )}
      </div>

      <section>
        <h2 className="section-title mb-3">Your projects</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map((t) => (
            <Link key={t.label} to={t.to} className="card p-5 transition hover:border-amber/40 hover:bg-card-hover">
              <p className={`font-display text-4xl font-extrabold ${t.color}`}>{t.value}</p>
              <p className="mt-2 font-semibold">{t.label}</p>
              <p className="text-sm text-faint">{t.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-title">Enquiries</h2>
          <Link to="/enquiries" className="text-amber hover:underline">
            See all →
          </Link>
        </div>
        <Link to="/enquiries?tab=new" className="card mb-3 flex items-center gap-4 p-5 transition hover:border-amber/40">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber/10 font-display text-3xl font-extrabold text-amber">{s.newEnquiries}</span>
          <div>
            <p className="font-semibold">New {s.newEnquiries === 1 ? "enquiry" : "enquiries"} to reply to</p>
            <p className="text-sm text-faint">{s.totalEnquiries} in total</p>
          </div>
        </Link>
        {s.recentEnquiries.length === 0 ? (
          <p className="card p-5 text-muted">No enquiries yet. When someone sends the form on your website, it appears here.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {s.recentEnquiries.map((e) => (
              <li key={e._id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{e.name}</p>
                  <p className="truncate text-sm text-faint">
                    {formatDateTime(e.createdAt)} · {e.project?.title || e.interest || "General enquiry"}
                  </p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ENQUIRY_STATUS[e.status].badge}`}>
                  {ENQUIRY_STATUS[e.status].label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
