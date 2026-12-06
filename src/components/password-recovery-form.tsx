"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, LoaderCircle, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "@/lib/api-client";
import { AuthBrand } from "@/components/auth-brand";
import { Button, Card } from "@/components/ui/primitives";

const emailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});
const resetSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters."),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type RecoveryResponse = { data: { message: string } };

export function ForgotPasswordForm() {
  const form = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });
  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof emailSchema>) =>
      apiRequest<RecoveryResponse>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(values),
      }),
  });

  return (
    <main className="mx-auto grid min-h-[calc(100vh-220px)] max-w-6xl place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center">
          <AuthBrand />
        </div>
        <Card>
        <div className="mb-5 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <ShieldCheck size={21} />
          </span>
          <div>
            <h1 className="text-xl font-bold text-[#0a192f]">Reset password</h1>
            <p className="text-sm text-slate-500">
              We&apos;ll email a secure reset link if the account exists.
            </p>
          </div>
        </div>
        {mutation.data ? (
          <div role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
            <MailCheck size={20} className="mb-2" />
            {mutation.data.data.message}
          </div>
        ) : (
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            className="space-y-4"
          >
            {mutation.error && (
              <p role="alert" className="text-sm text-red-700">
                {mutation.error.message}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                {...form.register("email")}
                type="email"
                autoComplete="email"
                className="form-input mt-1.5"
              />
              {form.formState.errors.email && (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.email.message}
                </span>
              )}
            </label>
            <Button className="w-full" type="submit" disabled={mutation.isPending}>
              {mutation.isPending && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              Send reset link
            </Button>
          </form>
        )}
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft size={15} /> Back to sign in
        </Link>
        </Card>
      </div>
    </main>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const form = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof resetSchema>) =>
      apiRequest<RecoveryResponse>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password: values.password }),
      }),
  });

  return (
    <main className="mx-auto grid min-h-[calc(100vh-220px)] max-w-6xl place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center">
          <AuthBrand />
        </div>
        <Card>
        <h1 className="text-xl font-bold text-[#0a192f]">Choose a new password</h1>
        {mutation.data ? (
          <div className="mt-4">
            <p role="status" className="text-sm text-emerald-800">
              {mutation.data.data.message}
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            className="mt-5 space-y-4"
          >
            {mutation.error && (
              <p role="alert" className="text-sm text-red-700">
                {mutation.error.message}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              New password
              <input
                {...form.register("password")}
                type="password"
                autoComplete="new-password"
                className="form-input mt-1.5"
              />
              {form.formState.errors.password && (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.password.message}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Confirm new password
              <input
                {...form.register("confirmPassword")}
                type="password"
                autoComplete="new-password"
                className="form-input mt-1.5"
              />
              {form.formState.errors.confirmPassword && (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.confirmPassword.message}
                </span>
              )}
            </label>
            <Button className="w-full" type="submit" disabled={mutation.isPending}>
              {mutation.isPending && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              Reset password
            </Button>
          </form>
        )}
        </Card>
      </div>
    </main>
  );
}
