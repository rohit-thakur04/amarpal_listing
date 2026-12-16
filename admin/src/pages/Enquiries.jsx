import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router";
import Icon from "../components/Icon";
import { EmptyState, ErrorState, PageHeader } from "../components/ui";
import { api, errorMessage } from "../lib/api";
import { ENQUIRY_STATUS, formatDateTime, telLink, whatsappLink } from "../lib/format";

const TABS = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

export default function Enquiries() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "new";
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["enquiries", tab],
    queryFn: async () => (await api.get("/admin/enquiries", { params: tab === "all" ? {} : { status: tab } })).data,
    refetchInterval: 60_000,
  });

  const update = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/enquiries/${id}`, { status }),
    onSuccess: (_d, { status }) => toast.success(`Marked as ${ENQUIRY_STATUS[status].label.toLowerCase()}`),
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["enquiries"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  return (
    <div>
      <PageHeader title="Enquiries" subtitle="Messages sent from the form on your website." />

      <div role="tablist" className="mb-5 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-navy-2 p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setParams({ tab: t.key }, { replace: true })}
            className={`min-h-11 cursor-pointer rounded-xl font-semibold transition ${tab === t.key ? "bg-amber text-ink" : "text-muted hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {list.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-44 animate-pulse" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState message={errorMessage(list.error)} onRetry={() => list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState
          icon="mail"
          title={tab === "new" ? "No new enquiries" : "Nothing here"}
          text={tab === "new" ? "You're all caught up! New messages from your website will appear here." : "No enquiries in this list."}
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.data.map((e) => (
            <li key={e._id} className="card flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{e.name}</p>
                  <p className="text-sm text-faint">{formatDateTime(e.createdAt)}</p>
                </div>
                <select
                  aria-label="Status"
                  value={e.status}
                  onChange={(ev) => update.mutate({ id: e._id, status: ev.target.value })}
                  className={`min-h-10 cursor-pointer rounded-full border bg-navy px-3 text-sm font-semibold outline-none ${ENQUIRY_STATUS[e.status].badge}`}
                >
                  {Object.entries(ENQUIRY_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <dl className="space-y-1 text-[15px]">
                <div className="flex gap-2">
                  <dt className="text-faint">Phone:</dt>
                  <dd>{e.phone}</dd>
                </div>
                {(e.project?.title || e.interest) && (
                  <div className="flex gap-2">
                    <dt className="text-faint">Interested in:</dt>
                    <dd className="text-amber-light">{e.project?.title || e.interest}</dd>
                  </div>
                )}
              </dl>
              {e.message && <p className="whitespace-pre-line rounded-xl bg-navy p-3 text-muted">{e.message}</p>}
              <div className="mt-auto grid grid-cols-2 gap-2">
                <a href={telLink(e.phone)} className="btn btn-outline">
                  <Icon name="phone" /> Call
                </a>
                <a
                  href={whatsappLink(e.phone, `Hi ${e.name}, this is Amarpal Singh. Thank you for your enquiry${e.project?.title || e.interest ? ` about ${e.project?.title || e.interest}` : ""}.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn bg-[#25d366] text-white hover:bg-[#20bd5a]"
                >
                  <Icon name="whatsapp" /> WhatsApp
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
