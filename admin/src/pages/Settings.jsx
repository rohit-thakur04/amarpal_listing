import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import Icon from "../components/Icon";
import { ErrorState, Field, PageHeader, PageLoader, Spinner } from "../components/ui";
import { useLogout, useMe } from "../hooks/useAuth";
import { useSettings } from "../hooks/useSettings";
import { api, errorMessage } from "../lib/api";

const url = z.union([z.literal(""), z.string().trim().url("Must start with https://")]);
const phone = z.string().trim().refine((v) => v === "" || /^[+\d][\d\s()-]{6,19}$/.test(v), "Please enter a valid phone number.");

const schema = z.object({
  phonePrimary: phone,
  phoneSecondary: phone,
  whatsappNumber: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{10,15}$/.test(v.replace(/\D/g, "")), "Include the country code, e.g. 919899786660"),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email.")]),
  officeAddress: z.string().trim().max(300),
  mapUrl: url,
  officeHours: z.string().trim().max(120),
  social: z.object({ instagram: url, youtube: url, linkedin: url, facebook: url }),
  yearsExperience: z.coerce.number({ error: "Enter a number" }).int().min(0).max(99),
  stats: z.array(z.object({ value: z.string().trim().max(12, "Max 12 characters"), label: z.string().trim().max(60) })),
  websiteUrl: url,
});

function toForm(s) {
  const stats = [...(s.stats || [])];
  while (stats.length < 4) stats.push({ value: "", label: "" });
  return {
    phonePrimary: s.phonePrimary || "",
    phoneSecondary: s.phoneSecondary || "",
    whatsappNumber: s.whatsappNumber || "",
    email: s.email || "",
    officeAddress: s.officeAddress || "",
    mapUrl: s.mapUrl || "",
    officeHours: s.officeHours || "",
    social: { instagram: "", youtube: "", linkedin: "", facebook: "", ...(s.social || {}) },
    yearsExperience: s.yearsExperience ?? 15,
    stats: stats.slice(0, 4).map((x) => ({ value: x.value || "", label: x.label || "" })),
    websiteUrl: s.websiteUrl || "",
  };
}

function Card({ title, subtitle, children }) {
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

export default function Settings() {
  const settings = useSettings();
  const qc = useQueryClient();
  const { register, control, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(schema) });
  const { fields } = useFieldArray({ control, name: "stats" });
  const { errors, isDirty, isSubmitting } = formState;

  useEffect(() => {
    if (settings.data) reset(toForm(settings.data));
  }, [settings.data, reset]);

  const onSubmit = async (values) => {
    try {
      const { data } = await api.put("/admin/settings", values);
      qc.setQueryData(["settings"], data);
      reset(toForm(data));
      toast.success("Settings saved. The website is updated ✓");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (settings.isPending) return <PageLoader />;
  if (settings.isError) return <ErrorState message={errorMessage(settings.error)} onRetry={() => settings.refetch()} />;

  const e = (path) => path.split(".").reduce((o, k) => o?.[k], errors)?.message;

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="Your contact details and the numbers shown on the website." />

      <form onSubmit={handleSubmit(onSubmit, () => toast.error("Please fix the highlighted fields."))} noValidate className="space-y-5">
        <Card title="Contact details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Main phone" error={e("phonePrimary")}>
              <input className="input" type="tel" {...register("phonePrimary")} />
            </Field>
            <Field label="Second phone" error={e("phoneSecondary")}>
              <input className="input" type="tel" {...register("phoneSecondary")} />
            </Field>
            <Field label="WhatsApp number" hint="Digits with country code, e.g. 919899786660" error={e("whatsappNumber")}>
              <input className="input" inputMode="numeric" {...register("whatsappNumber")} />
            </Field>
            <Field label="Email" error={e("email")}>
              <input className="input" type="email" {...register("email")} />
            </Field>
          </div>
          <Field label="Office address" error={e("officeAddress")}>
            <textarea className="input" rows={2} {...register("officeAddress")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Google Maps link" hint="Optional" error={e("mapUrl")}>
              <input className="input" type="url" {...register("mapUrl")} />
            </Field>
            <Field label="Office hours" hint="e.g. All days · 9:00 am – 6:00 pm" error={e("officeHours")}>
              <input className="input" {...register("officeHours")} />
            </Field>
          </div>
        </Card>

        <Card title="Social media" subtitle="Leave empty to hide an icon">
          <div className="grid gap-5 sm:grid-cols-2">
            {["instagram", "youtube", "linkedin", "facebook"].map((k) => (
              <Field key={k} label={k === "youtube" ? "YouTube" : k === "linkedin" ? "LinkedIn" : k[0].toUpperCase() + k.slice(1)} error={e(`social.${k}`)}>
                <input className="input" type="url" placeholder="https://" {...register(`social.${k}`)} />
              </Field>
            ))}
          </div>
        </Card>

        <Card title="Numbers on the website" subtitle="Shown in the big numbers strip. Leave a row empty to hide it.">
          <Field label="Years of experience" error={e("yearsExperience")}>
            <input className="input max-w-40" type="number" inputMode="numeric" min={0} max={99} {...register("yearsExperience")} />
          </Field>
          <div className="space-y-3">
            {fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-[110px_1fr] gap-3">
                <Field label={i === 0 ? "Number" : undefined} error={e(`stats.${i}.value`)}>
                  <input className="input" placeholder="15+" {...register(`stats.${i}.value`)} />
                </Field>
                <Field label={i === 0 ? "What it means" : undefined} error={e(`stats.${i}.label`)}>
                  <input className="input" placeholder="Years in real estate" {...register(`stats.${i}.label`)} />
                </Field>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Website address">
          <Field label="Your public website" hint="Used for the “View live website” button" error={e("websiteUrl")}>
            <input className="input" type="url" placeholder="https://" {...register("websiteUrl")} />
          </Field>
        </Card>

        <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+76px)] z-10 md:bottom-4">
          <button type="submit" className="btn btn-primary w-full text-lg shadow-2xl" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Spinner />} {isDirty ? "Save settings" : "All settings saved"}
          </button>
        </div>
      </form>

      <ChangePassword />
      <Account />
    </div>
  );
}

const pwSchema = z
  .object({
    currentPassword: z.string().min(1, "Please enter your current password."),
    newPassword: z.string().min(8, "At least 8 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, { message: "The two new passwords do not match.", path: ["confirm"] });

function ChangePassword() {
  const { register, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(pwSchema) });
  const { errors, isSubmitting } = formState;
  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      reset({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed. Other devices have been logged out.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card title="Change password">
        <Field label="Current password" error={errors.currentPassword?.message}>
          <input className="input" type="password" autoComplete="current-password" {...register("currentPassword")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="New password" error={errors.newPassword?.message}>
            <input className="input" type="password" autoComplete="new-password" {...register("newPassword")} />
          </Field>
          <Field label="Type new password again" error={errors.confirm?.message}>
            <input className="input" type="password" autoComplete="new-password" {...register("confirm")} />
          </Field>
        </div>
        <button type="submit" className="btn btn-outline" disabled={isSubmitting}>
          {isSubmitting && <Spinner />} Change password
        </button>
      </Card>
    </form>
  );
}

function Account() {
  const me = useMe();
  const logout = useLogout();
  return (
    <Card title="Account">
      <p className="text-muted">
        Logged in as <span className="text-white">{me.data?.email}</span>
      </p>
      <button className="btn btn-outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
        <Icon name="logout" /> Log out
      </button>
    </Card>
  );
}
