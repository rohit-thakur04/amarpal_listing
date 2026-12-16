import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { errorMessage } from "../lib/api";
import { thumb, youtubeId } from "../lib/format";
import { ACCEPT, MB, uploadFile } from "../lib/upload";
import Icon from "./Icon";
import { ConfirmDialog, ProgressBar } from "./ui";

/** Hidden file input + a function to open it. */
function useFilePicker(accept, multiple, onFiles) {
  const ref = useRef(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept={accept}
      multiple={multiple}
      className="hidden"
      onChange={(e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
  return [input, () => ref.current?.click()];
}

/* ---------------- Single photo (cover) ---------------- */
export function ImageField({ value, onChange, onDiscard }) {
  const [progress, setProgress] = useState(null);
  const [input, pick] = useFilePicker(ACCEPT.image, false, async ([file]) => {
    setProgress(0);
    try {
      const media = await uploadFile(file, "image", setProgress);
      if (value) onDiscard(value);
      onChange(media);
      toast.success("Photo uploaded");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setProgress(null);
    }
  });

  return (
    <div>
      {input}
      {value ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          <img src={thumb(value.url, 900)} alt="Cover" className="aspect-[16/10] w-full object-cover" />
          <div className="flex gap-2 bg-navy p-3">
            <button type="button" className="btn btn-outline flex-1" onClick={pick} disabled={progress !== null}>
              <Icon name="image" /> Change photo
            </button>
            <button
              type="button"
              className="btn btn-danger"
              aria-label="Remove photo"
              onClick={() => {
                onDiscard(value);
                onChange(null);
              }}
              disabled={progress !== null}
            >
              <Icon name="trash" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={progress !== null}
          className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-light text-muted transition hover:border-amber hover:text-amber"
        >
          <Icon name="image" size={32} />
          <span className="font-semibold">Tap to add the main photo</span>
          <span className="text-sm">JPG or PNG · shown on the project card</span>
        </button>
      )}
      {progress !== null && (
        <div className="mt-3 space-y-1">
          <ProgressBar value={progress} />
          <p className="text-sm text-muted">Uploading… {progress}%</p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Gallery (many photos, drag to reorder) ---------------- */
function SortableThumb({ item, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.publicId || item.url });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative aspect-square overflow-hidden rounded-xl border border-line bg-navy ${isDragging ? "z-10 opacity-80 ring-2 ring-amber" : ""}`}
    >
      <img src={thumb(item.url, 300)} alt="" className="h-full w-full object-cover" draggable={false} />
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        className="absolute bottom-1.5 left-1.5 grid h-9 w-9 cursor-grab touch-none place-items-center rounded-lg bg-black/60 text-white"
      >
        <Icon name="grip" size={18} />
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove photo"
        className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg bg-black/60 text-white hover:bg-red-500"
      >
        <Icon name="x" size={18} />
      </button>
    </div>
  );
}

export function GalleryField({ value = [], onChange, onDiscard }) {
  const [uploading, setUploading] = useState(null); // { done, total, progress }
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const [input, pick] = useFilePicker(ACCEPT.image, true, async (files) => {
    let list = [...value];
    for (let i = 0; i < files.length; i++) {
      setUploading({ done: i, total: files.length, progress: 0 });
      try {
        const media = await uploadFile(files[i], "image", (p) => setUploading({ done: i, total: files.length, progress: p }));
        list = [...list, media];
        onChange(list);
      } catch (err) {
        toast.error(`${files[i].name}: ${errorMessage(err)}`);
      }
    }
    setUploading(null);
  });

  const ids = value.map((m) => m.publicId || m.url);
  return (
    <div>
      {input}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id) onChange(arrayMove(value, ids.indexOf(active.id), ids.indexOf(over.id)));
        }}
      >
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {value.map((item, i) => (
              <SortableThumb
                key={ids[i]}
                item={item}
                onRemove={() => {
                  onDiscard(item);
                  onChange(value.filter((_, j) => j !== i));
                }}
              />
            ))}
            <button
              type="button"
              onClick={pick}
              disabled={!!uploading}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line-light text-muted transition hover:border-amber hover:text-amber"
            >
              <Icon name="plus" size={26} />
              <span className="text-sm font-semibold">Add photos</span>
            </button>
          </div>
        </SortableContext>
      </DndContext>
      {uploading && (
        <div className="mt-3 space-y-1">
          <ProgressBar value={uploading.progress} />
          <p className="text-sm text-muted">
            Uploading photo {uploading.done + 1} of {uploading.total}… {uploading.progress}%
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Videos (upload or YouTube) ---------------- */
export function VideosField({ value = [], onChange, onDiscard }) {
  const [progress, setProgress] = useState(null);
  const [youtube, setYoutube] = useState("");
  const [bigFile, setBigFile] = useState(null);

  const doUpload = async (file) => {
    setProgress(0);
    try {
      const media = await uploadFile(file, "video", setProgress);
      onChange([...value, { url: media.url, publicId: media.publicId, type: "upload", title: "", caption: "" }]);
      toast.success("Video uploaded");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setProgress(null);
    }
  };

  const [input, pick] = useFilePicker(ACCEPT.video, false, ([file]) => {
    if (file.size > 20 * MB) setBigFile(file);
    else doUpload(file);
  });

  const addYoutube = () => {
    const id = youtubeId(youtube.trim());
    if (!id) return toast.error("That YouTube link does not look right. Use the Share button on YouTube and copy the link.");
    onChange([...value, { url: `https://www.youtube.com/watch?v=${id}`, publicId: "", type: "youtube", title: "", caption: "" }]);
    setYoutube("");
  };

  const update = (i, patch) => onChange(value.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    onChange(arrayMove(value, i, j));
  };

  return (
    <div className="space-y-4">
      {input}
      {value.map((v, i) => (
        <div key={(v.publicId || v.url) + i} className="flex gap-3 rounded-2xl border border-line bg-navy p-3">
          <div className="aspect-[9/16] w-20 shrink-0 overflow-hidden rounded-lg bg-black sm:w-24">
            {v.type === "youtube" ? (
              <img src={`https://i.ytimg.com/vi/${youtubeId(v.url)}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
            ) : (
              <video src={v.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber">
              {v.type === "youtube" ? "YouTube video" : "Uploaded video"}
            </p>
            <input className="input" placeholder="Title (optional)" value={v.title} maxLength={80} onChange={(e) => update(i, { title: e.target.value })} />
            <input className="input" placeholder="Short caption (optional)" value={v.caption} maxLength={120} onChange={(e) => update(i, { caption: e.target.value })} />
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost px-3" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                <Icon name="up" />
              </button>
              <button type="button" className="btn btn-ghost px-3" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">
                <Icon name="down" />
              </button>
              <button
                type="button"
                className="btn btn-danger ml-auto px-4"
                onClick={() => {
                  if (v.type === "upload") onDiscard({ publicId: v.publicId, resourceType: "video" });
                  onChange(value.filter((_, j) => j !== i));
                }}
              >
                <Icon name="trash" /> Remove
              </button>
            </div>
          </div>
        </div>
      ))}

      {progress !== null ? (
        <div className="space-y-1 rounded-2xl border border-line bg-navy p-4">
          <ProgressBar value={progress} />
          <p className="text-sm text-muted">Uploading video… {progress}%. Please keep this page open.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" className="btn btn-outline" onClick={pick}>
            <Icon name="video" /> Upload a video
          </button>
          <div className="flex gap-2">
            <input
              className="input"
              placeholder="or paste a YouTube link"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addYoutube();
                }
              }}
            />
            <button type="button" className="btn btn-outline px-4" onClick={addYoutube} disabled={!youtube.trim()}>
              Add
            </button>
          </div>
        </div>
      )}
      <p className="hint">Vertical (phone) videos look best. Keep videos under 20 MB so the website loads fast.</p>

      <ConfirmDialog
        open={!!bigFile}
        title="This video is large"
        message={bigFile ? `It is ${(bigFile.size / MB).toFixed(0)} MB. Big videos take longer to upload and make the website slower for visitors. Upload anyway?` : ""}
        confirmLabel="Upload anyway"
        onCancel={() => setBigFile(null)}
        onConfirm={() => {
          const f = bigFile;
          setBigFile(null);
          doUpload(f);
        }}
      />
    </div>
  );
}

/* ---------------- Brochure (PDF) ---------------- */
export function BrochureField({ value, onChange, onDiscard }) {
  const [progress, setProgress] = useState(null);
  const [input, pick] = useFilePicker(ACCEPT.pdf, false, async ([file]) => {
    setProgress(0);
    try {
      const media = await uploadFile(file, "pdf", setProgress);
      if (value) onDiscard(value);
      onChange(media);
      toast.success("Brochure uploaded");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setProgress(null);
    }
  });
  return (
    <div>
      {input}
      {value ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-navy p-3">
          <Icon name="file" className="text-amber" size={26} />
          <a href={value.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate underline underline-offset-4">
            View brochure (PDF)
          </a>
          <button type="button" className="btn btn-outline" onClick={pick} disabled={progress !== null}>
            Change
          </button>
          <button
            type="button"
            className="btn btn-danger px-4"
            aria-label="Remove brochure"
            onClick={() => {
              onDiscard(value);
              onChange(null);
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-outline w-full" onClick={pick} disabled={progress !== null}>
          <Icon name="file" /> Upload brochure (PDF, max 10 MB)
        </button>
      )}
      {progress !== null && (
        <div className="mt-3 space-y-1">
          <ProgressBar value={progress} />
          <p className="text-sm text-muted">Uploading… {progress}%</p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Category chips ---------------- */
const PRESET_CATEGORIES = ["Retail", "Office", "Residential", "Food Court", "Fine Dine", "Entertainment", "Plot", "Villa", "Studio", "Hotel", "Warehouse"];

export function ChipsField({ value = [], onChange }) {
  const [custom, setCustom] = useState("");
  const all = [...new Set([...PRESET_CATEGORIES, ...value])];
  const toggle = (c) => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c]);
  const add = () => {
    const c = custom.trim();
    if (c && !value.includes(c)) onChange([...value, c]);
    setCustom("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((c) => {
          const on = value.includes(c);
          return (
            <button
              key={c}
              type="button"
              onClick={() => toggle(c)}
              aria-pressed={on}
              className={`min-h-11 rounded-full border px-4 text-[15px] transition ${
                on ? "border-amber bg-amber text-ink font-semibold" : "border-line-light text-muted hover:border-amber hover:text-amber"
              }`}
            >
              {on && "✓ "}
              {c}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          className="input"
          placeholder="Add another type"
          value={custom}
          maxLength={40}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-outline px-4" onClick={add} disabled={!custom.trim()}>
          Add
        </button>
      </div>
    </div>
  );
}

/* ---------------- Simple list of lines (highlights) ---------------- */
export function ListField({ value = [], onChange, placeholder, max = 15 }) {
  const update = (i, text) => onChange(value.map((v, j) => (j === i ? text : v)));
  return (
    <div className="space-y-2">
      {value.map((line, i) => (
        <div key={i} className="flex gap-2">
          <input className="input" value={line} maxLength={200} placeholder={placeholder} onChange={(e) => update(i, e.target.value)} />
          <button type="button" className="btn btn-ghost px-3" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Icon name="x" />
          </button>
        </div>
      ))}
      {value.length < max && (
        <button type="button" className="btn btn-outline" onClick={() => onChange([...value, ""])}>
          <Icon name="plus" /> Add a point
        </button>
      )}
    </div>
  );
}
