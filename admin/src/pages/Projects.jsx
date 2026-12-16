import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link, useSearchParams } from "react-router";
import Icon from "../components/Icon";
import { EmptyState, ErrorState, PageHeader, PageLoader, StatusBadge, Toggle } from "../components/ui";
import { api, errorMessage } from "../lib/api";
import { thumb } from "../lib/format";

const TABS = [
  { key: "current", label: "Current", empty: "No current projects on the website." },
  { key: "upcoming", label: "Upcoming", empty: "No upcoming launches on the website." },
  { key: "past", label: "Past", empty: "No past projects yet. Use “Move to Past” when a project is finished." },
  { key: "drafts", label: "Drafts", empty: "No drafts. Drafts are projects that are saved but not shown on the website." },
];

const inTab = (p, tab) => (tab === "drafts" ? !p.isPublished : p.isPublished && p.status === tab);

export default function Projects() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "current";
  const [search, setSearch] = useState("");

  const projects = useQuery({ queryKey: ["projects"], queryFn: async () => (await api.get("/admin/projects")).data });

  const patch = useMutation({
    mutationFn: ({ id, action, body }) => api.patch(`/admin/projects/${id}/${action}`, body),
    onSuccess: (_d, { message }) => toast.success(message),
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const reorder = useMutation({
    mutationFn: (ids) => api.put("/admin/projects/reorder", { ids }),
    onSuccess: () => toast.success("Order saved"),
    onError: (err) => {
      toast.error(errorMessage(err));
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const all = projects.data || [];
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, all.filter((p) => inTab(p, t.key)).length])), [all]);
  const q = search.trim().toLowerCase();
  const list = all.filter(
    (p) => inTab(p, tab) && (!q || [p.title, p.location, p.developer].some((f) => f?.toLowerCase().includes(q)))
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const ids = list.map((p) => p._id);
    const newIds = arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id));
    // Update the screen straight away, then save.
    qc.setQueryData(["projects"], (old) => {
      const pos = Object.fromEntries(newIds.map((id, i) => [id, i]));
      return old.map((p) => (p._id in pos ? { ...p, sortOrder: pos[p._id] } : p)).sort((a, b) => a.sortOrder - b.sortOrder);
    });
    reorder.mutate(newIds);
  };

  const currentTab = TABS.find((t) => t.key === tab);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Add, update and arrange the projects on your website."
        actions={
          <Link to="/projects/new" className="btn btn-primary hidden md:inline-flex">
            <Icon name="plus" /> Add project
          </Link>
        }
      />

      <div className="-mx-4 mb-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div role="tablist" className="inline-flex min-w-full gap-1 rounded-2xl border border-line bg-navy-2 p-1 md:min-w-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setParams({ tab: t.key }, { replace: true })}
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 font-semibold transition ${
                tab === t.key ? "bg-amber text-ink" : "text-muted hover:text-white"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-2 text-xs ${tab === t.key ? "bg-ink/15" : "bg-white/5"}`}>{counts[t.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative mb-5">
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-12" type="search" placeholder="Search by name, place or developer" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {projects.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card flex h-28 animate-pulse gap-4 p-3">
              <div className="w-28 rounded-xl bg-navy" />
              <div className="flex-1 space-y-3 py-2">
                <div className="h-4 w-1/2 rounded bg-navy" />
                <div className="h-3 w-1/3 rounded bg-navy" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.isError ? (
        <ErrorState message={errorMessage(projects.error)} onRetry={() => projects.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          title={q ? "No matches" : `No ${currentTab.label.toLowerCase()} projects`}
          text={q ? "Try a different word." : currentTab.empty}
          action={
            !q && (
              <Link to="/projects/new" className="btn btn-primary">
                <Icon name="plus" /> Add project
              </Link>
            )
          }
        />
      ) : (
        <>
          {!q && list.length > 1 && <p className="mb-3 text-sm text-faint">Tip: hold the ⠿ handle and drag to change the order on the website.</p>}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={list.map((p) => p._id)} strategy={verticalListSortingStrategy}>
              <ul className="space-y-3">
                {list.map((p) => (
                  <ProjectCard key={p._id} project={p} canDrag={!q} onPatch={(action, body, message) => patch.mutate({ id: p._id, action, body, message })} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}
    </div>
  );
}

function ProjectCard({ project: p, canDrag, onPatch }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p._id, disabled: !canDrag });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card relative flex gap-3 p-3 ${isDragging ? "z-10 border-amber shadow-2xl" : ""}`}
    >
      {canDrag && (
        <button
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${p.title}`}
          className="grid w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-faint hover:bg-white/5 hover:text-white"
        >
          <Icon name="grip" />
        </button>
      )}
      <Link to={`/projects/${p._id}`} className="block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-navy sm:h-28 sm:w-36">
        {p.coverImage?.url ? (
          <img src={thumb(p.coverImage.url, 300)} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <span className="grid h-full place-items-center text-faint">
            <Icon name="image" size={28} />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-2">
          <Link to={`/projects/${p._id}`} className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-semibold hover:text-amber">{p.title}</h3>
            <p className="truncate text-sm text-faint">{[p.developer, p.location].filter(Boolean).join(" · ") || "No location yet"}</p>
          </Link>
          <button
            onClick={() => onPatch("feature", { isFeatured: !p.isFeatured }, p.isFeatured ? "Removed from the top spot" : `${p.title} is now the featured project`)}
            aria-label={p.isFeatured ? "Featured project (tap to remove)" : "Make this the featured project"}
            title={p.isFeatured ? "Featured project" : "Make featured"}
            className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl transition hover:bg-white/5 ${p.isFeatured ? "text-amber" : "text-faint"}`}
          >
            <Icon name="star" filled={p.isFeatured} size={22} />
          </button>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2">
          <StatusBadge status={p.status} />
          <label className="flex items-center gap-2 text-sm text-muted">
            <Toggle
              checked={p.isPublished}
              label="Show on website"
              onChange={(v) => onPatch("publish", { isPublished: v }, v ? `${p.title} is now on the website` : `${p.title} is hidden from the website`)}
            />
            {p.isPublished ? "On website" : "Hidden"}
          </label>
          {p.status !== "past" && (
            <button
              onClick={() => onPatch("status", { status: "past" }, `${p.title} moved to Past projects`)}
              className="ml-auto flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line-light px-3 text-sm text-muted hover:border-amber hover:text-amber"
            >
              <Icon name="archive" size={16} /> Move to Past
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
