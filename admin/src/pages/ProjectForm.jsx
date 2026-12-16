import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import { z } from "zod";
import Icon from "../components/Icon";
import { BrochureField, ChipsField, GalleryField, ImageField, ListField, VideosField } from "../components/MediaFields";
import { ConfirmDialog, ErrorState, Field, PageLoader, Spinner, StatusBadge, Toggle } from "../components/ui";
import { api, errorMessage } from "../lib/api";
import { toDateInput } from "../lib/format";
import { discardUpload } from "../lib/upload";

const schema = z.object({
  title: z.string().trim().min(1, "Please enter the project name.").max(120, "Name is too long."),
  developer: z.string().trim().max(120),
  subtitle: z.string().trim().max(120),
  tagline: z.string().trim().max(160, "Tagline is too long (max 160 characters)."),
  description: z.string().trim().max(3000, "Description is too long."),
  status: z.enum(["current", "upcoming", "past"]),
  pastBadge: z.enum(["delivered", "sold-out"]),
  categories: z.array(z.string()),
  location: z.string().trim().max(200),
  reraNumber: z.string().trim().max(200),
  priceRange: z.string().trim().max(80),
  launchDate: z.string(),
  possessionDate: z.string(),
  coverImage: z.any().nullable(),
  gallery: z.array(z.any()),
  videos: z.array(z.any()),
  brochure: z.any().nullable(),
  highlights: z.array(z.string()),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
});

const EMPTY = {
  title: "",
  developer: "",
  subtitle: "",
  tagline: "",
  description: "",
  status: "current",
  pastBadge: "delivered",
  categories: [],
  location: "",
  reraNumber: "",
  priceRange: "",
  launchDate: "",
  possessionDate: "",
  coverImage: null,
  gallery: [],
  videos: [],
  brochure: null,
  highlights: [],
  isFeatured: false,
  isPublished: false,
};

const pickMedia = (m) => (m ? { url: m.url, publicId: m.publicId || "", resourceType: m.resourceType || "image" } : null);

function toForm(p) {
  return {
    ...EMPTY,
    ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])),
    launchDate: toDateInput(p.launchDate),
    possessionDate: toDateInput(p.possessionDate),
    coverImage: pickMedia(p.coverImage),
    brochure: pickMedia(p.brochure),
    gallery: (p.gallery || []).map(pickMedia),
    videos: (p.videos || []).map((v) => ({ url: v.url, publicId: v.publicId || "", type: v.type, title: v.title || "", caption: v.caption || "" })),
  };
}

function toPayload(values) {
  return {
    ...values,
    highlights: values.highlights.map((h) => h.trim()).filter(Boolean),
    launchDate: values.launchDate || null,
    possessionDate: values.possessionDate || null,
  };
}

const STATUS_OPTIONS = [
  { value: "current", label: "Current", sub: "Selling now" },
  { value: "upcoming", label: "Upcoming", sub: "Launching soon" },
  { value: "past", label: "Past", sub: "Completed / sold" },
];

function Section({ title, subtitle, children }) {
  return (
    <section className="card space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-faint">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export default function ProjectForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const allowLeave = useRef(false);
  const savedMedia = useRef(new Set()); // files already saved with the project

  const project = useQuery({
    queryKey: ["project", id],
    queryFn: async () => (await api.get(`/admin/projects/${id}`)).data,
    enabled: !isNew,
    refetchOnWindowFocus: false,
  });

  const { register, control, handleSubmit, reset, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });
  const { errors, isDirty, isSubmitting } = formState;

  useEffect(() => {
    if (project.data) {
      const values = toForm(project.data);
      reset(values);
      rememberSaved(values);
    }
  }, [project.data, reset]);

  function rememberSaved(values) {
    const ids = [values.coverImage, values.brochure, ...values.gallery, ...values.videos].filter(Boolean).map((m) => m.publicId);
    savedMedia.current = new Set(ids.filter(Boolean));
  }

  // Delete a file straight away only if it was uploaded on this page and never saved.
  const onDiscard = (media) => {
    if (media?.publicId && !savedMedia.current.has(media.publicId)) discardUpload(media);
  };

  // ----- Unsaved changes warning -----
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && !allowLeave.current && currentLocation.pathname !== nextLocation.pathname
  );
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const status = watch("status");
  const isPublished = watch("isPublished");
  const title = watch("title");

  const save = (publish) =>
    handleSubmit(
      async (values) => {
        const body = toPayload({ ...values, isPublished: publish });
        try {
          const { data } = isNew ? await api.post("/admin/projects", body) : await api.put(`/admin/projects/${id}`, body);
          const formValues = toForm(data);
          reset(formValues);
          rememberSaved(formValues);
          qc.invalidateQueries({ queryKey: ["projects"] });
          qc.invalidateQueries({ queryKey: ["stats"] });
          qc.setQueryData(["project", data._id], data);
          toast.success(publish ? "Saved. It is live on your website ✓" : "Saved as draft (not on the website)");
          if (isNew) {
            allowLeave.current = true;
            navigate(`/projects/${data._id}`, { replace: true });
          }
        } catch (err) {
          toast.error(errorMessage(err));
        }
      },
      () => {
        toast.error("Please fix the highlighted fields.");
        document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    )();

  const moveToPast = () => {
    setValue("status", "past", { shouldDirty: true });
    save(isPublished);
  };

  const onDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/projects/${id}`);
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Project deleted");
      allowLeave.current = true;
      navigate("/projects", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (!isNew && project.isPending) return <PageLoader text="Opening project…" />;
  if (!isNew && project.isError)
    return <ErrorState message={errorMessage(project.error)} onRetry={() => project.refetch()} />;

  const err = (name) => errors[name]?.message;

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate className="pb-28">
      <div className="mb-6">
        <Link to="/projects" className="mb-3 inline-flex min-h-11 items-center gap-1 text-muted hover:text-white">
          <Icon name="back" /> All projects
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold md:text-4xl">{isNew ? "Add a project" : title || "Edit project"}</h1>
          {!isNew && <StatusBadge status={project.data.status} published={project.data.isPublished} />}
        </div>
        {!isNew && project.data.status !== "past" && (
          <button type="button" onClick={moveToPast} disabled={isSubmitting} className="btn btn-outline mt-4">
            <Icon name="archive" /> Move to Past (project finished)
          </button>
        )}
      </div>

      <div className="space-y-5">
        <Section title="Basic details">
          <Field label="Project name *" htmlFor="title" error={err("title")}>
            <input id="title" className="input" placeholder="e.g. Vantaje" aria-invalid={!!errors.title} {...register("title")} />
          </Field>

          <Field label="Where is this project now?">
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <div className="grid grid-cols-3 gap-2" role="radiogroup">
                  {STATUS_OPTIONS.map((o) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={field.value === o.value}
                      key={o.value}
                      onClick={() => field.onChange(o.value)}
                      className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 text-center transition ${
                        field.value === o.value ? "border-amber bg-amber/10 text-amber" : "border-line text-muted hover:border-line-light"
                      }`}
                    >
                      <span className="font-semibold">{o.label}</span>
                      <span className="text-xs opacity-80">{o.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            />
          </Field>

          {status === "past" && (
            <Field label="Badge shown on the website">
              <select className="input" {...register("pastBadge")}>
                <option value="delivered">Delivered</option>
                <option value="sold-out">Sold out</option>
              </select>
            </Field>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Developer / builder" htmlFor="developer" error={err("developer")}>
              <input id="developer" className="input" placeholder="e.g. Aura" {...register("developer")} />
            </Field>
            <Field label="Project type" htmlFor="subtitle" hint="A short label, e.g. Luxury Lifestyle Walk" error={err("subtitle")}>
              <input id="subtitle" className="input" {...register("subtitle")} />
            </Field>
          </div>
          <Field label="Location" htmlFor="location" error={err("location")}>
            <input id="location" className="input" placeholder="e.g. Sohna Road, Sector 48, Gurugram" {...register("location")} />
          </Field>
          <Field label="Tagline" htmlFor="tagline" hint="One catchy line" error={err("tagline")}>
            <input id="tagline" className="input" placeholder="e.g. Business. Leisure. Everything in motion." {...register("tagline")} />
          </Field>
          <Field label="About the project" htmlFor="description" hint="2–4 sentences about the project" error={err("description")}>
            <textarea id="description" rows={5} className="input" {...register("description")} />
          </Field>
          <Field label="Type of property" hint="Tap all that apply">
            <Controller control={control} name="categories" render={({ field }) => <ChipsField value={field.value} onChange={field.onChange} />} />
          </Field>
        </Section>

        <Section title="Price, RERA & dates" subtitle="All optional: leave blank if you don't want to show it">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price" htmlFor="priceRange" error={err("priceRange")}>
              <input id="priceRange" className="input" placeholder="e.g. ₹1.2 Cr onwards" {...register("priceRange")} />
            </Field>
            <Field label="RERA number" htmlFor="reraNumber" error={err("reraNumber")}>
              <input id="reraNumber" className="input" {...register("reraNumber")} />
            </Field>
            <Field label={status === "upcoming" ? "Launch date" : "Launch date (optional)"} htmlFor="launchDate">
              <input id="launchDate" type="date" className="input" {...register("launchDate")} />
            </Field>
            <Field label="Possession date" htmlFor="possessionDate">
              <input id="possessionDate" type="date" className="input" {...register("possessionDate")} />
            </Field>
          </div>
        </Section>

        <Section title="Main photo" subtitle="This photo shows on the project card">
          <Controller
            control={control}
            name="coverImage"
            render={({ field }) => <ImageField value={field.value} onChange={(v) => field.onChange(v)} onDiscard={onDiscard} />}
          />
        </Section>

        <Section title="More photos" subtitle="Shown when visitors open the project. Drag to change the order.">
          <Controller control={control} name="gallery" render={({ field }) => <GalleryField value={field.value} onChange={field.onChange} onDiscard={onDiscard} />} />
        </Section>

        <Section title="Videos" subtitle="Upload a phone video or paste a YouTube link">
          <Controller control={control} name="videos" render={({ field }) => <VideosField value={field.value} onChange={field.onChange} onDiscard={onDiscard} />} />
        </Section>

        <Section title="Key highlights" subtitle="Short points, e.g. “5 minutes from Golf Course Road”">
          <Controller
            control={control}
            name="highlights"
            render={({ field }) => <ListField value={field.value} onChange={field.onChange} placeholder="Write a highlight" />}
          />
        </Section>

        <Section title="Brochure" subtitle="Visitors can download it from the project page">
          <Controller control={control} name="brochure" render={({ field }) => <BrochureField value={field.value} onChange={field.onChange} onDiscard={onDiscard} />} />
        </Section>

        <Section title="Show on the website">
          <Controller
            control={control}
            name="isFeatured"
            render={({ field }) => (
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>
                  <span className="block font-semibold">⭐ Featured project</span>
                  <span className="text-sm text-faint">Shown big at the top of the website. Only one project can be featured.</span>
                </span>
                <Toggle checked={field.value} onChange={field.onChange} label="Featured project" />
              </label>
            )}
          />
        </Section>

        {!isNew && (
          <section className="card border-red-500/20 p-5 sm:p-6">
            <h2 className="section-title">Delete project</h2>
            <p className="mt-1 text-sm text-faint">This removes the project and all its photos and videos. It cannot be undone.</p>
            <button type="button" className="btn btn-danger mt-4" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" /> Delete this project
            </button>
          </section>
        )}
      </div>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+68px)] z-20 border-t border-line bg-navy-2/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-64">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <p className="hidden flex-1 text-sm text-muted sm:block">
            {isDirty ? "You have unsaved changes" : isNew ? "Fill in the details, then save" : "All changes saved"}
          </p>
          {isNew || !isPublished ? (
            <>
              <button type="button" className="btn btn-outline flex-1 sm:flex-none" onClick={() => save(false)} disabled={isSubmitting}>
                Save as draft
              </button>
              <button type="button" className="btn btn-primary flex-1 sm:flex-none" onClick={() => save(true)} disabled={isSubmitting}>
                {isSubmitting && <Spinner />} Publish
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-outline flex-1 sm:flex-none" onClick={() => save(false)} disabled={isSubmitting}>
                Hide from website
              </button>
              <button type="button" className="btn btn-primary flex-1 sm:flex-none" onClick={() => save(true)} disabled={isSubmitting}>
                {isSubmitting && <Spinner />} Save changes
              </button>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        danger
        busy={deleting}
        title={`Delete “${title}”?`}
        message="The project, its photos, videos and brochure will be removed from your website for good."
        confirmLabel="Yes, delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={onDelete}
      />
      <ConfirmDialog
        open={blocker.state === "blocked"}
        title="Leave without saving?"
        message="You have changes that are not saved yet. If you leave now, they will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay here"
        danger
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </form>
  );
}
