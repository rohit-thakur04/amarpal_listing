import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router";
import { z } from "zod";
import Icon from "../components/Icon";
import { Field, Spinner } from "../components/ui";
import { api, errorMessage } from "../lib/api";

const schema = z.object({
  email: z.string().trim().min(1, "Please enter your email.").email("Please enter a valid email."),
  password: z.string().min(1, "Please enter your password."),
});

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    setError("");
    try {
      const { data } = await api.post("/auth/login", values);
      qc.setQueryData(["me"], data);
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber/20 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-blue-500/10 blur-[110px]" />
      <form onSubmit={handleSubmit(onSubmit)} className="card relative w-full max-w-md space-y-5 p-7 shadow-2xl sm:p-9" noValidate>
        <div className="flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber font-display text-xl font-extrabold text-ink">AS</span>
          <h1 className="mt-4 font-display text-3xl font-bold">Welcome back</h1>
          <p className="mt-1 text-muted">Log in to update your projects</p>
        </div>

        {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-red-300">{error}</p>}

        <Field label="Email" htmlFor="email" error={formState.errors.email?.message}>
          <input id="email" type="email" autoComplete="username" inputMode="email" className="input" {...register("email")} />
        </Field>
        <Field label="Password" htmlFor="password" error={formState.errors.password?.message}>
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="input pr-14" {...register("password")} />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center text-muted hover:text-white"
              aria-label={show ? "Hide password" : "Show password"}
            >
              <Icon name={show ? "eyeOff" : "eye"} />
            </button>
          </div>
        </Field>
        <button type="submit" className="btn btn-primary w-full text-lg" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? <Spinner /> : null} Log in
        </button>
      </form>
    </div>
  );
}
