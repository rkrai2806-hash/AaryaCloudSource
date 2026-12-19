"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  Apple,
  Fingerprint,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "@/lib/api-client";
import { AuthBrand } from "@/components/auth-brand";
import { BrandLogo } from "@/components/brand-logo";
import { Button, Card } from "@/components/ui/primitives";

const makeAuthSchema = (signup: boolean) =>
  z
    .object({
      name: z.string().trim(),
      organization: z.string().trim(),
      email: z.string().trim().email("Enter a valid email address."),
      password: z.string().min(1, "Enter your password."),
      role: z.enum(["CLIENT", "ENGINEER"]),
    })
    .superRefine((values, context) => {
      if (signup && values.name.length < 2) {
        context.addIssue({
          code: "custom",
          path: ["name"],
          message: "Name must be at least 2 characters.",
        });
      }
      if (signup && values.password.length < 12) {
        context.addIssue({
          code: "custom",
          path: ["password"],
          message: "Use at least 12 characters for a new password.",
        });
      }
      if (values.organization.length > 200) {
        context.addIssue({
          code: "custom",
          path: ["organization"],
          message: "Organisation name is too long.",
        });
      }
    });

type AuthValues = z.infer<ReturnType<typeof makeAuthSchema>>;
type AuthResponse = { data: { user: { id: string; role: string } } };

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  return mode === "login" ? <LoginForm /> : <SignupForm />;
}

function LoginForm() {
  const router = useRouter();
  const [unavailableMethod, setUnavailableMethod] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(makeAuthSchema(false)),
    defaultValues: {
      name: "",
      organization: "",
      email: "",
      password: "",
      role: "CLIENT",
    },
  });
  const mutation = useMutation({
    mutationFn: (values: AuthValues) =>
      apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: values.email, password: values.password }),
      }),
    onSuccess: () => {
      router.replace("/profile");
      router.refresh();
    },
  });

  const unavailable = (method: string) => {
    setUnavailableMethod(
      `${method} sign-in is not configured for this workspace. Use your email and password instead.`,
    );
  };

  return (
    <main className="login-page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="login-card"
      >
        <Link href="/" className="login-brand" aria-label="Aaryacloud home">
          <BrandLogo />
        </Link>
        <h1 className="login-title">Welcome back</h1>
        <p className="login-subtitle">
          Sign in to continue to your secure workspace.
        </p>

        <div className="login-socials">
          <button
            type="button"
            className="login-option"
            onClick={() => unavailable("Google")}
          >
            <span className="google-mark" aria-hidden="true">
              G
            </span>
            Continue with Google
          </button>
          <button
            type="button"
            className="login-option"
            onClick={() => unavailable("Apple")}
          >
            <Apple size={19} fill="currentColor" strokeWidth={1.5} />
            Continue with Apple
          </button>
        </div>

        <div className="login-divider" aria-hidden="true">
          <span />
          <span>or with email</span>
          <span />
        </div>

        {mutation.error && (
          <div className="login-error" role="alert">
            {mutation.error.message}
          </div>
        )}
        {unavailableMethod && (
          <div className="login-info" role="status">
            {unavailableMethod}
          </div>
        )}

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="login-form"
        >
          <label className="sr-only" htmlFor="login-email">
            Email address
          </label>
          <input
            {...register("email")}
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@email.com"
            className="login-input"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
          />
          {errors.email && (
            <span id="login-email-error" className="login-field-error">
              {errors.email.message}
            </span>
          )}

          <label className="sr-only" htmlFor="login-password">
            Password
          </label>
          <input
            {...register("password")}
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            className="login-input"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "login-password-error" : undefined
            }
          />
          {errors.password && (
            <span id="login-password-error" className="login-field-error">
              {errors.password.message}
            </span>
          )}
          <Link className="login-forgot" href="/forgot-password">
            Forgot password?
          </Link>
          <button
            className="login-submit"
            type="submit"
            disabled={mutation.isPending}
          >
            {mutation.isPending && (
              <LoaderCircle size={17} className="animate-spin" />
            )}
            Sign in
          </button>
        </form>

        <div className="login-secondary">
          <button
            type="button"
            className="login-option login-option-small"
            onClick={() => unavailable("Passcode")}
          >
            <KeyRound size={17} />
            Login with Passcode
          </button>
          <button
            type="button"
            className="login-option login-option-small"
            onClick={() => unavailable("Biometric")}
          >
            <Fingerprint size={18} />
            Login with Biometric
          </button>
        </div>

        <p className="login-signup">
          New here?{" "}
          <Link href="/signup">Create an account</Link>
        </p>
        <p className="login-footnote">
          Your work stays protected. Your account keeps it in sync.
        </p>
      </motion.div>
    </main>
  );
}

function SignupForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(makeAuthSchema(true)),
    defaultValues: {
      name: "",
      organization: "",
      email: "",
      password: "",
      role: "CLIENT",
    },
  });
  const mutation = useMutation({
    mutationFn: (values: AuthValues) =>
      apiRequest<AuthResponse>("/auth/signup", {
        method: "POST",
        body: JSON.stringify(values),
      }),
    onSuccess: () => {
      router.replace("/profile");
      router.refresh();
    },
  });

  return (
    <main className="mx-auto grid min-h-[calc(100vh-220px)] max-w-6xl place-items-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center">
          <AuthBrand />
        </div>
        <Card>
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <ShieldCheck size={23} />
            </span>
            <div>
              <h1 className="text-xl font-bold text-[#0a192f]">
                Create your account
              </h1>
              <p className="text-sm text-slate-500">
                Join the Aaryacloud secure workspace.
              </p>
            </div>
          </div>

          {mutation.error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {mutation.error.message}
            </div>
          )}

          <form
            onSubmit={handleSubmit((values) => mutation.mutate(values))}
            className="space-y-4"
          >
            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input
                {...register("name")}
                autoComplete="name"
                className="form-input mt-1.5"
                placeholder="Your name"
              />
              {errors.name && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.name.message}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Organisation{" "}
              <span className="font-normal text-slate-400">(optional)</span>
              <input
                {...register("organization")}
                autoComplete="organization"
                className="form-input mt-1.5"
                placeholder="Your organisation"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              I am joining as
              <select {...register("role")} className="form-input mt-1.5">
                <option value="CLIENT">Client</option>
                <option value="ENGINEER">IT professional</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                className="form-input mt-1.5"
                placeholder="name@company.com"
              />
              {errors.email && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.email.message}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                {...register("password")}
                type="password"
                autoComplete="new-password"
                className="form-input mt-1.5"
                placeholder="At least 12 characters"
              />
              {errors.password && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.password.message}
                </span>
              )}
            </label>
            <Button className="w-full" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <ShieldCheck size={17} />
              )}
              Create account
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              className="font-semibold text-blue-700 hover:underline"
              href="/login"
            >
              Sign in
            </Link>
          </p>
        </Card>
        <p className="mt-4 text-center text-xs text-slate-400">
          Sessions use secure, HTTP-only cookies. Passwords are never stored in
          the browser.
        </p>
      </motion.div>
    </main>
  );
}
